import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Footer from '../Footer/Footer';
import FooterBottom from '../Footer/FooterBottom';
import MarketplaceHeader from './MarketplaceHeader';
import useMarketplaceCatalog from './useMarketplaceCatalog';
import '../../../pages/marketplace.css';

export default function StorefrontLayout() {
  const isHome = useLocation().pathname === '/';
  const catalog = useMarketplaceCatalog();

  return (
    <>
      <div className="marketplace">
        <a className="market-skip" href={isHome ? '#market-catalog' : '#storefront-content'}>
          {isHome ? 'Skip to products' : 'Skip to content'}
        </a>
        <MarketplaceHeader products={catalog.products} categories={catalog.categories} />
        <main id="storefront-content" tabIndex={-1} className={isHome ? undefined : 'market-content'}>
          <Outlet context={catalog} />
        </main>
      </div>
      <footer aria-label="Shopii footer">
        <Footer categories={catalog.categories} />
        <FooterBottom />
      </footer>
    </>
  );
}
