import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import ProductModal from '../ProductModal/ProductModal';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const { t } = useTranslation();
  const { cart, updateQuantity, removeFromCart, formatPrice, country } = useApp();
  const [showModal, setShowModal] = useState(false);

  const getRegionalPrice = () => {
    return product.basePrice * country.priceMultiplier;
  };

  // Check if product is in cart
  const cartItem = cart.find(item => item.productId === product.id);

  const handleIncrement = () => {
    if (cartItem) {
      updateQuantity(cartItem.id, cartItem.quantity + 1);
    }
  };

  const handleDecrement = () => {
    if (cartItem) {
      if (cartItem.quantity === 1) {
        removeFromCart(cartItem.id);
      } else {
        updateQuantity(cartItem.id, cartItem.quantity - 1);
      }
    }
  };

  return (
    <>
      <div className={`product-card ${!product.available ? 'unavailable' : ''}`}>
        <div 
          className="product-image-wrapper" 
          onClick={() => product.available && setShowModal(true)}
          role="button"
          tabIndex={product.available ? 0 : -1}
          onKeyDown={(e) => {
            if (product.available && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setShowModal(true);
            }
          }}
          aria-label={`View details for ${product.name}`}
        >
          <img 
            src={product.image} 
            alt={product.name} 
            className="product-image"
          />
          {!product.available && (
            <div className="unavailable-overlay">
              <span>{t('product.unavailable')}</span>
            </div>
          )}
        </div>
        
        <div className="product-info">
          <h3 className="product-name">{product.name}</h3>
          {!product.available && (
            <span className="status-text unavailable-text">
              {t('Not available') || 'Not Available'}
            </span>
          )}
          <p className="product-description">{product.description}</p>
          
          <div className="product-footer">
            <span className="product-price">
              {formatPrice(getRegionalPrice())}
            </span>
            
            {!cartItem ? (
              <button 
                className="add-btn"
                onClick={() => setShowModal(true)}
                disabled={!product.available}
              >
                {product.available ? t('product.add_to_cart') : t('product.unavailable')}
              </button>
            ) : (
              <div className="quantity-controls">
                <button className="qty-control-btn" onClick={handleDecrement}>
                  −
                </button>
                <span className="qty-display">{cartItem.quantity}</span>
                <button className="qty-control-btn" onClick={handleIncrement}>
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Product Selection Modal */}
      {showModal && (
        <ProductModal 
          product={product} 
          onClose={() => setShowModal(false)} 
        />
      )}
    </>
  );
};

export default ProductCard;
