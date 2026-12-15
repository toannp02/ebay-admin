import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import ebayLogo from '../assets/images/ebayLogo.png';

export default function AccountLayout() {
  return (
    <div className="account-layout">
      <header className="account-header">
        <div className="market-wrap">
          <Link to="/" aria-label="eBay home"><img src={ebayLogo} alt="eBay" /></Link>
          <Link to="/"><FiArrowLeft aria-hidden="true" /> Back to shopping</Link>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
