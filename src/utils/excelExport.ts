export interface ExportOrderItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface ExportOrderRow {
  id: string;
  name: string;
  phone: string;
  address: string;
  note?: string;
  paymentMethod: string;
  total: number;
  status: 'New' | 'Confirmed' | 'Delivered' | 'Cancelled';
  items: ExportOrderItem[];
  createdAt?: string;
}

export interface OrderFinancialSummary {
  totalOrders: number;
  totalValue: number;
  deliveredCount: number;
  deliveredRevenue: number;
  confirmedCount: number;
  confirmedValue: number;
  newCount: number;
  newValue: number;
  cancelledCount: number;
  cancelledValue: number;
}

export function computeOrderSummary(orders: ExportOrderRow[]): OrderFinancialSummary {
  const summary: OrderFinancialSummary = {
    totalOrders: orders.length,
    totalValue: 0,
    deliveredCount: 0,
    deliveredRevenue: 0,
    confirmedCount: 0,
    confirmedValue: 0,
    newCount: 0,
    newValue: 0,
    cancelledCount: 0,
    cancelledValue: 0,
  };

  for (const o of orders) {
    const amt = Math.max(0, Number(o.total) || 0);
    summary.totalValue += amt;
    if (o.status === 'Delivered') {
      summary.deliveredCount += 1;
      summary.deliveredRevenue += amt;
    } else if (o.status === 'Confirmed') {
      summary.confirmedCount += 1;
      summary.confirmedValue += amt;
    } else if (o.status === 'Cancelled') {
      summary.cancelledCount += 1;
      summary.cancelledValue += amt;
    } else {
      summary.newCount += 1;
      summary.newValue += amt;
    }
  }
  return summary;
}

