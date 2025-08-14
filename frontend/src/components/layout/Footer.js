import React from "react";
import { Link } from "react-router-dom";
import {
  FiGithub,
  FiTwitter,
  FiLinkedin,
  FiMail,
  FiExternalLink,
  FiShield,
  FiBook,
  FiHelpCircle
} from "react-icons/fi";
import "./Footer.css";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const quickLinks = [
    { name: "Home", href: "/" },
    { name: "Register Warranty", href: "/register" },
    { name: "View Warranty", href: "/warranty/search" },
    { name: "My Warranties", href: "/my-warranties" },
    { name: "Dashboard", href: "/dashboard" },
  ];

  const supportLinks = [
    { name: "Documentation", href: "/docs", icon: <FiBook /> },
    { name: "Help Center", href: "/help", icon: <FiHelpCircle /> },
    { name: "Privacy Policy", href: "/privacy", icon: <FiShield /> },
    { name: "Terms of Service", href: "/terms", icon: <FiShield /> },
  ];

  const socialLinks = [
    {
      name: "GitHub",
      href: "https://github.com/your-org/blockchain-warranty-tracking",
      icon: <FiGithub />,
    },
    {
      name: "Twitter",
      href: "https://twitter.com/warrantychain",
      icon: <FiTwitter />,
    },
    {
      name: "LinkedIn",
      href: "https://linkedin.com/company/warrantychain",
      icon: <FiLinkedin />,
    },
    {
      name: "Email",
      href: "mailto:support@warrantychain.com",
      icon: <FiMail />,
    },
  ];

  const blockchainNetworks = [
    { name: "Polygon", href: "https://polygon.technology/", color: "#8247e5" },
    { name: "Ethereum", href: "https://ethereum.org/", color: "#627eea" },
    { name: "IPFS", href: "https://ipfs.tech/", color: "#65c2cb" },
  ];

  return (
    <footer className="footer">
      <div className="footer-container">
        {/* Main Footer Content */}
        <div className="footer-content">
          {/* Brand Section */}
          <div className="footer-section footer-brand">
            <div className="footer-logo">
              <div className="footer-logo-icon">🛡️</div>
              <div className="footer-logo-text">
                <h3>WarrantyChain</h3>
                <p>Blockchain Warranty Tracking</p>
              </div>
            </div>
            <p className="footer-description">
              Secure, transparent, and decentralized warranty management
              powered by blockchain technology. Track, transfer, and verify
              warranties with complete trust and transparency.
            </p>
            <div className="footer-social">
              {socialLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  className="social-link"
                  target={link.href.startsWith("http") ? "_blank" : "_self"}
                  rel={link.href.startsWith("http") ? "noopener noreferrer" : ""}
                  title={link.name}
                >
                  {link.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-section">
            <h4 className="footer-title">Quick Links</h4>
            <ul className="footer-links">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <Link to={link.href} className="footer-link">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div className="footer-section">
            <h4 className="footer-title">Support</h4>
            <ul className="footer-links">
              {supportLinks.map((link) => (
                <li key={link.name}>
                  <Link to={link.href} className="footer-link">
                    <span className="footer-link-icon">{link.icon}</span>
                    <span>{link.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Blockchain Networks */}
          <div className="footer-section">
            <h4 className="footer-title">Powered By</h4>
            <div className="blockchain-networks">
              {blockchainNetworks.map((network) => (
                <a
                  key={network.name}
                  href={network.href}
                  className="network-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ borderLeftColor: network.color }}
                >
                  <span>{network.name}</span>
                  <FiExternalLink className="external-icon" />
                </a>
              ))}
            </div>

            {/* Stats */}
            <div className="footer-stats">
              <div className="stat-item">
                <div className="stat-number">1000+</div>
                <div className="stat-label">Warranties Tracked</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">500+</div>
                <div className="stat-label">Active Users</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <div className="footer-bottom-content">
            <div className="footer-copyright">
              <p>
                © {currentYear} WarrantyChain. All rights reserved.
                Built with ❤️ for a decentralized future.
              </p>
            </div>

            <div className="footer-legal">
              <Link to="/privacy" className="legal-link">
                Privacy Policy
              </Link>
              <span className="legal-separator">•</span>
              <Link to="/terms" className="legal-link">
                Terms of Service
              </Link>
              <span className="legal-separator">•</span>
              <Link to="/cookies" className="legal-link">
                Cookie Policy
              </Link>
            </div>
          </div>

          {/* Network Status Indicator */}
          <div className="network-status">
            <div className="status-indicator online"></div>
            <span className="status-text">All Systems Operational</span>
          </div>
        </div>
      </div>

      {/* Background Pattern */}
      <div className="footer-pattern"></div>
    </footer>
  );
};

export default Footer;
