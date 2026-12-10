import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { toast } from 'react-toastify';
import {
  FiArrowRight, FiChevronDown, FiGrid, FiHeart, FiHome, FiMonitor, FiPackage, FiStar,
} from 'react-icons/fi';
import { IoShirtOutline } from 'react-icons/io5';
import { fetchCart } from '../features/cart/cartSlice';
import { BACKEND_API_URI } from '../utils/constants';
import { matchesSearch, productCategory } from '../components/home/Marketplace/useMarketplaceCatalog';

const SORT_OPTIONS = [
  ['default', 'Recommended'],
  ['price-asc', 'Price: Low to high'],
  ['price-desc', 'Price: High to low'],
  ['name-asc', 'Name: A to Z'],
  ['name-desc', 'Name: Z to A'],
];

const CATEGORY_PRESENTATION = {
  electronics: { icon: FiMonitor, tone: 'blue' },
  clothing: { icon: IoShirtOutline, tone: 'rose' },
  'home & kitchen': { icon: FiHome, tone: 'green' },
};

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function ProductImage({ product }) {
  const [failed, setFailed] = useState(false);
  const image = product.imageUrl;

  return image && !failed ? (
    <img src={image} alt={product.title || 'Product'} loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <span className="market-image-unavailable"><FiPackage aria-hidden="true" /> No photo available</span>
  );
}

