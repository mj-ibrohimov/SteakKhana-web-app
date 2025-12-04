import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import './Header.css';

const Header = () => {
  const { t } = useTranslation();
  const { countries, selectedCountry, setSelectedCountry, cartCount } = useApp();
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  const handleCountryChange = (countryCode) => {
    setSelectedCountry(countryCode);
    setShowCountryDropdown(false);
  };

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  const currentCountry = countries[selectedCountry] || countries['UZB'];

  if (!currentCountry) return null;

  return (
    <>
      <header className="header">
        <div className="header-container">
          {/* Logo */}
          <Link to="/" className="logo" onClick={closeMenu}>
            <span className="logo-icon">🥩</span>
            <span className="logo-text">SteakKhana</span>
          </Link>

          {/* Burger Menu Button */}
          <button className="burger-menu-btn" onClick={toggleMenu}>
            <span className="burger-bar"></span>
            <span className="burger-bar"></span>
            <span className="burger-bar"></span>
          </button>

          {/* Navigation */}
          <nav className={`nav ${isMenuOpen ? 'open' : ''}`}>
            <Link to="/" className={`nav-link ${isActive('/')}`} onClick={closeMenu}>
              {t('nav.home')}
            </Link>
            <Link to="/menu" className={`nav-link ${isActive('/menu')}`} onClick={closeMenu}>
              {t('nav.menu')}
            </Link>
            <Link to="/about" className={`nav-link ${isActive('/about')}`} onClick={closeMenu}>
              {t('nav.about')}
            </Link>
            <Link to="/contact" className={`nav-link ${isActive('/contact')}`} onClick={closeMenu}>
              {t('nav.contact')}
            </Link>
            <Link to="/reserve" className={`nav-link ${isActive('/reserve')}`} onClick={closeMenu}>
              {t('nav.reserve')}
            </Link>

            {/* Mobile Country Selector */}
            <div className="mobile-country-selector">
              <p className="mobile-menu-title">Select Region</p>
              <div className="mobile-flags">
                {Object.values(countries).map((country) => (
                  <button
                    key={country.code}
                    className={`mobile-flag-btn ${selectedCountry === country.code ? 'selected' : ''}`}
                    onClick={() => {
                      handleCountryChange(country.code);
                      closeMenu();
                    }}
                  >
                    <span className="flag">{country.flag}</span>
                    <span className="name">{country.code}</span>
                  </button>
                ))}
              </div>
            </div>
          </nav>

          {/* Overlay */}
          {isMenuOpen && <div className="nav-overlay" onClick={closeMenu}></div>}

          {/* Actions */}
          <div className="header-actions">
            {/* Desktop Country Selector */}
            <div className="country-selector desktop-only">
              <button 
                className="country-button"
                onClick={() => setShowCountryDropdown(!showCountryDropdown)}
              >
                <span className="country-flag">{currentCountry.flag}</span>
                <span className="country-code">{currentCountry.code}</span>
                <span className="dropdown-arrow">▼</span>
              </button>

              {showCountryDropdown && (
                <div className="country-dropdown">
                  {Object.values(countries).map((country) => (
                    <button
                      key={country.code}
                      className={`country-option ${selectedCountry === country.code ? 'selected' : ''}`}
                      onClick={() => handleCountryChange(country.code)}
                    >
                      <span className="country-flag">{country.flag}</span>
                      <span className="country-name">{country.name}</span>
                      <span className="country-currency">({country.currency})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cart Icon */}
            <Link to="/cart" className="cart-button">
              <span className="cart-icon">🛒</span>
              {cartCount > 0 && (
                <span className="cart-badge">{cartCount}</span>
              )}
            </Link>

            {/* User Icon */}
            <Link to="/account" className="user-button">
              <span className="user-icon">👤</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
};

export default Header;
