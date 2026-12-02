import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Database,
  FileSpreadsheet,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  LogIn,
  LogOut,
  MessageSquare,
  Package,
  Palette,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Star,
  Table as TableIcon,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_TEXT,
  STORE_CATEGORIES,
  STUDIO_MEDIA,
  type ProductColorOption,
  type ProductRecord,
  type SiteTextConfig,
} from '../data/catalog';
import { formatTaka } from '../utils/commerce';
import {
  computeOrderSummary,
  downloadOrdersCsv,
  downloadOrdersXlsx,
  formatOrderDateBd,
} from '../utils/excelExport';

const COLOR_PRESETS: ProductColorOption[] = [
  { name: 'Walnut Brown', hex: '#6b4a32' },
  { name: 'Natural Oak', hex: '#c49a62' },
  { name: 'Matte White', hex: '#f1ede6' },
  { name: 'Charcoal Grey', hex: '#444446' },
  { name: 'Royal Teak', hex: '#8b5a2b' },
  { name: 'Espresso Black', hex: '#241913' },
  { name: 'Mahogany Red', hex: '#6e2c23' },
  { name: 'Champagne Cream', hex: '#e5d4b7' },
];

type AdminTab = 'products' | 'orders' | 'inquiries' | 'gallery' | 'reviews' | 'settings';

interface OrderDoc {
  id: string;
  name: string;
  phone: string;
  address: string;
  note?: string;
  paymentMethod: string;
  total: number;
  status: 'New' | 'Confirmed' | 'Delivered' | 'Cancelled';
  items: { id: string; name: string; price: number; qty: number }[];
  createdAt?: string;
}

interface InquiryDoc {
  id: string;
  name: string;
  phone: string;
  interest: string;
  message?: string;
  status: 'New' | 'Contacted' | 'Closed';
  createdAt?: string;
}