function ProductCard({ product, saved, adding, onSave, onAdd }) {
  const name = product.title || 'Untitled product';
  const detailPath = '/auth/product/' + product._id;
  const soldOut = product.status === 'out_of_stock' || product.inventory?.quantity === 0;

  return (
    <article className="market-product">
      <div className="market-product-picture">
        <Link to={detailPath} state={{ item: product }} aria-label={name}>
          <ProductImage key={product.imageUrl} product={product} />
        </Link>
        <button
          type="button"
          className="market-save"
          aria-label={'Save ' + name}
          aria-pressed={saved}
          onClick={onSave}
        >
          <FiHeart aria-hidden="true" />
        </button>
      </div>
      <div className="market-product-info">
        <h3><Link to={detailPath} state={{ item: product }}>{name}</Link></h3>
        <p className="market-price">{typeof product.price === 'number' ? currency.format(product.price) : 'Price unavailable'}</p>
        <div className="market-product-meta">
          {product.reviewCount > 0 && (
            <span><FiStar aria-hidden="true" /> {Number(product.rating || 0).toFixed(1)} ({product.reviewCount})</span>
          )}
          {product.freeShipping && <span>Free shipping</span>}
          {product.sellerId?.username && <span>By {product.sellerId.username}</span>}
        </div>
        <button type="button" className="market-add" onClick={onAdd} disabled={adding || soldOut}>
          {soldOut ? 'Out of stock' : adding ? 'Adding…' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}

export default function Home() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, token, isAuthenticated } = useSelector((state) => state.auth);
  const { products, categories, loading, productsError, categoriesError, retry } = useOutletContext();
  const { hash, key: locationKey } = useLocation();

  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const selectedCategories = params.getAll('category');
  const sortOrder = params.get('sort') || 'default';
  const activeSort = SORT_OPTIONS.some(([value]) => value === sortOrder) ? sortOrder : 'default';
  const singleCategory = selectedCategories.length === 1 ? selectedCategories[0] : '';
  const paymentStatus = params.get('paymentStatus');
  const catalogHeading = useRef(null);
  const announcedPayment = useRef(null);

  const [favorites, setFavorites] = useState({});
  const [addingToCart, setAddingToCart] = useState({});

  useEffect(() => {
    if (hash === '#market-catalog') catalogHeading.current?.focus({ preventScroll: true });
  }, [hash, locationKey]);

  useEffect(() => {
    if (!['paid', 'failed'].includes(paymentStatus)) {
      announcedPayment.current = null;
      return;
    }
    if (announcedPayment.current === paymentStatus) return;

    announcedPayment.current = paymentStatus;
    if (paymentStatus === 'paid') toast.success('Payment successful!');
    else toast.error('Payment failed!');

    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete('paymentStatus');
      return next;
    }, { replace: true, preventScrollReset: true });
  }, [paymentStatus, setParams]);

  function updateCatalog({ nextQuery = query, nextCategories = selectedCategories, nextSort = activeSort } = {}) {
    const next = new URLSearchParams(params);
    next.delete('category');
    nextCategories.forEach((category) => next.append('category', category));
    if (nextQuery) next.set('q', nextQuery);
    else next.delete('q');
    if (nextSort === 'default') next.delete('sort');
    else next.set('sort', nextSort);
    setParams(next, { preventScrollReset: true });
  }

  function focusCatalog() {
    catalogHeading.current?.focus({ preventScroll: true });
    catalogHeading.current?.scrollIntoView({ block: 'start' });
  }

  function browseCategory(category) {
    updateCatalog({ nextQuery: '', nextCategories: category ? [category] : [] });
    focusCatalog();
  }

  function toggleFavorite(product) {
    if (!isAuthenticated) {
      toast.info('Sign in to save products to your favorites.');
      return;
    }

    const saved = !favorites[product._id];
    setFavorites((previous) => ({ ...previous, [product._id]: saved }));
    toast.info(saved ? 'Added to favorites' : 'Removed from favorites');
  }

  async function addToCart(product) {
    if (!isAuthenticated) {
      toast.info('Sign in to add products to your cart.');
      navigate('/signin');
      return;
    }

    const sellerId = product.sellerId?._id || product.sellerId;
    if (user?.role === 'seller' && sellerId === (user.id || user._id)) {
      toast.warning('You cannot add your own products to your cart.');
      return;
    }

    setAddingToCart((previous) => ({ ...previous, [product._id]: true }));
    try {
      await axios.post(
        BACKEND_API_URI + '/buyers/cart/add',
        { productId: product._id, quantity: 1 },
        { headers: { Authorization: 'Bearer ' + token } },
      );
      dispatch(fetchCart());
      toast.success('Product added to your cart.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add the product to your cart.');
    } finally {
      setAddingToCart((previous) => ({ ...previous, [product._id]: false }));
    }
  }

  const searchTerm = query.trim().toLocaleLowerCase();
  const visibleProducts = products.filter((product) => (
    (!selectedCategories.length || selectedCategories.includes(productCategory(product))) &&
    (!searchTerm || matchesSearch(product, searchTerm))
  ));

  if (activeSort === 'price-asc') visibleProducts.sort((a, b) => a.price - b.price);
  if (activeSort === 'price-desc') visibleProducts.sort((a, b) => b.price - a.price);
  if (activeSort === 'name-asc') visibleProducts.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  if (activeSort === 'name-desc') visibleProducts.sort((a, b) => (b.title || '').localeCompare(a.title || ''));

  const currentCategoryName = categories.find((category) => category._id === singleCategory)?.name;
  const hasFilters = Boolean(query || selectedCategories.length);

  return (
    <div className="market-wrap">
      <section className="market-hero" aria-labelledby="market-title">
        <div className="market-hero-copy">
          <h1 id="market-title">Find something worth keeping.</h1>
          <p>Shop electronics, clothing and home goods from sellers on Shopii.</p>
          <button type="button" className="market-button" onClick={() => browseCategory('')}>
            Browse products <FiArrowRight aria-hidden="true" />
          </button>
        </div>
        <div className="market-hero-media">
          <img
            className="market-hero-image"
            src={process.env.PUBLIC_URL + '/marketplace-hero.webp'}
            srcSet={process.env.PUBLIC_URL + '/marketplace-hero-small.webp 768w, ' + process.env.PUBLIC_URL + '/marketplace-hero.webp 1440w'}
            sizes="(max-width: 640px) 92vw, (max-width: 1400px) 54vw, 747px"
            alt=""
            fetchpriority="high"
            width="1440"
            height="960"
          />
        </div>
      </section>

      {categories.length > 0 && (
        <section className="market-categories" aria-labelledby="market-category-title">
          <h2 id="market-category-title">Shop by category</h2>
          <ul className="market-category-grid">
            {categories.map(({ _id, name }) => {
              const { icon: Icon, tone } = CATEGORY_PRESENTATION[name.toLowerCase()] || { icon: FiGrid, tone: 'blue' };
              return (
                <li key={_id}>
                  <button type="button" className={'market-category market-category-' + tone} onClick={() => browseCategory(_id)}>
                    <span className="market-category-icon"><Icon aria-hidden="true" /></span>
                    <span>{name}</span>
                    <FiArrowRight className="market-category-arrow" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {categoriesError && (
        <p className="market-category-error" role="status">Categories are temporarily unavailable. <button type="button" onClick={retry}>Retry</button></p>
      )}

      <section className="market-catalog" aria-labelledby="market-catalog">
        <div className="market-catalog-header">
          <div>
            <h2 id="market-catalog" ref={catalogHeading} tabIndex={-1}>
              {query ? 'Results for “' + query + '”' : currentCategoryName || 'Explore products'}
            </h2>
            <p aria-live="polite">{loading ? 'Loading products…' : !productsError && visibleProducts.length + (visibleProducts.length === 1 ? ' item' : ' items')}</p>
          </div>
          <div className="market-catalog-actions">
            {categories.length > 0 && (
              <details className="market-popover">
                <summary>Filter <FiChevronDown aria-hidden="true" /></summary>
                <div className="market-popover-content market-filter">
                  {categories.map(({ _id, name }) => (
                    <label key={_id}>
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(_id)}
                        onChange={({ target }) => updateCatalog({
                          nextCategories: target.checked ? [...selectedCategories, _id] : selectedCategories.filter((category) => category !== _id),
                        })}
                      />
                      {name}
                    </label>
                  ))}
                </div>
              </details>
            )}
            <select aria-label="Sort by" value={activeSort} onChange={(event) => updateCatalog({ nextSort: event.target.value })}>
              {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>
        {hasFilters && (
          <button type="button" className="market-clear" onClick={() => browseCategory('')}>Clear search and filters</button>
        )}
        {loading ? (
          <div className="market-product-grid" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => <div className="market-placeholder" key={index} />)}
          </div>
        ) : productsError ? (
          <div className="market-empty" role="status">
            <p>Products could not be loaded.</p>
            <button type="button" className="market-button" onClick={retry}>Retry</button>
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="market-empty">
            <p>{hasFilters ? 'No products match this search.' : 'No products are listed right now.'}</p>
            {hasFilters && <button type="button" className="market-button" onClick={() => browseCategory('')}>View all products</button>}
          </div>
        ) : (
          <div className="market-product-grid">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                saved={Boolean(favorites[product._id])}
                adding={Boolean(addingToCart[product._id])}
                onSave={() => toggleFavorite(product)}
                onAdd={() => addToCart(product)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
