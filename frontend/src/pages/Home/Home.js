import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { productsAPI, API_BASE_URL } from '../../services/api';
import FeaturedDishes from '../../components/FeaturedDishes/FeaturedDishes';
import AboutSection from '../../components/AboutSection/AboutSection';
import ProductCard from '../../components/ProductCard/ProductCard';
import './Home.css';

const Home = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [menuPreview, setMenuPreview] = useState([]);

  const heroStyle = {
    backgroundImage: `url(${process.env.PUBLIC_URL}/assets/main_page_steak.png)`
  };

  useEffect(() => {
    const fetchMenuPreview = async () => {
      try {
        const response = await productsAPI.getAll();
        const allProducts = response.data;
        // Take first 4 products for preview
        const preview = allProducts.slice(0, 4).map(p => {
           let imageUrl = '/assets/menu_one.png';
           if (p.image_url) {
             if (p.image_url.startsWith('http') || p.image_url.startsWith('/assets')) {
               imageUrl = p.image_url;
             } else {
               imageUrl = `${API_BASE_URL}${p.image_url.startsWith('/') ? '' : '/'}${p.image_url}`;
             }
           }
           
           return {
            ...p,
            id: p.id,
            name: p.name,
            description: p.description,
            basePrice: p.base_price,
            category: p.category,
            available: p.availability,
            image: imageUrl
           };
        });
        setMenuPreview(preview);
      } catch (error) {
        console.error("Failed to fetch menu preview:", error);
      }
    };
    fetchMenuPreview();
  }, []);

  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero" style={heroStyle}>
        <div className="hero-content">
          <h1 className="hero-title">{t('home.hero_title')}</h1>
          <p className="hero-subtitle">
            {t('home.hero_subtitle')}
          </p>
          <button className="hero-button" onClick={() => navigate('/menu')}>
            {t('home.view_menu')}
          </button>
        </div>
      </section>

      {/* Featured Dishes Section */}
      <FeaturedDishes />

      {/* Menu Preview Section */}
      <section className="menu-preview-section">
        <div className="menu-preview-container">
          <h2 className="menu-preview-title">
            {t('home.menu_preview_title')}<span className="title-emoji">🍽️</span>
          </h2>
          
          <div className="menu-preview-grid">
            {menuPreview.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="view-all-menu">
            <button className="view-all-btn" onClick={() => navigate('/menu')}>
              {t('home.view_full_menu')}
            </button>
          </div>
        </div>
      </section>

      {/* About Section */}
      <AboutSection />

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <p className="footer-phone">{t('footer.phone')}</p>
          <p className="footer-copyright">{t('footer.copyright')}</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
