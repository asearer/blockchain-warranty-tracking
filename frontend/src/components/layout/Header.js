import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { FiMenu, FiX, FiWallet, FiLogOut, FiUser } from "react-icons/fi";
import { toast } from "react-toastify";
import "./Header.css";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const { address, isConnected } = useAccount();
  const { connect, connectors, isLoading, pendingConnector } = useConnect({
    onSuccess() {
      toast.success("Wallet connected successfully!");
      setIsMenuOpen(false);
    },
    onError(error) {
      toast.error(`Connection failed: ${error.message}`);
    },
  });
  const { disconnect } = useDisconnect();

  const navigation = [
    { name: "Home", href: "/", icon: "🏠" },
    { name: "Register Warranty", href: "/register", icon: "📝" },
    { name: "View Warranty", href: "/warranty/search", icon: "🔍" },
    { name: "Transfer Warranty", href: "/transfer", icon: "↔️" },
    { name: "My Warranties", href: "/my-warranties", icon: "📋" },
    { name: "Dashboard", href: "/dashboard", icon: "📊" },
  ];

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleWalletConnect = (connector) => {
    connect({ connector });
  };

  const handleDisconnect = () => {
    disconnect();
    toast.success("Wallet disconnected");
    setIsMenuOpen(false);
  };

  const formatAddress = (address) => {
    if (!address) return "";
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <header className="header">
      <div className="header-container">
        {/* Logo */}
        <div className="header-logo">
          <Link to="/" className="logo-link">
            <div className="logo-icon">🛡️</div>
            <div className="logo-text">
              <h1>WarrantyChain</h1>
              <p>Blockchain Warranty Tracking</p>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="desktop-nav">
          <ul className="nav-list">
            {navigation.map((item) => (
              <li key={item.name} className="nav-item">
                <Link
                  to={item.href}
                  className={`nav-link ${
                    location.pathname === item.href ? "active" : ""
                  }`}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-text">{item.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Wallet Section */}
        <div className="wallet-section">
          {isConnected ? (
            <div className="wallet-connected">
              <div className="wallet-info">
                <FiUser className="wallet-icon" />
                <span className="wallet-address">
                  {formatAddress(address)}
                </span>
              </div>
              <button
                onClick={handleDisconnect}
                className="disconnect-btn"
                title="Disconnect Wallet"
              >
                <FiLogOut />
              </button>
            </div>
          ) : (
            <div className="wallet-connect">
              {connectors.map((connector) => (
                <button
                  key={connector.id}
                  onClick={() => handleWalletConnect(connector)}
                  disabled={!connector.ready || isLoading}
                  className="connect-btn"
                >
                  <FiWallet className="wallet-icon" />
                  <span>
                    {isLoading && connector.id === pendingConnector?.id
                      ? "Connecting..."
                      : `Connect ${connector.name}`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="mobile-menu-btn"
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          {isMenuOpen ? <FiX /> : <FiMenu />}
        </button>
      </div>

      {/* Mobile Menu */}
      <div className={`mobile-menu ${isMenuOpen ? "open" : ""}`}>
        <nav className="mobile-nav">
          <ul className="mobile-nav-list">
            {navigation.map((item) => (
              <li key={item.name} className="mobile-nav-item">
                <Link
                  to={item.href}
                  className={`mobile-nav-link ${
                    location.pathname === item.href ? "active" : ""
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-text">{item.name}</span>
                </Link>
              </li>
            ))}
          </ul>

          {/* Mobile Wallet Section */}
          <div className="mobile-wallet-section">
            {isConnected ? (
              <div className="mobile-wallet-connected">
                <div className="mobile-wallet-info">
                  <FiUser className="wallet-icon" />
                  <span className="wallet-address">
                    Connected: {formatAddress(address)}
                  </span>
                </div>
                <button
                  onClick={handleDisconnect}
                  className="mobile-disconnect-btn"
                >
                  <FiLogOut className="wallet-icon" />
                  <span>Disconnect</span>
                </button>
              </div>
            ) : (
              <div className="mobile-wallet-connect">
                <h3>Connect Wallet</h3>
                {connectors.map((connector) => (
                  <button
                    key={connector.id}
                    onClick={() => handleWalletConnect(connector)}
                    disabled={!connector.ready || isLoading}
                    className="mobile-connect-btn"
                  >
                    <FiWallet className="wallet-icon" />
                    <span>
                      {isLoading && connector.id === pendingConnector?.id
                        ? "Connecting..."
                        : connector.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* Backdrop */}
      {isMenuOpen && (
        <div className="mobile-menu-backdrop" onClick={toggleMenu}></div>
      )}
    </header>
  );
};

export default Header;
