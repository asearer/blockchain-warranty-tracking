import React from 'react';
import { Link } from 'react-router-dom';

const Header = () => (
  <header className="bg-gray-800 text-white p-4">
    <nav className="container mx-auto flex justify-between">
      <Link to="/" className="text-xl font-bold">WarrantyChain</Link>
      <div>
        <Link to="/register" className="mr-4">Register</Link>
        <Link to="/my-warranties" className="mr-4">My Warranties</Link>
        <Link to="/dashboard">Dashboard</Link>
      </div>
    </nav>
  </header>
);

export default Header;
