import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import './ProductModal.css';
import { discountAPI } from '../../services/api';

const ProductModal = ({ product, onClose }) => {
  const { t } = useTranslation();
  const { addToCart, selectedCountry, country, formatPrice } = useApp();
  const navigate = useNavigate();
  
  const [quantity, setQuantity] = useState(1);
  const [portion, setPortion] = useState('regular');
  const [toppings, setToppings] = useState([]);
  const [serviceType, setServiceType] = useState('delivery');
  const [discount, setDiscount] = useState(null);

  useEffect(() => {
    const fetchProductDiscount = async () => {
      try {
        const response = await discountAPI.getProductDiscount(product.id, selectedCountry);
        setDiscount(response.data || null);
      } catch (error) {
        console.error("Failed to fetch discount", error);
        setDiscount(null);
      }
    };

    if (product.id && selectedCountry) {
        fetchProductDiscount();
    }
  }, [product.id, selectedCountry]);

  const getRegionalPrice = () => {
    return product.basePrice * country.priceMultiplier;
  };

  const getProductDiscountedPrice = () => {
    let discountAmount = 0;
    const regionalPrice = getRegionalPrice();

    if (discount && discount.rate) {
      discountAmount = regionalPrice * discount.rate;
    }

    return regionalPrice - discountAmount;
  }
  
  const toppingOptions = [
    { id: 'garlic', label: 'garlic_herb' },
    { id: 'blue', label: 'blue_cheese' },
    { id: 'gorgonzola', label: 'gorgonzola' }
  ];

  const toggleTopping = (id) => {
    if (toppings.includes(id)) {
      setToppings(toppings.filter(t => t !== id));
    } else {
      setToppings([...toppings, id]);
    }
  };

  const handleAddToCart = (redirect) => {
    // Calculate base price in USD (applying discount if any)
    // Do NOT mutate product.basePrice directly as it affects other components/state
    // Also, ensure we are NOT double-applying the multiplier.
    // The cart expects basePrice in USD.
    
    let finalBasePrice = product.basePrice;
    
    // If there is a discount, we might want to store the discounted base price?
    // actually the backend recalculates everything based on product ID.
    // But for frontend display in Cart, let's keep the base price (USD).
    
    if (discount && discount.rate) {
        finalBasePrice = product.basePrice * (1 - discount.rate);
    }
    
    // So `finalBasePrice` is roughly 15 USD.
    
    const finalProduct = {
      ...product,
      basePrice: finalBasePrice, // Still in USD
      selectedPortion: portion,
      selectedToppings: toppings,
      serviceType: serviceType,
      quantity: quantity
    };
    
    addToCart(finalProduct);
    
    if (redirect) {
      navigate('/cart');
      onClose();
    } else {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="product-modal" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>&times;</button>
        
        <div className="modal-layout">
          <div className="modal-image-wrapper">
             <img src={product.image} alt={product.name} className="modal-image" />
          </div>

          <div className="modal-details">
            <div className="header-row">
              <div>
                <h2 className="modal-title">{product.name}</h2>
                <div className="price-block">
                    {(!discount || !discount.rate) && (
                        <span className="price-amount">{formatPrice(getRegionalPrice())}</span>
                    )}
                    {discount && discount.rate > 0 && (
                      <>
                          <span className="price-amount" style={{ textDecoration: "line-through", marginRight: "10px", fontSize: "0.8em", color: "#999" }}>
                            {formatPrice(getRegionalPrice())}
                          </span>
                          <span className="price-discount">
                            {formatPrice(getProductDiscountedPrice())}
                          </span>
                      </>
                    )}
                </div>
                <div className="badge">{t('product.available')}</div>
              </div>
              
              <div className="qty-control">
                 <button className="qty-btn" onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
                 <span className="qty-val">{quantity}</span>
                 <button className="qty-btn" onClick={() => setQuantity(quantity + 1)}>+</button>
              </div>
            </div>
            
            <div className="description">
              {product.description}
            </div>
            
            <div className="options-grid">
              <div className="option-row">
                <span className="option-label">{t('product.portion')}:</span>
                <div className="option-group">
                  {['regular', 'big'].map(opt => (
                    <div key={opt} className="radio-option" onClick={() => setPortion(opt)}>
                      <span className={`radio-circle ${portion === opt ? 'active' : ''}`}></span>
                      <span className="option-text">{t(`product.${opt}`)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="option-row">
                <span className="option-label">{t('product.toppings')}:</span>
                <div className="option-group">
                  {toppingOptions.map(top => (
                    <div key={top.id} className="radio-option" onClick={() => toggleTopping(top.id)}>
                      <span className={`radio-circle ${toppings.includes(top.id) ? 'active' : ''}`}></span>
                      <span className="option-text">{t(`product.${top.label}`)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="option-row">
                <span className="option-label">{t('product.service_type')}:</span>
                <div className="option-group">
                  {['delivery', 'pickup'].map(opt => (
                    <div key={opt} className="radio-option" onClick={() => setServiceType(opt === 'pickup' ? 'pickup' : 'delivery')}>
                      <span className={`radio-circle ${serviceType === (opt === 'pickup' ? 'pickup' : 'delivery') ? 'active' : ''}`}></span>
                      <span className="option-text">{t(`product.${opt}`)}</span>
                    </div>
                  ))}
                </div>
              </div>

               <div className="option-row">
                <span className="option-label">{t('product.time')}:</span>
                <div className="time-widget">
                  <span>01</span>
                  <span style={{ transform: 'rotate(90deg)', display: 'block', width: '1px', height: '15px', background: '#000'}}></span>
                  <span>28</span>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-action btn-secondary" onClick={() => handleAddToCart(false)}>
                 <span>&lt;</span><span>{t('product.done')}</span><span>&gt;</span>
              </button>
              <button className="btn-action btn-primary" onClick={() => handleAddToCart(true)}>
                {t('product.go_to_cart')}
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductModal;