export function formatOrderDateBd(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleString('en-GB', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function escapeCsvCell(val: string | number): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadOrdersCsv(orders: ExportOrderRow[], filename = 'inayas-wardrobe-orders.csv'): void {
  const summary = computeOrderSummary(orders);
  const headers = [
    'SL',
    'Order ID',
    'Date & Time',
    'Customer Name',
    'Phone',
    'Delivery Address',
    'Products Ordered',
    'Total Qty',
    'Payment Method',
    'Order Total (BDT)',
    'Delivered / Paid Received (BDT)',
    'Cancelled Amount (BDT)',
    'Delivery Status',
    'Customer Note',
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];

  orders.forEach((o, idx) => {
    const qty = o.items.reduce((acc, i) => acc + Math.max(0, Number(i.qty) || 0), 0);
    const itemsLabel = o.items.map((i) => `${i.name} (x${i.qty} @ ${i.price})`).join(' | ');
    const received = o.status === 'Delivered' ? o.total : 0;
    const cancelled = o.status === 'Cancelled' ? o.total : 0;

    rows.push(
      [
        idx + 1,
        o.id,
        formatOrderDateBd(o.createdAt),
        o.name,
        o.phone,
        o.address,
        itemsLabel,
        qty,
        o.paymentMethod,
        o.total,
        received,
        cancelled,
        o.status,
        o.note || '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  });

  rows.push('');
  rows.push(['SUMMARY REPORT', '', '', '', '', '', '', '', '', 'Count', 'Amount (BDT)'].map(escapeCsvCell).join(','));
  rows.push(['Total Orders', '', '', '', '', '', '', '', '', summary.totalOrders, summary.totalValue].map(escapeCsvCell).join(','));
  rows.push(['Delivered (Money Received)', '', '', '', '', '', '', '', '', summary.deliveredCount, summary.deliveredRevenue].map(escapeCsvCell).join(','));
  rows.push(['Confirmed (In Progress)', '', '', '', '', '', '', '', '', summary.confirmedCount, summary.confirmedValue].map(escapeCsvCell).join(','));
  rows.push(['New (Pending)', '', '', '', '', '', '', '', '', summary.newCount, summary.newValue].map(escapeCsvCell).join(','));
  rows.push(['Cancelled Orders', '', '', '', '', '', '', '', '', summary.cancelledCount, summary.cancelledValue].map(escapeCsvCell).join(','));

  const bom = '\uFEFF';
  const blob = new Blob([bom + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerBrowserDownload(blob, filename);
}

// ---- Minimal Valid OOXML (.xlsx) Builder with 2 Worksheets ----
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLetter(colIdxZeroBased: number): string {
  let n = colIdxZeroBased + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

type SheetCell = string | number;

function buildWorksheetXml(rows: SheetCell[][], colWidths?: number[]): string {
  const colsXml =
    colWidths && colWidths.length
      ? `<cols>${colWidths
          .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
          .join('')}</cols>`
      : '';

  const rowsXml = rows
    .map((row, rIdx) => {
      const rNum = rIdx + 1;
      const cellsXml = row
        .map((val, cIdx) => {
          const ref = `${colLetter(cIdx)}${rNum}`;
          const styleAttr = rIdx === 0 ? ' s="1"' : '';
          if (typeof val === 'number' && Number.isFinite(val)) {
            return `<c r="${ref}"${styleAttr} t="n"><v>${val}</v></c>`;
          }
          return `<c r="${ref}"${styleAttr} t="inlineStr"><is><t>${escapeXml(String(val ?? ''))}</t></is></c>`;
        })
        .join('');
      return `<row r="${rNum}">${cellsXml}</row>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createStoredZip(entries: { name: string; content: string }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of localParts) {
    out.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    out.set(part, pos);
    pos += part.length;
  }
  out.set(eocd, pos);
  return out;
}

export function downloadOrdersXlsx(
  orders: ExportOrderRow[],
  filename = 'inayas-wardrobe-orders-report.xlsx',
): void {
  const summary = computeOrderSummary(orders);

  const orderRows: SheetCell[][] = [
    [
      'SL',
      'Order ID',
      'Date & Time',
      'Customer Name',
      'Phone',
      'Delivery Address',
      'Products Ordered',
      'Total Qty',
      'Payment Method',
      'Order Total (BDT)',
      'Received / Delivered (BDT)',
      'Cancelled Amount (BDT)',
      'Delivery Status',
      'Note',
    ],
  ];

  const productStats = new Map<
    string,
    { qtyOrdered: number; qtyDelivered: number; revenueDelivered: number; qtyCancelled: number }
  >();

  orders.forEach((o, idx) => {
    const qty = o.items.reduce((acc, i) => acc + Math.max(0, Number(i.qty) || 0), 0);
    const itemsLabel = o.items.map((i) => `${i.name} × ${i.qty} (৳${i.price})`).join(', ');
    const received = o.status === 'Delivered' ? o.total : 0;
    const cancelled = o.status === 'Cancelled' ? o.total : 0;

    orderRows.push([
      idx + 1,
      o.id,
      formatOrderDateBd(o.createdAt),
      o.name,
      o.phone,
      o.address,
      itemsLabel,
      qty,
      o.paymentMethod,
      o.total,
      received,
      cancelled,
      o.status,
      o.note || '',
    ]);

    for (const item of o.items) {
      const key = item.name;
      const cur = productStats.get(key) || {
        qtyOrdered: 0,
        qtyDelivered: 0,
        revenueDelivered: 0,
        qtyCancelled: 0,
      };
      const itemQty = Math.max(0, Number(item.qty) || 0);
      cur.qtyOrdered += itemQty;
      if (o.status === 'Delivered') {
        cur.qtyDelivered += itemQty;
        cur.revenueDelivered += itemQty * (Number(item.price) || 0);
      } else if (o.status === 'Cancelled') {
        cur.qtyCancelled += itemQty;
      }
      productStats.set(key, cur);
    }
  });

  orderRows.push([
    'TOTAL',
    `${summary.totalOrders} Orders`,
    '',
    '',
    '',
    '',
    '',
    orders.reduce((s, o) => s + o.items.reduce((a, i) => a + i.qty, 0), 0),
    '',
    summary.totalValue,
    summary.deliveredRevenue,
    summary.cancelledValue,
    `${summary.deliveredCount} Delivered / ${summary.cancelledCount} Cancelled`,
    '',
  ]);

  const summaryRows: SheetCell[][] = [
    ["Inaya's Wardrobe — Sales & Delivery Report", 'Count', 'Total Amount (BDT)'],
    ['Total Orders Received', summary.totalOrders, summary.totalValue],
    ['Delivered Orders (Collected Revenue / টাকা পেলাম)', summary.deliveredCount, summary.deliveredRevenue],
    ['Confirmed Orders (In Progress)', summary.confirmedCount, summary.confirmedValue],
    ['New Orders (Pending)', summary.newCount, summary.newValue],
    ['Cancelled Orders', summary.cancelledCount, summary.cancelledValue],
    ['', '', ''],
    ['Product Breakdown', 'Ordered Qty', 'Delivered Qty', 'Collected (BDT)', 'Cancelled Qty'],
  ];

  Array.from(productStats.entries()).forEach(([productName, st]) => {
    summaryRows.push([productName, st.qtyOrdered, st.qtyDelivered, st.revenueDelivered, st.qtyCancelled]);
  });

  const sheet1Xml = buildWorksheetXml(orderRows, [6, 16, 20, 22, 16, 32, 38, 10, 14, 18, 22, 20, 15, 24]);
  const sheet2Xml = buildWorksheetXml(summaryRows, [42, 16, 20, 20, 16]);

  const zipBytes = createStoredZip([
    {
      name: '[Content_Types].xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,
    },
    {
      name: '_rels/.rels',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
    },
    {
      name: 'xl/workbook.xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Customer Orders" sheetId="1" r:id="rId1"/>
    <sheet name="Sales Summary" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
    },
    {
      name: 'xl/styles.xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF22140D"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`,
    },
    { name: 'xl/worksheets/sheet1.xml', content: sheet1Xml },
    { name: 'xl/worksheets/sheet2.xml', content: sheet2Xml },
  ]);

  const blob = new Blob([zipBytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBrowserDownload(blob, filename);
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
