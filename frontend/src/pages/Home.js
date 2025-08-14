import React from "react";
import { Link } from "react-router-dom";
import { useAccount } from "wagmi";
import {
  FiShield,
  FiCheck,
  FiArrowRight,
  FiUsers,
  FiTrendingUp,
  FiLock,
  FiGlobe,
  FiZap,
  FiStar
} from "react-icons/fi";
import { Helmet } from "react-helmet-async";
import "./Home.css";

const Home = () => {
  const { isConnected } = useAccount();

  const features = [
    {
      icon: <FiShield className="feature-icon" />,
      title: "Blockchain Security",
      description: "Immutable warranty records stored on the blockchain ensure complete transparency and prevent fraud."
    },
    {
      icon: <FiLock className="feature-icon" />,
      title: "Secure Transfers",
      description: "Transfer warranty ownership securely with cryptographic proof of authenticity."
    },
    {
      icon: <FiGlobe className="feature-icon" />,
      title: "Global Access",
      description: "Access your warranties from anywhere in the world with just your wallet connection."
    },
    {
      icon: <FiZap className="feature-icon" />,
      title: "Instant Verification",
      description: "Verify warranty status instantly without contacting manufacturers or retailers."
    }
  ];

  const benefits = [
    "Tamper-proof warranty records",
    "Easy ownership transfers",
    "No central authority needed",
    "Reduced warranty fraud",
    "24/7 global accessibility",
    "Lower costs for businesses"
  ];

  const stats = [
    { number: "1000+", label: "Warranties Tracked" },
    { number: "500+", label: "Active Users" },
    { number: "99.9%", label: "Uptime" },
    { number: "50+", label: "Partner Brands" }
  ];

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Tech Enthusiast",
      content: "Finally, a warranty system that actually works! No more lost receipts or expired paper warranties.",
      rating: 5
    },
    {
      name: "Mike Chen",
      role: "Small Business Owner",
      content: "WarrantyChain has revolutionized how we handle product warranties. Our customers love the transparency.",
      rating: 5
    },
    {
      name: "Emily Rodriguez",
      role: "Consumer",
      content: "Being able to transfer my warranty when I sold my laptop was amazing. So simple and secure!",
      rating: 5
    }
  ];

  return (
    <>
      <Helmet>
        <title>WarrantyChain - Blockchain Warranty Tracking</title>
        <meta
          name="description"
          content="Secure, transparent, and decentralized warranty management powered by blockchain technology. Track, transfer, and verify warranties with complete trust."
        />
        <meta name="keywords" content="blockchain, warranty, tracking, smart contracts, decentralized, secure" />
      </Helmet>

      <div className="home">
        {/* Hero Section */}
        <section className="hero">
          <div className="hero-container">
            <div className="hero-content">
              <div className="hero-badge">
                <span>🚀 Powered by Blockchain Technology</span>
              </div>

              <h1 className="hero-title">
                Revolutionize Warranty Management with
                <span className="hero-highlight"> Blockchain</span>
              </h1>

              <p className="hero-description">
                Secure, transparent, and decentralized warranty tracking system.
                Register, transfer, and verify product warranties on the blockchain
                with complete trust and transparency.
              </p>

              <div className="hero-cta">
                {isConnected ? (
                  <div className="cta-connected">
                    <Link to="/register" className="btn btn-primary">
                      <FiShield />
                      Register Warranty
                    </Link>
                    <Link to="/my-warranties" className="btn btn-secondary">
                      My Warranties
                      <FiArrowRight />
                    </Link>
                  </div>
                ) : (
                  <div className="cta-disconnected">
                    <div className="wallet-prompt">
                      <p>Connect your wallet to get started</p>
                    </div>
                    <Link to="/register" className="btn btn-primary">
                      Get Started
                      <FiArrowRight />
                    </Link>
                  </div>
                )}
              </div>

              {/* Quick Stats */}
              <div className="hero-stats">
                {stats.map((stat, index) => (
                  <div key={index} className="stat-item">
                    <div className="stat-number">{stat.number}</div>
                    <div className="stat-label">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-card">
                <div className="card-header">
                  <div className="card-icon">🛡️</div>
                  <div className="card-title">Digital Warranty</div>
                </div>
                <div className="card-content">
                  <div className="warranty-info">
                    <div className="info-item">
                      <span className="label">Product:</span>
                      <span className="value">MacBook Pro 16"</span>
                    </div>
                    <div className="info-item">
                      <span className="label">Serial:</span>
                      <span className="value">MBP2023***456</span>
                    </div>
                    <div className="info-item">
                      <span className="label">Status:</span>
                      <span className="value status-active">Active</span>
                    </div>
                    <div className="info-item">
                      <span className="label">Expires:</span>
                      <span className="value">Dec 2024</span>
                    </div>
                  </div>
                  <div className="blockchain-indicator">
                    <div className="blockchain-icon">⛓️</div>
                    <span>Secured on Blockchain</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="features">
          <div className="container">
            <div className="section-header">
              <h2>Why Choose WarrantyChain?</h2>
              <p>Experience the future of warranty management with blockchain technology</p>
            </div>

            <div className="features-grid">
              {features.map((feature, index) => (
                <div key={index} className="feature-card">
                  <div className="feature-icon-container">
                    {feature.icon}
                  </div>
                  <h3 className="feature-title">{feature.title}</h3>
                  <p className="feature-description">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="benefits">
          <div className="container">
            <div className="benefits-content">
              <div className="benefits-text">
                <h2>The Benefits of Blockchain Warranties</h2>
                <p>
                  Traditional warranty systems are fragmented, prone to fraud, and often
                  inconvenient for consumers. WarrantyChain solves these problems with
                  innovative blockchain technology.
                </p>

                <div className="benefits-list">
                  {benefits.map((benefit, index) => (
                    <div key={index} className="benefit-item">
                      <FiCheck className="check-icon" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>

                <div className="benefits-cta">
                  <Link to="/register" className="btn btn-primary">
                    Start Using WarrantyChain
                    <FiArrowRight />
                  </Link>
                </div>
              </div>

              <div className="benefits-visual">
                <div className="comparison-card">
                  <div className="comparison-section traditional">
                    <h4>Traditional Warranties</h4>
                    <ul>
                      <li className="negative">❌ Paper receipts get lost</li>
                      <li className="negative">❌ Hard to transfer ownership</li>
                      <li className="negative">❌ Prone to fraud</li>
                      <li className="negative">❌ Centralized control</li>
                    </ul>
                  </div>
                  <div className="comparison-section blockchain">
                    <h4>WarrantyChain</h4>
                    <ul>
                      <li className="positive">✅ Digital, immutable records</li>
                      <li className="positive">✅ Easy ownership transfers</li>
                      <li className="positive">✅ Fraud-resistant</li>
                      <li className="positive">✅ Decentralized</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="how-it-works">
          <div className="container">
            <div className="section-header">
              <h2>How It Works</h2>
              <p>Get started with WarrantyChain in three simple steps</p>
            </div>

            <div className="steps-container">
              <div className="step">
                <div className="step-number">1</div>
                <div className="step-content">
                  <h3>Connect Wallet</h3>
                  <p>Connect your Web3 wallet (MetaMask, WalletConnect) to get started</p>
                </div>
              </div>

              <div className="step-arrow">
                <FiArrowRight />
              </div>

              <div className="step">
                <div className="step-number">2</div>
                <div className="step-content">
                  <h3>Register Warranty</h3>
                  <p>Upload your receipt and product details to create a blockchain warranty</p>
                </div>
              </div>

              <div className="step-arrow">
                <FiArrowRight />
              </div>

              <div className="step">
                <div className="step-number">3</div>
                <div className="step-content">
                  <h3>Manage & Transfer</h3>
                  <p>View, verify, and transfer your warranties with complete security</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="testimonials">
          <div className="container">
            <div className="section-header">
              <h2>What Our Users Say</h2>
              <p>Join thousands of satisfied users who trust WarrantyChain</p>
            </div>

            <div className="testimonials-grid">
              {testimonials.map((testimonial, index) => (
                <div key={index} className="testimonial-card">
                  <div className="testimonial-content">
                    <div className="stars">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <FiStar key={i} className="star filled" />
                      ))}
                    </div>
                    <p>"{testimonial.content}"</p>
                  </div>
                  <div className="testimonial-author">
                    <div className="author-avatar">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div className="author-info">
                      <div className="author-name">{testimonial.name}</div>
                      <div className="author-role">{testimonial.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="cta-section">
          <div className="container">
            <div className="cta-content">
              <h2>Ready to Secure Your Warranties?</h2>
              <p>
                Join the blockchain revolution and never worry about lost warranties again.
                Start protecting your valuable purchases today.
              </p>

              <div className="cta-buttons">
                <Link to="/register" className="btn btn-primary btn-large">
                  Register Your First Warranty
                  <FiShield />
                </Link>
                <Link to="/dashboard" className="btn btn-secondary btn-large">
                  <FiTrendingUp />
                  View Dashboard
                </Link>
              </div>

              <div className="cta-note">
                <p>
                  <FiUsers className="note-icon" />
                  Join 500+ users already protecting their warranties on the blockchain
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Home;
