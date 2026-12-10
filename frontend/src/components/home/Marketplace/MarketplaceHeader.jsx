import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiChevronDown, FiSearch, FiShoppingBag } from 'react-icons/fi';
import shopiiLogo from '../../../assets/images/shopiiLogo.png';
import { logout } from '../../../features/auth/authSlice';
import { fetchCart } from '../../../features/cart/cartSlice';
import { matchesSearch, productCategory } from './useMarketplaceCatalog';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function MarketplaceHeader({ products, categories }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const { user, token, isAuthenticated } = useSelector((state) => state.auth);
  const cartCount = useSelector((state) => (
    (state.cart.items || []).reduce((total, item) => total + Number(item.quantity || 0), 0)
  ));
  const unreadMessages = useSelector((state) => (
    (state.chat.conversations || []).reduce((total, conversation) => total + (conversation.unreadCount || 0), 0)
  ));

  const isHome = location.pathname === '/';
  const query = isHome ? params.get('q') || '' : '';
  const selectedCategories = isHome ? params.getAll('category') : [];
  const singleCategory = selectedCategories.length === 1 ? selectedCategories[0] : '';
  const hasFilters = Boolean(query || selectedCategories.length);
  const sellPath = user?.role === 'seller' ? '/overview' : '/store-registration';
  const accountMenu = useRef(null);
  const searchInput = useRef(null);

  const [search, setSearch] = useState(query);
  const [searchCategory, setSearchCategory] = useState(singleCategory);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    setSearch(query);
    setSearchCategory(singleCategory);
    setShowSuggestions(false);
    if (accountMenu.current) accountMenu.current.open = false;
  }, [location.key, query, singleCategory]);

  useEffect(() => {
    if (isAuthenticated && token) dispatch(fetchCart());
  }, [dispatch, isAuthenticated, token]);

  function openCatalog(nextQuery, category) {
    const next = isHome ? new URLSearchParams(params) : new URLSearchParams();
    next.delete('category');
    if (category) next.set('category', category);
    if (nextQuery) next.set('q', nextQuery);
    else next.delete('q');

    navigate({ pathname: '/', search: next.toString(), hash: '#market-catalog' });
  }

  function browseCategory(category) {
    openCatalog('', category);
  }

  function submitSearch(event) {
    event.preventDefault();
    openCatalog(search.trim(), searchCategory);
  }

  const typedTerm = search.trim().toLocaleLowerCase();
  const suggestions = showSuggestions && typedTerm.length >= 2 && typedTerm !== query.trim().toLocaleLowerCase()
    ? products.filter((product) => (
      (!searchCategory || productCategory(product) === searchCategory) && matchesSearch(product, typedTerm)
    )).slice(0, 5)
    : [];

  return (
    <header className="market-header">
      <div className="market-utility">
        <div className="market-wrap market-utility-row">
          {isAuthenticated ? (
            <span>Hi, {user?.username || user?.fullname || 'there'}</span>
          ) : (
            <span><Link to="/signin">Sign in</Link><span className="market-utility-separator">or</span><Link to="/signup">Register</Link></span>
          )}
          <div className="market-utility-actions">
            <Link to={sellPath}>Sell on Shopii</Link>
            {isAuthenticated && (
              <details ref={accountMenu} className="market-popover market-account">
                <summary>My account <FiChevronDown aria-hidden="true" /></summary>
                <div className="market-popover-content">
                  <Link to="/profile">Profile</Link>
                  <Link to="/order-history">Order history</Link>
                  <Link to="/address">Addresses</Link>
                  <Link to="/chat">Messages{unreadMessages > 0 && <span className="market-cart-count">({unreadMessages})</span>}</Link>
                  <Link to="/my-reviews">My reviews</Link>
                  <Link to="/disputes">Disputes</Link>
                  <Link to="/return-requests">Return requests</Link>
                  <button type="button" onClick={() => { dispatch(logout()); navigate('/signin'); }}>Sign out</button>
                </div>
              </details>
            )}
          </div>
        </div>
      </div>

      <div className="market-wrap market-masthead">
        <Link className="market-brand" to="/" aria-label="Shopii home">
          <img src={shopiiLogo} alt="Shopii" />
        </Link>
        <form
          className="market-search"
          role="search"
          aria-label="Product search"
          onSubmit={submitSearch}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setShowSuggestions(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && suggestions.length) {
              searchInput.current?.focus();
              setShowSuggestions(false);
            }
          }}
        >
          <div className="market-search-fields">
            <FiSearch aria-hidden="true" />
            <input
              ref={searchInput}
              type="search"
              aria-label="Search products"
              placeholder="Search the marketplace"
              autoComplete="off"
              value={search}
              onFocus={() => setShowSuggestions(true)}
              onChange={(event) => {
                setSearch(event.target.value);
                setShowSuggestions(true);
              }}
            />
            {categories.length > 0 && (
              <select aria-label="Search category" value={searchCategory} onChange={(event) => setSearchCategory(event.target.value)}>
                <option value="">All categories</option>
                {categories.map(({ _id, name }) => <option key={_id} value={_id}>{name}</option>)}
              </select>
            )}
          </div>
          <button className="market-button market-search-button" type="submit">Search</button>
          {suggestions.length > 0 && (
            <ul className="market-suggestions" aria-label="Suggested products">
              {suggestions.map((product) => (
                <li key={product._id}>
                  <Link to={'/auth/product/' + product._id} state={{ item: product }}>
                    <span>{product.title || 'Untitled product'}</span>
                    {typeof product.price === 'number' && <span>{currency.format(product.price)}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </form>
        <Link className="market-cart" to="/cart" aria-label={isAuthenticated && cartCount ? 'Cart, ' + cartCount + (cartCount === 1 ? ' item' : ' items') : 'Cart'}>
          <FiShoppingBag aria-hidden="true" /> <span>Cart</span>
          {isAuthenticated && cartCount > 0 && <span className="market-cart-count">{cartCount}</span>}
        </Link>
      </div>

      <div className="market-nav">
        <nav className="market-wrap market-nav-row" aria-label="Product categories">
          <button type="button" aria-pressed={!hasFilters} onClick={() => browseCategory('')}>All products</button>
          {categories.map(({ _id, name }) => (
            <button type="button" key={_id} aria-pressed={selectedCategories.includes(_id)} onClick={() => browseCategory(_id)}>{name}</button>
          ))}
        </nav>
      </div>
    </header>
  );
}
