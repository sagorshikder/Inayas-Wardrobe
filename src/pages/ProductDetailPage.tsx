import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Film, Heart, Play } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import type { ProductColorOption } from '../data/catalog';
import { renderSelectiveColorPreview } from '../utils/colorFinishPreview';
import { formatTaka } from '../utils/commerce';

const DEFAULT_FINISH_COLORS: ProductColorOption[] = [
  { name: 'Walnut Brown', hex: '#6b4a32' },
  { name: 'Natural Oak', hex: '#c49a62' },
  { name: 'Matte White', hex: '#f1ede6' },
  { name: 'Charcoal Grey', hex: '#444446' },
];

type MediaSlide =
  | { type: 'image'; src: string }
  | { type: 'video'; src: string };

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed') && parts[1]) {
        return `https://www.youtube.com/embed/${encodeURIComponent(parts[1])}`;
      }
    }
  } catch {
    // ignore invalid URL
  }
  return null;
}

function isDirectVideoFile(url: string): boolean {
  return url.startsWith('/uploads/') || /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url);
}

export function ProductDetailPage() {
  const { products, route, navigate, addToCart, openCheckout, wishlist, toggleWishlist, siteText, t } =
    useStore();

  const productId = useMemo(() => {
    const qIdx = route.indexOf('?');
    return new URLSearchParams(qIdx >= 0 ? route.slice(qIdx + 1) : '').get('id') || '1';
  }, [route]);

  const product = useMemo(
    () => products.find((p) => p.id === productId) || products[0],
    [products, productId],
  );

  const photos = useMemo(() => {
    if (!product) return [];
    const list = (product.images || []).filter(Boolean);
    const merged = list.length > 0 ? list : [product.image];
    return Array.from(new Set(merged));
  }, [product]);

  const mediaSlides = useMemo<MediaSlide[]>(() => {
    const slides: MediaSlide[] = photos.map((src) => ({ type: 'image', src }));
    if (product?.video && product.video.trim()) {
      slides.push({ type: 'video', src: product.video.trim() });
    }
    return slides;
  }, [photos, product?.video]);

  const colorOptions = useMemo<ProductColorOption[]>(() => {
    if (product?.colors && product.colors.length > 0) {
      return product.colors;
    }
    return DEFAULT_FINISH_COLORS;
  }, [product?.colors]);

  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>(colorOptions[0]?.name || 'Walnut Brown');
  const [recoloredState, setRecoloredState] = useState<{ slideSrc: string; url: string | null } | null>(null);

  useEffect(() => {
    setSlideIdx(0);
    setSelectedColor(colorOptions[0]?.name || 'Walnut Brown');
    setRecoloredState(null);
  }, [product?.id, colorOptions]);

  const activeColorObj =
    colorOptions.find((c) => c.name === selectedColor) || colorOptions[0] || DEFAULT_FINISH_COLORS[0];

  const currentSlide = mediaSlides[slideIdx] || mediaSlides[0];
  const hasDedicatedColorImage = Boolean(
    activeColorObj?.image && currentSlide?.type === 'image' && currentSlide.src === activeColorObj.image,
  );

  useEffect(() => {
    let active = true;
    if (!currentSlide || currentSlide.type !== 'image' || hasDedicatedColorImage) {
      setRecoloredState(null);
      return;
    }
    const targetSrc = currentSlide.src;
    renderSelectiveColorPreview(targetSrc, activeColorObj).then((previewUrl) => {
      if (active) {
        setRecoloredState({ slideSrc: targetSrc, url: previewUrl });
      }
    });
    return () => {
      active = false;
    };
  }, [currentSlide, activeColorObj, hasDedicatedColorImage]);

  const recoloredImageSrc =
    currentSlide?.type === 'image' && recoloredState?.slideSrc === currentSlide.src
      ? recoloredState.url
      : null;

  if (!product) {
    return (
      <main className="max-w-[1240px] mx-auto px-6 py-16 text-center">
        <p className="mb-4">Product not found.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-5 py-2.5 rounded-lg bg-[#cf9a3e] text-[#22140d] font-semibold text-sm cursor-pointer"
        >
          Back to Shop
        </button>
      </main>
    );
  }

  const handleSelectColor = (col: ProductColorOption) => {
    setSelectedColor(col.name);
    if (col.image) {
      const targetIdx = mediaSlides.findIndex((s) => s.type === 'image' && s.src === col.image);
      if (targetIdx >= 0) {
        setSlideIdx(targetIdx);
      }
    }
  };

  const ytEmbed =
    currentSlide?.type === 'video' ? getYouTubeEmbedUrl(currentSlide.src) : null;
  const directVideo =
    currentSlide?.type === 'video' && isDirectVideoFile(currentSlide.src);

  const wished = wishlist.includes(product.id);
  const waMessage = `Hello, I am interested in ${product.name} (${selectedColor}), price ${formatTaka(
    product.price,
  )}.`;
  const variantId = `${product.id}-${selectedColor.replace(/\s+/g, '')}`;
  const variantName = `${product.name} (${selectedColor})`;
  const cartThumbImage = activeColorObj?.image || product.image;

  const related = products
    .filter((x) => x.cat === product.cat && x.id !== product.id)
    .concat(products.filter((x) => x.cat !== product.cat && x.id !== product.id))
    .slice(0, 4);

  return (
    <main className="max-w-[1240px] mx-auto px-4 md:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
        {/* Multi-Photo + Video Gallery Column */}
        <div>
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#ece3d6] dark:bg-[#241a14] border border-[#dccfbe] dark:border-[#3d2f25]">
            {currentSlide?.type === 'video' ? (
              ytEmbed ? (
                <iframe
                  src={ytEmbed}
                  title={`${product.name} video`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : directVideo ? (
                <video
                  src={currentSlide.src}
                  controls
                  playsInline
                  poster={product.image}
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <div className="relative w-full h-full grid place-items-center bg-[#17110d]">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover opacity-40"
                  />
                  <a
                    href={currentSlide.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#cf9a3e] text-[#22140d] font-bold text-sm shadow-lg hover:brightness-105"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Watch Product Video</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )
            ) : (
              <img
                src={recoloredImageSrc || currentSlide?.src || product.image}
                alt={`${product.name} — ${selectedColor}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-opacity duration-200"
              />
            )}

            {mediaSlides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous media"
                  onClick={() =>
                    setSlideIdx((i) => (i - 1 + mediaSlides.length) % mediaSlides.length)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 dark:bg-[#241a14]/90 text-[#22140d] dark:text-[#f1e6d8] grid place-items-center shadow-md cursor-pointer z-10"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next media"
                  onClick={() => setSlideIdx((i) => (i + 1) % mediaSlides.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 dark:bg-[#241a14]/90 text-[#22140d] dark:text-[#f1e6d8] grid place-items-center shadow-md cursor-pointer z-10"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <span className="absolute right-3 bottom-3 px-2.5 py-0.5 rounded-full bg-black/65 text-white text-xs tabular-price z-10">
                  {slideIdx + 1} / {mediaSlides.length}
                </span>
              </>
            )}
          </div>

          {mediaSlides.length > 1 && (
            <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
              {mediaSlides.map((slide, i) => (
                <button
                  key={`${slide.type}-${slide.src}-${i}`}
                  type="button"
                  aria-label={slide.type === 'video' ? 'Watch product video' : `View photo ${i + 1}`}
                  onClick={() => setSlideIdx(i)}
                  className={`relative w-18 h-18 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    i === slideIdx
                      ? 'border-[#cf9a3e] opacity-100'
                      : 'border-[#dccfbe] dark:border-[#3d2f25] opacity-75 hover:opacity-100'
                  }`}
                >
                  {slide.type === 'video' ? (
                    <div className="w-full h-full bg-[#22140d] text-[#f6efe2] flex flex-col items-center justify-center gap-1">
                      <Film className="w-5 h-5 text-[#cf9a3e]" />
                      <span className="text-[10px] font-bold uppercase tracking-wide">Video</span>
                    </div>
                  ) : (
                    <img src={slide.src} alt="" className="w-full h-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="space-y-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6a584b] dark:text-[#b8a898]">
              {product.cat}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl mt-1">
              {product.name}{' '}
              <span className="text-[#86570f] dark:text-[#e5a362] font-normal text-2xl sm:text-3xl">
                — {selectedColor}
              </span>
            </h1>
          </div>

          <div className="flex items-baseline gap-3 tabular-price">
            <span className="text-3xl font-bold text-[#86570f] dark:text-[#e5a362]">
              {formatTaka(product.price)}
            </span>
            {Number(product.old) > product.price && (
              <span className="text-base text-[#6a584b] dark:text-[#b8a898] line-through">
                {formatTaka(Number(product.old))}
              </span>
            )}
          </div>

          <p className="text-sm sm:text-base text-[#4a3a2e] dark:text-[#d6c6b6] leading-relaxed">
            {product.desc}
          </p>

          {/* Interactive Finish / Color Swatch Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold">
                Finish / Color:{' '}
                <strong className="text-[#86570f] dark:text-[#e5a362]">{selectedColor}</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((col) => {
                const active = col.name === selectedColor;
                return (
                  <button
                    key={col.name}
                    type="button"
                    onClick={() => handleSelectColor(col)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'border-[#cf9a3e] bg-[#cf9a3e]/15 text-[#22140d] dark:text-[#f6efe2] shadow-xs'
                        : 'border-[#dccfbe] dark:border-[#3d2f25] bg-white dark:bg-[#241a14] hover:border-[#cf9a3e]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/25 shrink-0"
                      style={{ backgroundColor: col.hex }}
                    />
                    <span>{col.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                addToCart({
                  id: variantId,
                  name: variantName,
                  price: product.price,
                  image: cartThumbImage,
                })
              }
              className="px-6 py-3 rounded-xl border border-[#dccfbe] dark:border-[#3d2f25] bg-white dark:bg-[#241a14] font-semibold text-sm hover:border-[#cf9a3e] cursor-pointer"
            >
              {t.addToCart}
            </button>

            <button
              type="button"
              onClick={() =>
                openCheckout([
                  {
                    id: variantId,
                    name: variantName,
                    price: product.price,
                    qty: 1,
                    image: cartThumbImage,
                  },
                ])
              }
              className="px-6 py-3 rounded-xl bg-[#b87333] text-white font-semibold text-sm hover:bg-[#8a5222] cursor-pointer"
            >
              {t.orderNow}
            </button>

            <a
              href={`https://wa.me/${siteText.wa}?text=${encodeURIComponent(waMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl border border-[#17803d] text-[#17803d] dark:text-emerald-400 font-semibold text-sm hover:bg-[#17803d]/10"
            >
              Ask on WhatsApp
            </a>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`w-11 h-11 rounded-xl border grid place-items-center cursor-pointer ${
                wished
                  ? 'bg-[#b87333] border-[#b87333] text-white'
                  : 'border-[#dccfbe] dark:border-[#3d2f25]'
              }`}
            >
              <Heart className={`w-5 h-5 ${wished ? 'fill-current' : ''}`} />
            </button>
          </div>

          <p className="text-xs text-[#6a584b] dark:text-[#b8a898] pt-2">
            Complimentary room measurement visit for custom sizing. Delivery and professional assembly across Bangladesh.
          </p>
        </div>
      </div>

      {/* Related Products */}
      <section className="mt-16 pt-10 border-t border-[#dccfbe] dark:border-[#3d2f25]">
        <h2 className="font-display text-2xl mb-6">You may also like</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </main>
  );
}
