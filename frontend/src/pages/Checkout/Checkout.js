import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import { ordersAPI } from '../../services/api';
import './Checkout.css';

const Checkout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { 
    cart, 
    calculateTotals, 
    formatPrice, 
    country,
    clearCart 
  } = useApp();

  const [deliveryOption, setDeliveryOption] = useState('pickup');
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    pickupVenue: '',
    orderDate: '',
    timeSlot: '',
    notes: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);

  const totals = calculateTotals(deliveryOption);
  
  // Apply promo code effect on totals
  let promoDiscountAmount = 0;
  if (appliedPromo) {
    promoDiscountAmount = totals.amountInclVAT * appliedPromo.discount_percent;
    // Don't modify totals.discount (tiered discount) directly, keep them separate
    totals.total = totals.amountInclVAT - totals.discount - promoDiscountAmount + (deliveryOption === 'delivery' ? totals.deliveryFee : 0);
  } else {
     // Re-calculate total if no promo, to be safe
     totals.total = totals.amountInclVAT - totals.discount + (deliveryOption === 'delivery' ? totals.deliveryFee : 0);
  }

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setPromoError('');
    try {
      const response = await ordersAPI.validatePromo(promoCode);
      setAppliedPromo(response.data);
      alert('Promo code applied!');
    } catch (error) {
      setPromoError(error.response?.data?.detail || 'Invalid promo code');
      setAppliedPromo(null);
    }
  };

  // Available time slots
  const timeSlots = [
    '10:00 AM - 11:00 AM',
    '11:00 AM - 12:00 PM',
    '12:00 PM - 1:00 PM',
    '1:00 PM - 2:00 PM',
    '2:00 PM - 3:00 PM',
    '3:00 PM - 4:00 PM',
    '4:00 PM - 5:00 PM',
    '5:00 PM - 6:00 PM',
    '6:00 PM - 7:00 PM',
    '7:00 PM - 8:00 PM',
    '8:00 PM - 9:00 PM'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Full name validation
    if (!formData.fullName.trim()) {
      newErrors.fullName = t('validation.name_required');
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = t('validation.name_length');
    }

    // Phone validation with country code awareness
    const regionPhoneConfigs = {
      UZB: { prefix: '998', digits: 9 }, // +998 XX XXX XX XX
      KAZ: { prefix: '7', digits: 10 },  // +7 XXX XXX XX XX
      USA: { prefix: '1', digits: 10 },  // +1 XXX XXX XXXX
      GEO: { prefix: '995', digits: 9 }, // +995 XXX XX XX XX
      UKR: { prefix: '380', digits: 9 }, // +380 XX XXX XX XX
      CHN: { prefix: '86', digits: 11 }  // +86 1XX XXXX XXXX
    };
    
    const config = regionPhoneConfigs[country.code] || { prefix: '', digits: 0 };
    const phoneClean = formData.phone.replace(/\s/g, '').replace(/-/g, '').replace(/^\+/, '');
    
    // Strict regex: Must start with prefix and have exact number of digits following
    // e.g. for UZB: ^998\d{9}$
    // Allow flexible input if unknown region, but for known ones be strict.
    
    let isValidPhone = false;
    if (config.digits > 0) {
        const regex = new RegExp(`^${config.prefix}\\d{${config.digits}}$`);
        isValidPhone = regex.test(phoneClean);
    } else {
        // Fallback generic
        isValidPhone = /^\d{7,15}$/.test(phoneClean);
    }

    if (!formData.phone.trim()) {
      newErrors.phone = t('validation.phone_required');
    } else if (!isValidPhone) {
      newErrors.phone = `Invalid phone for ${country.name}. Must be +${config.prefix} followed by ${config.digits} digits.`;
    }

    // Email validation (already improved)
    if (!formData.email.trim()) {
      newErrors.email = t('validation.email_required');
    } else if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(formData.email)) {
      newErrors.email = t('validation.email_invalid');
    }

    // Address validation for delivery
    if (deliveryOption === 'delivery') {
      if (!formData.address.trim()) {
        newErrors.address = t('validation.address_required');
      } else if (formData.address.trim().length < 10) {
        newErrors.address = t('validation.address_length');
      }
    } else if (deliveryOption === 'pickup') {
      if (!formData.pickupVenue) {
        newErrors.pickupVenue = t('validation.venue_required') || 'Please select a pickup venue';
      }
    }

    // Order date validation
    if (!formData.orderDate) {
      newErrors.orderDate = t('validation.date_required');
    } else {
      const selectedDate = new Date(formData.orderDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate < today) {
        newErrors.orderDate = t('validation.date_past');
      }
    }

    // Time slot validation
    if (!formData.timeSlot) {
      newErrors.timeSlot = t('validation.time_required');
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Scroll to first error
      const firstErrorField = Object.keys(validationErrors)[0];
      const element = document.querySelector(`[name="${firstErrorField}"]`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.focus();
      }
      return;
    }

    setIsSubmitting(true);

    try {
      const orderData = {
        region_code: country.code,
        items: cart.map(item => ({
          product_id: item.productId,
          quantity: item.quantity,
          modifiers: item.modifiers
        })),
        promo_code: appliedPromo ? appliedPromo.code : null,
        delivery_option: deliveryOption,
        
        // Customer Details
        full_name: formData.fullName,
        phone: formData.phone,
        email: formData.email,
        address: deliveryOption === 'delivery' ? formData.address : formData.pickupVenue,
        
        // Order Details
        order_date: formData.orderDate,
        time_slot: formData.timeSlot,
        notes: formData.notes
      };

      // Call API to create order
      await ordersAPI.create(orderData);

      setOrderSuccess(true);
      clearCart();

      // Redirect to account page after 3 seconds
      setTimeout(() => {
        navigate('/account');
      }, 3000);

    } catch (error) {
      console.error('Order submission error:', error);
      alert(t('validation.order_error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0 && !orderSuccess) {
    return (
      <div className="checkout-page">
        <div className="checkout-container">
          <div className="empty-checkout">
            <h2>{t('checkout.empty_cart')}</h2>
            <p>{t('checkout.add_items')}</p>
            <button className="continue-btn" onClick={() => navigate('/menu')}>
              {t('cart.continue_shopping')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (orderSuccess) {
    return (
      <div className="checkout-page">
        <div className="checkout-container">
          <div className="order-success">
            <div className="success-icon">✓</div>
            <h2>{t('checkout.success_title')}</h2>
            <p>{t('checkout.success_message')}</p>
            <p>{t('checkout.redirecting')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <h1 className="checkout-title">{t('checkout.title')}</h1>

        <div className="checkout-content">
          {/* Order Form */}
          <div className="checkout-form-section">
            <form className="checkout-form" onSubmit={handleSubmit}>
              {/* Delivery Options */}
              <div className="form-section">
                <h2>{t('checkout.delivery_option')}</h2>
                <div className="delivery-options">
                  <label className={`delivery-option ${deliveryOption === 'pickup' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="deliveryOption"
                      value="pickup"
                      checked={deliveryOption === 'pickup'}
                      onChange={(e) => setDeliveryOption(e.target.value)}
                    />
                    <div className="option-content">
                      <span className="option-icon">🏪</span>
                      <span className="option-text">{t('product.pickup')}</span>
                    </div>
                  </label>
                  <label className={`delivery-option ${deliveryOption === 'delivery' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="deliveryOption"
                      value="delivery"
                      checked={deliveryOption === 'delivery'}
                      onChange={(e) => setDeliveryOption(e.target.value)}
                    />
                    <div className="option-content">
                      <span className="option-icon">🚚</span>
                      <span className="option-text">{t('product.delivery')}</span>
                    </div>
                  </label>
                </div>

                {/* Pickup Venue Selection */}
                {deliveryOption === 'pickup' && country.venues && (
                  <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label htmlFor="pickupVenue">{t('checkout.select_venue') || 'Select Pickup Venue'} *</label>
                    <select
                      id="pickupVenue"
                      name="pickupVenue"
                      value={formData.pickupVenue}
                      onChange={handleInputChange}
                      className={errors.pickupVenue ? 'error' : ''}
                    >
                      <option value="">{t('checkout.select_venue_placeholder') || 'Select a venue near you'}</option>
                      {country.venues.map((venue, index) => (
                        <option key={index} value={venue}>{venue}</option>
                      ))}
                    </select>
                    {errors.pickupVenue && <span className="error-message">{errors.pickupVenue}</span>}
                  </div>
                )}
              </div>

              {/* Customer Information */}
              <div className="form-section">
                <h2>{t('checkout.contact_info')}</h2>
                
                <div className="form-group">
                  <label htmlFor="fullName">{t('checkout.full_name')} *</label>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className={errors.fullName ? 'error' : ''}
                  />
                  {errors.fullName && <span className="error-message">{errors.fullName}</span>}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="phone">{t('checkout.phone')} *</label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className={errors.phone ? 'error' : ''}
                      placeholder="+998 XX XXX XX XX"
                    />
                    {errors.phone && <span className="error-message">{errors.phone}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="email">{t('checkout.email')} *</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={errors.email ? 'error' : ''}
                      placeholder="your@email.com"
                    />
                    {errors.email && <span className="error-message">{errors.email}</span>}
                  </div>
                </div>

                {deliveryOption === 'delivery' && (
                  <div className="form-group">
                    <label htmlFor="address">{t('checkout.address')} *</label>
                    <textarea
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      className={errors.address ? 'error' : ''}
                      rows="3"
                      placeholder="Street address, city, zip code"
                    />
                    {errors.address && <span className="error-message">{errors.address}</span>}
                  </div>
                )}
              </div>

              {/* Order Date and Time */}
              <div className="form-section">
                <h2>{t('checkout.order_date_time')}</h2>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="orderDate">{t('checkout.date')} *</label>
                    <input
                      type="date"
                      id="orderDate"
                      name="orderDate"
                      value={formData.orderDate}
                      onChange={handleInputChange}
                      className={errors.orderDate ? 'error' : ''}
                      min={new Date().toISOString().split('T')[0]}
                    />
                    {errors.orderDate && <span className="error-message">{errors.orderDate}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="timeSlot">{t('checkout.time_slot')} *</label>
                    <select
                      id="timeSlot"
                      name="timeSlot"
                      value={formData.timeSlot}
                      onChange={handleInputChange}
                      className={errors.timeSlot ? 'error' : ''}
                    >
                      <option value="">{t('checkout.select_time')}</option>
                      {timeSlots.map(slot => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                    {errors.timeSlot && <span className="error-message">{errors.timeSlot}</span>}
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div className="form-section">
                <div className="form-group">
                  <label htmlFor="notes">{t('checkout.notes')}</label>
                  <textarea
                    id="notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    rows="3"
                    placeholder="Any special requests or instructions?"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="submit-order-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? t('checkout.processing') : `${t('checkout.place_order')} - ${formatPrice(totals.total)}`}
              </button>
            </form>
          </div>

          {/* Order Summary */}
          <div className="order-summary-section">
            <div className="order-summary-card">
              <h2>Order Summary</h2>
              
              <div className="summary-items">
                {cart.map(item => (
                  <div key={item.id} className="summary-item">
                    <div className="item-details">
                      <span className="item-name">{item.name}</span>
                      <span className="item-qty">× {item.quantity}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="summary-totals">
                {/* Promo Code Input */}
                <div className="promo-code-section" style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid #eee' }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input 
                      type="text" 
                      placeholder="Promo Code"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      style={{ flex: 1, padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
                    />
                    <button 
                      type="button"
                      onClick={handleApplyPromo}
                      style={{ background: '#2D402C', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '5px', cursor: 'pointer' }}
                    >
                      Apply
                    </button>
                  </div>
                  {promoError && <span style={{ color: 'red', fontSize: '0.8rem' }}>{promoError}</span>}
                  {appliedPromo && <span style={{ color: 'green', fontSize: '0.8rem' }}>Code {appliedPromo.code} applied!</span>}
                </div>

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
                {/* Automatic Tiered Discount */}
                {totals.discount > 0 && (
                  <div className="summary-row discount">
                    <span>{t('cart.discount')} ({(totals.discountRate * 100).toFixed(0)}%):</span>
                    <span>-{formatPrice(totals.discount)}</span>
                  </div>
                )}
                {/* Separate Promo Code Discount */}
                {appliedPromo && (
                  <div className="summary-row discount promo">
                    <span>Promo Code ({appliedPromo.code}) -{(appliedPromo.discount_percent * 100).toFixed(0)}%:</span>
                    <span>-{formatPrice(totals.amountInclVAT * appliedPromo.discount_percent)}</span>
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
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
