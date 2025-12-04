import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import './Cart.css';

const Cart = ({ onClose }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { 
    cart, 
    removeFromCart, 
    updateQuantity, 
    calculateItemPrice, 
    calculateTotals, 
    formatPrice,
    country 
  } = useApp();

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      navigate(-1);
    }
  };

  const [deliveryOption, setDeliveryOption] = useState('pickup');
  const totals = calculateTotals(deliveryOption);

  const handleQuantityChange = (itemId, newQuantity) => {
    const quantity = parseInt(newQuantity, 10);
    if (quantity >= 1 && Number.isInteger(quantity)) {
      updateQuantity(itemId, quantity);
    }
  };

  const handleCheckout = () => {
    if (onClose) onClose();
    navigate('/checkout');
  };

  return (
    <div className="cart-overlay" onClick={handleClose}>
      <div className="cart-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cart-header">
          <h2>{t('cart.title')}</h2>
          <button className="close-button" onClick={handleClose}>✕</button>
        </div>

        <div className="cart-content">
          {cart.length === 0 ? (
            <div className="empty-cart">
              <p>{t('cart.empty')}</p>
              <button className="continue-shopping" onClick={handleClose}>
                {t('cart.continue_shopping')}
              </button>
            </div>
          ) : (
            <>
              <div className="cart-items">
                {cart.map((item) => {
                  const itemPrice = calculateItemPrice(item);
                  const itemTotal = itemPrice * item.quantity;

                  return (
                    <div key={item.id} className="cart-item">
                      <img 
                        src={item.image || '/assets/menu_one.png'} 
                        alt={item.name}
                        className="cart-item-image"
                      />
                      
                      <div className="item-info">
                        <h3>{item.name}</h3>
                        <p className="item-description">{item.description}</p>
                        {item.modifiers && item.modifiers.length > 0 && (
                          <ul className="item-modifiers">
                            {item.modifiers.map((mod, idx) => (
                              <li key={idx}>{mod.name}</li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="item-controls">
                        <div className="quantity-control">
                          <button 
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            className="qty-input"
                            value={item.quantity}
                            onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                            min="1"
                          />
                          <button 
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>

                        <div className="item-price">
                          <span className="total-price">{formatPrice(itemTotal)}</span>
                        </div>

                        <button 
                          className="remove-btn"
                          onClick={() => removeFromCart(item.id)}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="delivery-options">
                <label className="delivery-option">
                  <input
                    type="radio"
                    name="delivery"
                    value="pickup"
                    checked={deliveryOption === 'pickup'}
                    onChange={(e) => setDeliveryOption(e.target.value)}
                  />
                  <span>{t('product.pickup')}</span>
                </label>
                <label className="delivery-option">
                  <input
                    type="radio"
                    name="delivery"
                    value="delivery"
                    checked={deliveryOption === 'delivery'}
                    onChange={(e) => setDeliveryOption(e.target.value)}
                  />
                  <span>{t('product.delivery')}</span>
                </label>
              </div>

              <div className="cart-summary">
                <div className="summary-row">
                  <span>{t('cart.subtotal')}:</span>
                  <span>{formatPrice(totals.subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>{t('cart.vat')} ({(country.vatRate * 100).toFixed(0)}%):</span>
                  <span>{formatPrice(totals.vat)}</span>
                </div>
                <div className="summary-row">
                  <span>{t('cart.amount_incl_vat')}:</span>
                  <span>{formatPrice(totals.amountInclVAT)}</span>
                </div>
                {totals.discount > 0 && (
                  <div className="summary-row discount">
                    <span>{t('cart.discount')} ({(totals.discountRate * 100).toFixed(0)}%):</span>
                    <span>-{formatPrice(totals.discount)}</span>
                  </div>
                )}
                {deliveryOption === 'delivery' && (
                  <div className="summary-row">
                    <span>{t('cart.delivery_fee')}:</span>
                    <span>{formatPrice(totals.deliveryFee)}</span>
                  </div>
                )}
                <div className="summary-row total">
                  <span>{t('cart.total')}:</span>
                  <span>{formatPrice(totals.total)}</span>
                </div>
              </div>

              <button className="checkout-button" onClick={handleCheckout}>
                {t('cart.proceed_checkout')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Cart;
