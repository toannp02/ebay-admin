import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import shopiiLogo from '../assets/images/shopiiLogo.png';

export default function AccountLayout() {
  return (
    <div className="account-layout">
      <header className="account-header">
        <div className="market-wrap">
          <Link to="/" aria-label="Shopii home"><img src={shopiiLogo} alt="Shopii" /></Link>
          <Link to="/"><FiArrowLeft aria-hidden="true" /> Back to shopping</Link>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
