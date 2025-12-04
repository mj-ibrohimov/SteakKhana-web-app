import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import { productsAPI, API_BASE_URL } from '../../services/api';
import ProductModal from '../ProductModal/ProductModal';
import './FeaturedDishes.css';

const FeaturedDishes = () => {
  const { t } = useTranslation();
  const { formatPrice, country } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dishes, setDishes] = useState([]);
  
  // State to track which product is currently being viewed in the modal
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const response = await productsAPI.getAll();
        const allProducts = response.data;
        // Filter by 'is_featured' flag, if none, fallback to first 3
        let featured = allProducts.filter(p => p.is_featured).slice(0, 3);
        
        if (featured.length === 0) {
             featured = allProducts.slice(0, 3);
        }

        const mappedFeatured = featured.map(p => {
          // Fix image URL logic to match Menu.js
          let imageUrl = '/assets/featured_dishes.png';
          if (p.image_url) {
            if (p.image_url.startsWith('http') || p.image_url.startsWith('/assets')) {
              imageUrl = p.image_url;
            } else {
              // Ensure we don't double slashes if p.image_url has one and we add one, or vice versa
              // Use the same backend base URL as the API client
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
        setDishes(mappedFeatured);
      } catch (error) {
        console.error("Failed to fetch featured dishes:", error);
      }
    };
    fetchFeatured();
  }, []);

  // Auto-slide carousel
  useEffect(() => {
    const interval = setInterval(() => {
      // Only auto-slide if modal is NOT open
      if (!selectedProduct) {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % dishes.length);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [dishes.length, selectedProduct]);

  const handlePrevious = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + dishes.length) % dishes.length);
  };

  const handleNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % dishes.length);
  };

  // Updated handler: Opens modal instead of direct add
  const handleOpenModal = (dish) => {
    setSelectedProduct(dish);
  };

  const getRegionalPrice = (dish) => {
    return dish.basePrice * country.priceMultiplier;
  };

  return (
    <section className="featured-dishes">
      <div className="featured-container">
        <h2 className="featured-title">
          {t('home.featured_title')}
        </h2>

        <div className="carousel">
          <button className="carousel-btn prev" onClick={handlePrevious}>
            ‹
          </button>

          <div className="carousel-track">
            {dishes.map((dish, index) => {
              const position = index === currentIndex ? 'active' : 
                             index === (currentIndex - 1 + dishes.length) % dishes.length ? 'prev' :
                             index === (currentIndex + 1) % dishes.length ? 'next' : 'hidden';

              return (
                <div 
                  key={dish.id} 
                  className={`carousel-card ${position}`}
                  style={{ order: index }}
                >
                  <div className="card-image-wrapper">
                    <img 
                      src={dish.image} 
                      alt={dish.name} 
                      className="card-image"
                    />
                  </div>
                  <div className="card-content">
                    <h3 className="card-title">{dish.name}</h3>
                    <p className="card-description">{dish.description}</p>
                    <div className="card-footer">
                      <span className="card-price">
                        {formatPrice(getRegionalPrice(dish))}
                      </span>
                      <button 
                        className="add-to-cart-btn"
                        onClick={() => handleOpenModal(dish)}
                      >
                        {t('product.add_to_cart')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button className="carousel-btn next" onClick={handleNext}>
            ›
          </button>
        </div>

        <div className="carousel-indicators">
          {dishes.map((_, index) => (
            <button
              key={index}
              className={`indicator ${index === currentIndex ? 'active' : ''}`}
              onClick={() => setCurrentIndex(index)}
            />
          ))}
        </div>
      </div>

      {/* Render Modal if a product is selected */}
      {selectedProduct && (
        <ProductModal 
          product={selectedProduct} 
          onClose={() => setSelectedProduct(null)} 
        />
      )}
    </section>
  );
};

export default FeaturedDishes;