function compressImageToWebp(file: File, maxDim = 960, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const webpUrl = canvas.toDataURL('image/webp', quality);
        resolve(webpUrl.startsWith('data:image/webp') ? webpUrl : canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function AdminPage() {
  const {
    user,
    authToken,
    authReady,
    isAdmin,
    signInWithEmail,
    setupAdminAccount,
    signOutUser,
    gallery,
    reviews,
    siteText,
    siteImages,
    refreshCatalog,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('products');
  const [dbProducts, setDbProducts] = useState<ProductRecord[]>([]);
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [inquiries, setInquiries] = useState<InquiryDoc[]>([]);

  // Auth form state
  const [hasAdmin, setHasAdmin] = useState(true);
  const [setupTokenRequired, setSetupTokenRequired] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginConfirm, setLoginConfirm] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Product editor state (multi-photo, colors & video)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState('Wardrobe');
  const [pPrice, setPPrice] = useState('');
  const [pOld, setPOld] = useState('');
  const [pTag, setPTag] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pImages, setPImages] = useState<string[]>([]);
  const [pThumb, setPThumb] = useState('');
  const [pColors, setPColors] = useState<ProductColorOption[]>([]);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#6b4a32');
  const [pVideo, setPVideo] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Order Excel Sheet filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderDoc['status']>('All');
  const [orderViewMode, setOrderViewMode] = useState<'sheet' | 'cards'>('sheet');

  // Gallery upload state
  const [gCat, setGCat] = useState('Wardrobe');
  const [gTitle, setGTitle] = useState('');
  const [gImage, setGImage] = useState('');
  const [savingGallery, setSavingGallery] = useState(false);

  // Review state
  const [rName, setRName] = useState('');
  const [rStars, setRStars] = useState(5);
  const [rText, setRText] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  // Settings form state
  const [sText, setSText] = useState<SiteTextConfig>(siteText);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSText(siteText);
  }, [siteText]);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { hasAdmin?: boolean; setupTokenRequired?: boolean } | null) => {
        if (data) {
          setHasAdmin(Boolean(data.hasAdmin));
          setSetupTokenRequired(Boolean(data.setupTokenRequired));
        }
      })
      .catch(() => {
        // ignore
      });
  }, []);

  const loadAdminOverview = useCallback(async () => {
    if (!isAdmin || !authToken) return;
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        products?: ProductRecord[];
        orders?: OrderDoc[];
        inquiries?: InquiryDoc[];
      };
      setDbProducts(Array.isArray(data.products) ? data.products : []);
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
    } catch {
      showToast('Could not refresh admin data');
    }
  }, [isAdmin, authToken, showToast]);

  useEffect(() => {
    if (!isAdmin || !authToken) {
      setDbProducts([]);
      setOrders([]);
      setInquiries([]);
      return;
    }
    loadAdminOverview();
  }, [isAdmin, authToken, loadAdminOverview]);

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers || {}),
      },
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(body.error || 'Request failed');
    }
    return body;
  };

  const resetProductForm = () => {
    setEditingId(null);
    setPName('');
    setPCat('Wardrobe');
    setPPrice('');
    setPOld('');
    setPTag('');
    setPDesc('');
    setPImages([]);
    setPThumb('');
    setPColors([]);
    setNewColorName('');
    setNewColorHex('#6b4a32');
    setPVideo('');
  };

  const uploadWebpAsset = async (
    file: File,
    maxDim: number,
    quality: number,
    prefix: string,
  ): Promise<string> => {
    const dataUrl = await compressImageToWebp(file, maxDim, quality);
    const res = (await adminFetch('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ dataUrl, prefix }),
    })) as { url?: string };
    if (!res.url) {
      throw new Error('Upload succeeded without returning image URL');
    }
    return res.url;
  };

  const handleProductImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const remainingSlots = Math.max(0, 10 - pImages.length);
    if (remainingSlots <= 0) {
      showToast('Maximum 10 photos per product');
      return;
    }
    const batch = files.slice(0, remainingSlots);
    setUploadingImages(true);
    try {
      const uploadedUrls: string[] = [];
      let nextThumb = pThumb;
      for (let i = 0; i < batch.length; i += 1) {
        const file = batch[i];
        const isFirstOverall = pImages.length === 0 && i === 0;
        if (isFirstOverall) {
          const [fullUrl, thumbUrl] = await Promise.all([
            uploadWebpAsset(file, 960, 0.8, 'prod'),
            uploadWebpAsset(file, 420, 0.74, 'thumb'),
          ]);
          uploadedUrls.push(fullUrl);
          nextThumb = thumbUrl;
        } else {
          const fullUrl = await uploadWebpAsset(file, 960, 0.8, 'prod');
          uploadedUrls.push(fullUrl);
        }
      }
      setPImages((prev) => [...prev, ...uploadedUrls].slice(0, 10));
      if (nextThumb) setPThumb(nextThumb);
      showToast(`${uploadedUrls.length} WebP photo${uploadedUrls.length > 1 ? 's' : ''} uploaded`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not process image');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleRemoveProductPhoto = (index: number) => {
    setPImages((prev) => {
      const removed = prev[index];
      const next = prev.filter((_, i) => i !== index);
      if (removed) {
        setPColors((cols) => cols.map((c) => (c.image === removed ? { ...c, image: undefined } : c)));
      }
      return next;
    });
  };

  const handleSetCoverPhoto = (index: number) => {
    setPImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const target = prev[index];
      return [target, ...prev.filter((_, i) => i !== index)];
    });
    showToast('Updated cover photo');
  };

  const handleAddColorOption = (preset?: ProductColorOption) => {
    const name = (preset ? preset.name : newColorName).trim();
    const hex = preset ? preset.hex : newColorHex;
    if (!name) {
      showToast('Enter a color name');
      return;
    }
    if (pColors.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      showToast(`${name} is already added`);
      return;
    }
    if (pColors.length >= 12) {
      showToast('Maximum 12 color options');
      return;
    }
    setPColors((prev) => [...prev, { name, hex }]);
    if (!preset) {
      setNewColorName('');
    }
  };

  const handleProductVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) {
      showToast('Video must be under 30 MB (or paste a YouTube/TikTok link)');
      return;
    }
    setUploadingVideo(true);
    try {
      const res = await fetch('/api/admin/upload-video', {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'video/mp4',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: file,
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        throw new Error(body.error || 'Video upload failed');
      }
      setPVideo(body.url);
      showToast('Product video uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not upload video');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = pName.trim();
    const numericPrice = Math.max(0, Number(pPrice) || 0);
    if (!trimmedName || numericPrice <= 0) {
      showToast('Enter product name and price');
      return;
    }

    setSavingProduct(true);
    try {
      const coverImage = pImages[0] || undefined;
      const payload = {
        name: trimmedName,
        cat: pCat.trim() || 'Wardrobe',
        price: numericPrice,
        old: pOld && Number(pOld) > 0 ? Number(pOld) : 0,
        desc: pDesc.trim(),
        tag: pTag.trim() || undefined,
        image: coverImage,
        images: pImages,
        thumb: pThumb || coverImage,
        colors: pColors,
        video: pVideo.trim(),
      };

      if (editingId) {
        await adminFetch(`/api/admin/products/${encodeURIComponent(editingId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated');
      } else {
        await adminFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product added to catalog');
      }
      resetProductForm();
      await Promise.all([loadAdminOverview(), refreshCatalog()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSeedDefaults = async () => {
    try {
      await adminFetch('/api/admin/products/seed', {
        method: 'POST',
        body: JSON.stringify({ items: DEFAULT_PRODUCTS }),
      });
      await Promise.all([loadAdminOverview(), refreshCatalog()]);
      showToast('Curated catalog imported to MySQL');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await Promise.all([loadAdminOverview(), refreshCatalog()]);
      showToast('Product deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleUpdateOrderStatus = async (id: string, status: OrderDoc['status']) => {
    try {
      await adminFetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAdminOverview();
      showToast(`Order marked ${status}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDeleteOrder = async (id: string) => {
    try {
      await adminFetch(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await loadAdminOverview();
      showToast('Order removed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleUpdateInquiryStatus = async (id: string, status: InquiryDoc['status']) => {
    try {
      await adminFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAdminOverview();
      showToast(`Inquiry marked ${status}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    try {
      await adminFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await loadAdminOverview();
      showToast('Inquiry deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploadedUrl = await uploadWebpAsset(file, 1024, 0.8, 'gallery');
      setGImage(uploadedUrl);
      showToast('Gallery WebP photo uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not decode photo');
    }
  };

  const handleSaveGalleryItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!gImage) {
      showToast('Choose a photo first');
      return;
    }
    setSavingGallery(true);
    try {
      await adminFetch('/api/admin/gallery', {
        method: 'POST',
        body: JSON.stringify({
          cat: gCat,
          title: gTitle.trim() || `${gCat} Project`,
          image: gImage,
        }),
      });
      setGTitle('');
      setGImage('');
      await refreshCatalog();
      showToast('Added to gallery');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gallery upload failed');
    } finally {
      setSavingGallery(false);
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    try {
      await adminFetch(`/api/admin/gallery/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await refreshCatalog();
      showToast('Gallery photo deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSaveReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!rName.trim() || !rText.trim()) {
      showToast('Enter customer name and review');
      return;
    }
    setSavingReview(true);
    try {
      await adminFetch('/api/admin/reviews', {
        method: 'POST',
        body: JSON.stringify({
          name: rName.trim(),
          text: rText.trim(),
          stars: rStars,
        }),
      });
      setRName('');
      setRText('');
      setRStars(5);
      await refreshCatalog();
      showToast('Review published');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not publish review');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await adminFetch(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await refreshCatalog();
      showToast('Review deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await adminFetch('/api/admin/settings/text', {
        method: 'PUT',
        body: JSON.stringify({ siteText: sText }),
      });
      await refreshCatalog();
      showToast('Storefront content updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSlotImageUpload = async (slotKey: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploadedUrl = await uploadWebpAsset(
        file,
        slotKey === 'hero' ? 1280 : 600,
        0.8,
        `site-${slotKey}`,
      );
      await adminFetch(`/api/admin/settings/image/${encodeURIComponent(slotKey)}`, {
        method: 'PUT',
        body: JSON.stringify({ data: uploadedUrl }),
      });
      await refreshCatalog();
      showToast('Site WebP image updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update image');
    }
  };

  const handleAdminAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      showToast('Enter your email and password');
      return;
    }
    if (!hasAdmin && loginPassword.length < 8) {
      showToast('Password must be at least 8 characters');
      return;
    }
    if (!hasAdmin && loginPassword !== loginConfirm) {
      showToast('Passwords do not match');
      return;
    }
    setAuthSubmitting(true);
    try {
      if (!hasAdmin) {
        await setupAdminAccount(
          loginEmail.trim(),
          loginPassword,
          'Store Owner',
          setupToken.trim() || undefined,
        );
        setHasAdmin(true);
        showToast('Admin password configured');
      } else {
        await signInWithEmail(loginEmail.trim(), loginPassword);
        showToast('Signed in to Admin Studio');
      }
      setLoginPassword('');
      setLoginConfirm('');
      setSetupToken('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const orderSummary = useMemo(() => computeOrderSummary(orders), [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) {
        return false;
      }
      if (!q) return true;
      const itemsText = o.items.map((i) => i.name).join(' ').toLowerCase();
      return (
        o.id.toLowerCase().includes(q) ||
        o.name.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.address.toLowerCase().includes(q) ||
        itemsText.includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredSummary = useMemo(() => computeOrderSummary(filteredOrders), [filteredOrders]);

  if (!authReady) {
    return (
      <main className="min-h-[65vh] grid place-items-center px-6">
        <p className="text-sm text-[#6a584b] dark:text-[#b8a898]">Checking session...</p>
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-8 shadow-xl">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#cf9a3e]/20 text-[#86570f] dark:text-[#e5a362] grid place-items-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl mb-2 text-center">Admin Studio Portal</h1>
          {user && !isAdmin ? (
            <div className="text-center">
              <p className="text-sm text-[#6a584b] dark:text-[#b8a898] mb-5">
                Signed in as <strong>{user.email}</strong>. Store management requires an administrator account.
              </p>
              <button
                type="button"
                onClick={signOutUser}
                className="w-full py-3 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] font-semibold text-sm hover:border-[#cf9a3e] cursor-pointer"
              >
                Sign out and switch account
              </button>
            </div>
          ) : (
            <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
              <p className="text-sm text-[#6a584b] dark:text-[#b8a898] text-center">
                {hasAdmin
                  ? 'Sign in with your administrator email and password to manage products, orders, inquiries, and site content.'
                  : 'Create the store administrator account to unlock your MySQL Admin Studio.'}
              </p>

              <div>
                <label className="block text-xs font-semibold mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={hasAdmin ? 1 : 8}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={hasAdmin ? 'Enter password' : 'Minimum 8 characters'}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                />
              </div>

              {!hasAdmin && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Confirm Password</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={loginConfirm}
                      onChange={(e) => setLoginConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                    />
                  </div>
                  {setupTokenRequired && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">Setup Token</label>
                      <input
                        type="password"
                        required
                        value={setupToken}
                        onChange={(e) => setSetupToken(e.target.value)}
                        placeholder="ADMIN_SETUP_TOKEN from server .env"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                      />
                    </div>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 rounded-lg bg-[#cf9a3e] text-[#22140d] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {authSubmitting
                    ? 'Please wait...'
                    : hasAdmin
                      ? 'Sign In to Admin Studio'
                      : 'Create Admin Password'}
                </span>
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[75vh]">
      <section className="bg-gradient-to-r from-[#22140d] to-[#4b2f1c] text-[#f6efe2] py-8 px-6">
        <div className="max-w-[1240px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl">Inaya&apos;s Admin Studio</h1>
            <p className="text-xs sm:text-sm text-[#cdbfae] mt-0.5">
              Signed in as {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/30 text-sm hover:border-[#cf9a3e] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </section>

      <div className="max-w-[1240px] mx-auto px-4 md:px-6 py-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 pb-4 mb-8 border-b border-[#dccfbe] dark:border-[#3d2f25]">
          {[
            { id: 'products' as const, label: `Products (${dbProducts.length})`, icon: Package },
            { id: 'orders' as const, label: `Orders (${orders.length})`, icon: ShoppingBag },
            { id: 'inquiries' as const, label: `Inquiries (${inquiries.length})`, icon: MessageSquare },
            { id: 'gallery' as const, label: `Gallery (${gallery.length})`, icon: ImageIcon },
            { id: 'reviews' as const, label: `Reviews (${reviews.length})`, icon: Star },
            { id: 'settings' as const, label: 'Site Content', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#cf9a3e] text-[#22140d]'
                    : 'bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] hover:border-[#cf9a3e]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Products Tab */}
        {tab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-[430px_1fr] gap-8 items-start">
            <form
              onSubmit={handleSaveProduct}
              className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl">
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs underline text-[#86570f] dark:text-[#e5a362] cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={pCat}
                    onChange={(e) => setPCat(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                  >
                    {STORE_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.queryCat}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Badge (optional)</label>
                  <input
                    type="text"
                    value={pTag}
                    onChange={(e) => setPTag(e.target.value)}
                    placeholder="Bestseller / New"
                    className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Price (BDT) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm tabular-price"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Old Price (optional)</label>
                  <input
                    type="number"
                    min={0}
                    value={pOld}
                    onChange={(e) => setPOld(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm tabular-price"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                />
              </div>

              {/* Multi-photo uploader (5+ recommended, up to 10) */}
              <div className="p-3.5 rounded-xl border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/30 dark:bg-[#17110d]/50 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#86570f] dark:text-[#e5a362]" />
                    <span>Product Photos (5+ supported, max 10)</span>
                  </label>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      pImages.length >= 5
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[#cf9a3e]/20 text-[#86570f] dark:text-[#e5a362]'
                    }`}
                  >
                    {pImages.length} / 10
                  </span>
                </div>

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingImages || pImages.length >= 10}
                  onChange={handleProductImageUpload}
                  className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#cf9a3e] file:text-[#22140d] file:font-semibold cursor-pointer"
                />
                {uploadingImages && (
                  <p className="text-[11px] text-[#86570f] dark:text-[#e5a362]">
                    Compressing &amp; uploading photos to WebP...
                  </p>
                )}

                {pImages.length > 0 && (
                  <div className="grid grid-cols-5 gap-2 pt-1">
                    {pImages.map((src, idx) => (
                      <div
                        key={`${src}-${idx}`}
                        className="relative group rounded-lg overflow-hidden border border-[#dccfbe] dark:border-[#3d2f25] bg-[#ece3d6]"
                      >
                        <img src={src} alt={`Photo ${idx + 1}`} className="w-full h-14 object-cover" />
                        <button
                          type="button"
                          aria-label={`Remove photo ${idx + 1}`}
                          onClick={() => handleRemoveProductPhoto(idx)}
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white grid place-items-center text-[10px] cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                        {idx === 0 ? (
                          <span className="absolute bottom-0 inset-x-0 bg-[#cf9a3e] text-[#22140d] text-[9px] font-bold text-center py-0.5">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetCoverPhoto(idx)}
                            className="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[9px] text-center py-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            #{idx + 1} Set Cover
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Color Swatches & Color-to-Photo Linking */}
              <div className="p-3.5 rounded-xl border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/30 dark:bg-[#17110d]/50 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#86570f] dark:text-[#e5a362]" />
                    <span>Available Colors &amp; Photo Link</span>
                  </label>
                  <span className="text-[11px] text-[#6a584b] dark:text-[#b8a898]">
                    {pColors.length} added
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {COLOR_PRESETS.map((preset) => {
                    const active = pColors.some(
                      (c) => c.name.toLowerCase() === preset.name.toLowerCase(),
                    );
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => handleAddColorOption(preset)}
                        disabled={active}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#cf9a3e] bg-[#cf9a3e]/20 opacity-60'
                            : 'border-[#dccfbe] dark:border-[#3d2f25] bg-white dark:bg-[#241a14] hover:border-[#cf9a3e]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: preset.hex }}
                        />
                        <span>{preset.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2 items-center pt-1">
                  <input
                    type="color"
                    aria-label="Pick custom color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    className="w-9 h-8 p-0.5 rounded border border-[#dccfbe] dark:border-[#3d2f25] bg-white cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    placeholder="Custom color name (e.g. Royal Teak)"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-white dark:bg-[#241a14] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddColorOption()}
                    className="px-2.5 py-1.5 rounded-lg bg-[#cf9a3e]/25 text-[#86570f] dark:text-[#e5a362] font-semibold text-xs hover:bg-[#cf9a3e]/40 cursor-pointer shrink-0"
                  >
                    + Add
                  </button>
                </div>

                {pColors.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {pColors.map((col, idx) => (
                      <div
                        key={col.name}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] text-xs"
                      >
                        <input
                          type="color"
                          aria-label={`Color picker for ${col.name}`}
                          value={col.hex}
                          onChange={(e) =>
                            setPColors((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, hex: e.target.value } : c)),
                            )
                          }
                          className="w-6 h-6 p-0 border-0 rounded cursor-pointer shrink-0"
                        />
                        <span className="font-medium truncate flex-1">{col.name}</span>
                        {pImages.length > 0 && (
                          <select
                            aria-label={`Link photo for ${col.name}`}
                            value={col.image || ''}
                            onChange={(e) =>
                              setPColors((prev) =>
                                prev.map((c, i) =>
                                  i === idx ? { ...c, image: e.target.value || undefined } : c,
                                ),
                              )
                            }
                            className="px-1.5 py-1 rounded border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea] dark:bg-[#17110d] text-[11px] max-w-[115px]"
                          >
                            <option value="">Auto photo</option>
                            {pImages.map((imgUrl, pIdx) => (
                              <option key={`${imgUrl}-${pIdx}`} value={imgUrl}>
                                Photo #{pIdx + 1}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${col.name}`}
                          onClick={() => setPColors((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-600 dark:text-red-400 hover:bg-red-500/10 p-1 rounded cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Video (Upload MP4/WebM or Paste YouTube/Video URL) */}
              <div className="p-3.5 rounded-xl border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/30 dark:bg-[#17110d]/50 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-[#86570f] dark:text-[#e5a362]" />
                    <span>Product Video (Optional)</span>
                  </label>
                  {pVideo && (
                    <button
                      type="button"
                      onClick={() => setPVideo('')}
                      className="text-[11px] text-red-600 dark:text-red-400 underline cursor-pointer"
                    >
                      Remove Video
                    </button>
                  )}
                </div>

                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  disabled={uploadingVideo}
                  onChange={handleProductVideoUpload}
                  className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#cf9a3e] file:text-[#22140d] file:font-semibold cursor-pointer"
                />
                {uploadingVideo && (
                  <p className="text-[11px] text-[#86570f] dark:text-[#e5a362]">
                    Uploading video to server (max 30 MB)...
                  </p>
                )}

                <input
                  type="text"
                  value={pVideo}
                  onChange={(e) => setPVideo(e.target.value)}
                  placeholder="Or paste YouTube / TikTok / direct .mp4 URL"
                  className="w-full px-3 py-1.5 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-white dark:bg-[#241a14] text-xs"
                />

                {pVideo && /\.(mp4|webm|mov)(\?.*)?$/i.test(pVideo) && (
                  <video
                    src={pVideo}
                    controls
                    className="w-full max-h-36 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-black"
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={savingProduct || uploadingImages || uploadingVideo}
                className="w-full py-2.5 rounded-lg bg-[#cf9a3e] text-[#22140d] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:brightness-105 disabled:opacity-60 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{savingProduct ? 'Saving...' : editingId ? 'Save Changes' : 'Add Product'}</span>
              </button>
            </form>

            <div className="space-y-4">
              {dbProducts.length === 0 && (
                <div className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg">Database Catalog Is Empty</h3>
                    <p className="text-xs text-[#6a584b] dark:text-[#b8a898]">
                      The storefront is displaying curated fallback products. Import them into MySQL to edit or customize prices.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeedDefaults}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#cf9a3e] text-[#22140d] font-semibold text-xs sm:text-sm cursor-pointer"
                  >
                    <Database className="w-4 h-4" />
                    <span>Import 12 Curated Products</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {dbProducts.map((item) => {
                  const photoCount = item.images?.length || (item.image ? 1 : 0);
                  const colorCount = item.colors?.length || 0;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-4 flex gap-3.5 items-center"
                    >
                      <img
                        src={item.image || DEFAULT_PRODUCTS[0].image}
                        alt={item.name}
                        className="w-20 h-20 rounded-xl object-cover bg-[#ece3d6] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-[11px] uppercase tracking-wider font-bold text-[#86570f] dark:text-[#e5a362]">
                          {item.cat}
                        </span>
                        <h3 className="font-display text-base truncate">{item.name}</h3>
                        <p className="text-sm font-bold tabular-price">{formatTaka(item.price)}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1 text-[10px] text-[#6a584b] dark:text-[#b8a898]">
                          <span>{photoCount} Photo{photoCount === 1 ? '' : 's'}</span>
                          {colorCount > 0 && <span>· {colorCount} Colors</span>}
                          {item.video && <span>· Video</span>}
                        </div>
                        <div className="flex gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id);
                              setPName(item.name);
                              setPCat(item.cat);
                              setPPrice(String(item.price));
                              setPOld(item.old ? String(item.old) : '');
                              setPTag(item.tag || '');
                              setPDesc(item.desc || '');
                              const existingGallery =
                                item.images && item.images.length > 0
                                  ? item.images
                                  : item.image
                                    ? [item.image]
                                    : [];
                              setPImages(existingGallery);
                              setPThumb(item.thumb || '');
                              setPColors(item.colors || []);
                              setPVideo(item.video || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#dccfbe] dark:border-[#3d2f25] text-xs hover:border-[#cf9a3e] cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-400/40 text-xs text-red-700 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Orders Tab (Excel Sheet + Financial Summary) */}
        {tab === 'orders' && (
          <div className="space-y-6">
            {/* Financial & Delivery KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white dark:bg-[#241a14] border border-emerald-500/35 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <span>Delivered (টাকা পেলাম)</span>
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="text-2xl font-bold mt-1.5 tabular-price text-emerald-700 dark:text-emerald-300">
                  {formatTaka(orderSummary.deliveredRevenue)}
                </div>
                <p className="text-xs text-[#6a584b] dark:text-[#b8a898] mt-0.5">
                  {orderSummary.deliveredCount} delivered order{orderSummary.deliveredCount === 1 ? '' : 's'}
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#cf9a3e]/40 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#86570f] dark:text-[#e5a362]">
                  <span>Confirmed (Processing)</span>
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div className="text-2xl font-bold mt-1.5 tabular-price">
                  {formatTaka(orderSummary.confirmedValue)}
                </div>
                <p className="text-xs text-[#6a584b] dark:text-[#b8a898] mt-0.5">
                  {orderSummary.confirmedCount} confirmed order{orderSummary.confirmedCount === 1 ? '' : 's'}
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#6a584b] dark:text-[#b8a898]">
                  <span>New Orders (Pending)</span>
                  <Clock className="w-4 h-4" />
                </div>
                <div className="text-2xl font-bold mt-1.5 tabular-price">
                  {formatTaka(orderSummary.newValue)}
                </div>
                <p className="text-xs text-[#6a584b] dark:text-[#b8a898] mt-0.5">
                  {orderSummary.newCount} pending order{orderSummary.newCount === 1 ? '' : 's'}
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#241a14] border border-red-400/35 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-red-700 dark:text-red-400">
                  <span>Cancelled Orders</span>
                  <XCircle className="w-4 h-4" />
                </div>
                <div className="text-2xl font-bold mt-1.5 tabular-price text-red-700 dark:text-red-400">
                  {formatTaka(orderSummary.cancelledValue)}
                </div>
                <p className="text-xs text-[#6a584b] dark:text-[#b8a898] mt-0.5">
                  {orderSummary.cancelledCount} cancelled order{orderSummary.cancelledCount === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            {/* Search, Filter & Excel Export Bar */}
            <div className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-[#6a584b] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search customer, phone, product, ID..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Delivered', 'Confirmed', 'New', 'Cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-[#cf9a3e] text-[#22140d]'
                          : 'border border-[#dccfbe] dark:border-[#3d2f25] hover:border-[#cf9a3e]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOrderViewMode('sheet')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      orderViewMode === 'sheet'
                        ? 'bg-[#22140d] text-[#f6efe2] dark:bg-[#cf9a3e] dark:text-[#22140d]'
                        : 'hover:bg-[#f7f2ea] dark:hover:bg-[#17110d]'
                    }`}
                  >
                    <TableIcon className="w-3.5 h-3.5" />
                    <span>Excel Sheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderViewMode('cards')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      orderViewMode === 'cards'
                        ? 'bg-[#22140d] text-[#f6efe2] dark:bg-[#cf9a3e] dark:text-[#22140d]'
                        : 'hover:bg-[#f7f2ea] dark:hover:bg-[#17110d]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Cards</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={filteredOrders.length === 0}
                  onClick={() => downloadOrdersXlsx(filteredOrders)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#177a42] text-white text-xs font-semibold hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Download Excel (.xlsx)</span>
                </button>

                <button
                  type="button"
                  disabled={filteredOrders.length === 0}
                  onClick={() => downloadOrdersCsv(filteredOrders)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] text-xs font-semibold hover:border-[#cf9a3e] disabled:opacity-50 cursor-pointer"
                >
                  <span>CSV</span>
                </button>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <p className="text-sm text-[#6a584b] dark:text-[#b8a898]">
                {orders.length === 0
                  ? 'No customer orders yet.'
                  : 'No orders match your current search or filter.'}
              </p>
            ) : orderViewMode === 'sheet' ? (
              <div className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#22140d] text-[#f6efe2] border-b border-[#3d2f25]">
                        <th className="py-3 px-3 font-semibold border-r border-white/10">SL</th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10 whitespace-nowrap">
                          Order ID &amp; Date
                        </th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10 whitespace-nowrap">
                          Customer &amp; Phone
                        </th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10 min-w-[180px]">
                          Address
                        </th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10 min-w-[210px]">
                          Ordered Product(s)
                        </th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10">Payment</th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10 text-right whitespace-nowrap">
                          Order Total
                        </th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10 text-right whitespace-nowrap">
                          Received (৳)
                        </th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10 whitespace-nowrap">
                          Delivery Status
                        </th>
                        <th className="py-3 px-3 font-semibold border-r border-white/10 min-w-[120px]">
                          Note
                        </th>
                        <th className="py-3 px-3 font-semibold text-center">Del</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order, idx) => {
                        const isDelivered = order.status === 'Delivered';
                        const isCancelled = order.status === 'Cancelled';
                        return (
                          <tr
                            key={order.id}
                            className={`border-b border-[#dccfbe]/70 dark:border-[#3d2f25] ${
                              idx % 2 === 1
                                ? 'bg-[#f7f2ea]/45 dark:bg-[#17110d]/40'
                                : 'bg-white dark:bg-[#241a14]'
                            }`}
                          >
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25] tabular-price font-semibold">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25] whitespace-nowrap">
                              <span className="font-bold block tabular-price">{order.id}</span>
                              <span className="text-[11px] text-[#6a584b] dark:text-[#b8a898]">
                                {formatOrderDateBd(order.createdAt)}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25] whitespace-nowrap">
                              <span className="font-semibold block">{order.name}</span>
                              <a
                                href={`tel:${order.phone}`}
                                className="text-[11px] text-[#86570f] dark:text-[#e5a362] hover:underline tabular-price"
                              >
                                {order.phone}
                              </a>
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25] text-[#4a3a2e] dark:text-[#d6c6b6]">
                              {order.address}
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25]">
                              <ul className="space-y-0.5">
                                {order.items.map((i, k) => (
                                  <li key={`${i.id}-${k}`}>
                                    <span className="font-medium">{i.name}</span> × {i.qty}{' '}
                                    <span className="text-[#6a584b] dark:text-[#b8a898] tabular-price">
                                      ({formatTaka(i.price)})
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25] whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded bg-[#cf9a3e]/20 text-[#86570f] dark:text-[#e5a362] font-bold">
                                {order.paymentMethod}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25] text-right font-bold tabular-price whitespace-nowrap">
                              {formatTaka(order.total)}
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25] text-right font-bold tabular-price whitespace-nowrap">
                              {isDelivered ? (
                                <span className="text-emerald-700 dark:text-emerald-400">
                                  {formatTaka(order.total)}
                                </span>
                              ) : isCancelled ? (
                                <span className="text-red-600 dark:text-red-400">৳ 0 (Cancelled)</span>
                              ) : (
                                <span className="text-[#6a584b] dark:text-[#b8a898]">Pending</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25]">
                              <select
                                aria-label={`Order status for ${order.name}`}
                                value={order.status}
                                onChange={(e) =>
                                  handleUpdateOrderStatus(
                                    order.id,
                                    e.target.value as OrderDoc['status'],
                                  )
                                }
                                className={`px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                                  isDelivered
                                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                    : isCancelled
                                      ? 'border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-300'
                                      : order.status === 'Confirmed'
                                        ? 'border-[#cf9a3e] bg-[#cf9a3e]/20 text-[#86570f] dark:text-[#e5a362]'
                                        : 'border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea] dark:bg-[#17110d]'
                                }`}
                              >
                                <option value="New">New</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-3 border-r border-[#dccfbe]/50 dark:border-[#3d2f25] text-[#6a584b] dark:text-[#b8a898]">
                              {order.note || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <button
                                type="button"
                                aria-label={`Delete order ${order.id}`}
                                onClick={() => handleDeleteOrder(order.id)}
                                className="p-1.5 rounded border border-red-400/40 text-red-700 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#ece3d6] dark:bg-[#17110d] font-bold border-t-2 border-[#cf9a3e]">
                        <td colSpan={6} className="py-3 px-3 text-right">
                          Sheet Summary ({filteredSummary.totalOrders} Orders · {filteredSummary.deliveredCount} Delivered · {filteredSummary.cancelledCount} Cancelled):
                        </td>
                        <td className="py-3 px-3 text-right tabular-price whitespace-nowrap">
                          {formatTaka(filteredSummary.totalValue)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-price whitespace-nowrap text-emerald-700 dark:text-emerald-400">
                          {formatTaka(filteredSummary.deliveredRevenue)}
                        </td>
                        <td colSpan={3} className="py-3 px-3 text-xs text-red-700 dark:text-red-400 tabular-price">
                          Cancelled: {formatTaka(filteredSummary.cancelledValue)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            ) : (
              filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="font-display text-lg">{order.name}</strong>
                      <span className="text-[11px] font-mono text-[#6a584b] dark:text-[#b8a898]">
                        {order.id}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-[#cf9a3e]/20 text-[#86570f] dark:text-[#e5a362] font-bold">
                        {order.paymentMethod}
                      </span>
                      <span className="text-xs text-[#6a584b] dark:text-[#b8a898] tabular-price">
                        {order.phone}
                      </span>
                    </div>
                    <p className="text-xs text-[#6a584b] dark:text-[#b8a898]">{order.address}</p>
                    {order.note && <p className="text-xs italic">Note: {order.note}</p>}
                    <p className="text-xs pt-1">
                      {order.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <strong className="text-lg font-bold tabular-price mr-2">
                      {formatTaka(order.total)}
                    </strong>
                    <select
                      aria-label={`Order status for ${order.name}`}
                      value={order.status}
                      onChange={(e) =>
                        handleUpdateOrderStatus(order.id, e.target.value as OrderDoc['status'])
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea] dark:bg-[#17110d] text-xs font-semibold"
                    >
                      <option value="New">New</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                    <button
                      type="button"
                      aria-label="Delete order"
                      onClick={() => handleDeleteOrder(order.id)}
                      className="p-2 rounded-lg border border-red-400/40 text-red-700 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Inquiries Tab */}
        {tab === 'inquiries' && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <p className="text-sm text-[#6a584b] dark:text-[#b8a898]">
                No custom quote inquiries yet.
              </p>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="font-display text-lg">{inq.name}</strong>
                      <span className="text-xs px-2 py-0.5 rounded bg-[#cf9a3e]/20 text-[#86570f] dark:text-[#e5a362] font-bold">
                        {inq.interest}
                      </span>
                      <span className="text-xs text-[#6a584b] dark:text-[#b8a898] tabular-price">
                        {inq.phone}
                      </span>
                    </div>
                    {inq.message && (
                      <p className="text-sm text-[#6a584b] dark:text-[#b8a898]">{inq.message}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <select
                      aria-label={`Inquiry status for ${inq.name}`}
                      value={inq.status}
                      onChange={(e) =>
                        handleUpdateInquiryStatus(inq.id, e.target.value as InquiryDoc['status'])
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea] dark:bg-[#17110d] text-xs font-semibold"
                    >
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Closed">Closed</option>
                    </select>
                    <button
                      type="button"
                      aria-label="Delete inquiry"
                      onClick={() => handleDeleteInquiry(inq.id)}
                      className="p-2 rounded-lg border border-red-400/40 text-red-700 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Gallery Tab */}
        {tab === 'gallery' && (
          <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 items-start">
            <form
              onSubmit={handleSaveGalleryItem}
              className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-6 space-y-4"
            >
              <h2 className="font-display text-xl">Upload Gallery Photo</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={gCat}
                  onChange={(e) => setGCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                >
                  {['Wardrobe', 'Bedroom', 'Living Room', 'Dining', 'Storage'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Project Title</label>
                <input
                  type="text"
                  value={gTitle}
                  onChange={(e) => setGTitle(e.target.value)}
                  placeholder="e.g. Walnut Sliding Wardrobe — Uttara"
                  className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Photo *</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleGalleryUpload}
                  className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#cf9a3e] file:text-[#22140d] file:font-semibold"
                />
                {gImage && (
                  <img
                    src={gImage}
                    alt="Preview"
                    className="mt-2 h-28 w-full object-cover rounded-lg border border-[#dccfbe]"
                  />
                )}
              </div>
              <button
                type="submit"
                disabled={savingGallery}
                className="w-full py-2.5 rounded-lg bg-[#cf9a3e] text-[#22140d] font-semibold text-sm cursor-pointer"
              >
                {savingGallery ? 'Uploading...' : 'Publish to Gallery'}
              </button>
            </form>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {gallery.map((g) => (
                <div
                  key={g.id}
                  className="rounded-xl overflow-hidden bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25]"
                >
                  <img
                    src={g.image}
                    alt={g.title}
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold text-[#86570f] dark:text-[#e5a362] block">
                        {g.cat}
                      </span>
                      <p className="text-xs font-medium truncate">{g.title}</p>
                    </div>
                    {!g.id.startsWith('g') && (
                      <button
                        type="button"
                        aria-label="Delete gallery item"
                        onClick={() => handleDeleteGalleryItem(g.id)}
                        className="p-1.5 rounded text-red-700 dark:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews Tab */}
        {tab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 items-start">
            <form
              onSubmit={handleSaveReview}
              className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-6 space-y-4"
            >
              <h2 className="font-display text-xl">Add Customer Review</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Customer Name &amp; City *</label>
                <input
                  type="text"
                  required
                  value={rName}
                  onChange={(e) => setRName(e.target.value)}
                  placeholder="e.g. Ayesha Siddika · Mirpur"
                  className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stars</label>
                <select
                  value={rStars}
                  onChange={(e) => setRStars(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                >
                  {[5, 4, 3, 2, 1].map((s) => (
                    <option key={s} value={s}>
                      {s} Stars
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Quote *</label>
                <textarea
                  rows={3}
                  required
                  value={rText}
                  onChange={(e) => setRText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingReview}
                className="w-full py-2.5 rounded-lg bg-[#cf9a3e] text-[#22140d] font-semibold text-sm cursor-pointer"
              >
                {savingReview ? 'Saving...' : 'Add Review'}
              </button>
            </form>

            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-4 flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="text-[#d9a441] text-sm">{'★'.repeat(rev.stars)}</div>
                    <strong className="text-sm">{rev.name}</strong>
                    <p className="text-sm text-[#6a584b] dark:text-[#b8a898] mt-1">{rev.text}</p>
                  </div>
                  {!rev.id.startsWith('r') && (
                    <button
                      type="button"
                      aria-label="Delete review"
                      onClick={() => handleDeleteReview(rev.id)}
                      className="p-2 rounded text-red-700 dark:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl">Storefront Copy &amp; Contact Info</h2>
                <button
                  type="button"
                  onClick={() => setSText(DEFAULT_SITE_TEXT)}
                  className="text-xs underline text-[#86570f] dark:text-[#e5a362] cursor-pointer"
                >
                  Reset defaults
                </button>
              </div>
              {(
                [
                  ['hero_eyebrow', 'Hero Eyebrow'],
                  ['hero_title', 'Hero Heading'],
                  ['hero_text', 'Hero Subtitle'],
                  ['phone', 'Phone Number'],
                  ['wa', 'WhatsApp Digits (880...)'],
                  ['pay_bkash_nagad', 'bKash / Nagad Number'],
                  ['pay_rocket', 'Rocket (DBBL) Number'],
                  ['pay_ibbl', 'Islami Bank (IBBL) Account'],
                  ['address', 'Showroom Address'],
                  ['tagline', 'Top Ticker Tagline'],
                  ['foot_text', 'Footer Tagline'],
                ] as [keyof SiteTextConfig, string][]
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-semibold mb-1">{label}</label>
                  <input
                    type="text"
                    value={sText[key]}
                    onChange={(e) => setSText((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-[#dccfbe] dark:border-[#3d2f25] bg-[#f7f2ea]/40 dark:bg-[#17110d] text-sm"
                  />
                </div>
              ))}

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full py-2.5 rounded-lg bg-[#cf9a3e] text-[#22140d] font-semibold text-sm cursor-pointer"
              >
                {savingSettings ? 'Saving...' : 'Save Site Content'}
              </button>
            </form>

            <div className="rounded-2xl bg-white dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25] p-6 space-y-4">
              <h2 className="font-display text-xl">Hero &amp; Category Image Overrides</h2>
              <p className="text-xs text-[#6a584b] dark:text-[#b8a898]">
                Upload custom photographs to replace the hero cover or individual category thumbnails. Customer support portrait remains locked read-only.
              </p>

              <div className="p-3 rounded-xl border border-[#dccfbe] dark:border-[#3d2f25] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={siteImages.hero || STUDIO_MEDIA.heroCover}
                    alt="Hero Cover"
                    className="w-16 h-12 rounded-lg object-cover bg-[#ece3d6]"
                  />
                  <span className="text-sm font-semibold">Hero Cover Photo</span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  aria-label="Upload Hero Cover Photo"
                  onChange={(e) => handleSlotImageUpload('hero', e)}
                  className="text-xs max-w-[180px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STORE_CATEGORIES.slice(0, 6).map((cat) => (
                  <div
                    key={cat.key}
                    className="p-3 rounded-xl border border-[#dccfbe] dark:border-[#3d2f25] space-y-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={siteImages[cat.key] || cat.image}
                        alt={cat.name}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <span className="text-xs font-semibold">{cat.name}</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      aria-label={`Upload photo for ${cat.name}`}
                      onChange={(e) => handleSlotImageUpload(cat.key, e)}
                      className="text-[11px] w-full"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
