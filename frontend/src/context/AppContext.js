import React, { createContext, useContext, useState, useEffect } from 'react';
import { REGION_PRICING, DEFAULT_REGION } from '../config/regionPricing';
import i18n from '../i18n';
import { authAPI } from '../services/api';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

const DELIVERY_FEE = 20000; // Base delivery fee in UZS reference value

const LANGUAGE_MAP = {
  UZB: 'uz',
  KAZ: 'kk',
  GEO: 'ka',
  UKR: 'uk',
  CHN: 'zh',
  USA: 'en'
};

export const AppProvider = ({ children }) => {
  // Load country from localStorage or default to UZB
  const [selectedCountry, setSelectedCountry] = useState(() => {
    const saved = localStorage.getItem('selectedCountry');
    return saved && REGION_PRICING[saved] ? saved : DEFAULT_REGION;
  });

  // Local state for current region configuration (fetched from backend)
  const [regionConfig, setRegionConfig] = useState(null);

  // Fetch dynamic pricing rules (VAT, Discounts) from backend
  useEffect(() => {
    const fetchRegionRules = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/config/region-rules');
        if (response.ok) {
          const data = await response.json();
          setRegionConfig(data);
        }
      } catch (error) {
        console.error('Failed to fetch region rules:', error);
      }
    };
    fetchRegionRules();
  }, []);

  const [cart, setCart] = useState(() => {
    const savedCart = localStorage.getItem('cart');
    return savedCart ? JSON.parse(savedCart) : [];
  });

  // Persist cart to localStorage
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const [user, setUser] = useState(null);

  // Initialize user from token on mount
  useEffect(() => {
    const initializeUser = async () => {
      const token = localStorage.getItem('authToken');
      if (token) {
        try {
          const response = await authAPI.getProfile();
          setUser(response.data);
        } catch (error) {
          console.error("Failed to restore session:", error);
          // If token is invalid, clear it
          localStorage.removeItem('authToken');
          setUser(null);
        }
      }
    };
    
    initializeUser();
  }, []);

  // Persist country selection and update language
  useEffect(() => {
    localStorage.setItem('selectedCountry', selectedCountry);
    
    // Switch language based on region
    const targetLang = LANGUAGE_MAP[selectedCountry] || 'en';
    i18n.changeLanguage(targetLang);
  }, [selectedCountry]);

  const country = {
    ...REGION_PRICING[selectedCountry],
    // Override with dynamic data if available
    ...(regionConfig && regionConfig[selectedCountry] ? {
      vatRate: regionConfig[selectedCountry].vat_rate,
      currency: regionConfig[selectedCountry].currency,
      priceMultiplier: regionConfig[selectedCountry].price_multiplier,
      discounts: regionConfig[selectedCountry].discounts
    } : {})
  };

  // Add item to cart
  const addToCart = (product) => {
    // Generate a unique ID based on product ID and selected options
    const optionsId = JSON.stringify({
      portion: product.selectedPortion,
      toppings: product.selectedToppings?.sort(),
      service: product.serviceType
    });
    
    const cartItem = {
      id: `${product.id}-${optionsId}`,
      productId: product.id,
      name: product.name,
      description: product.description,
      basePrice: product.basePrice,
      image: product.image,
      selectedPortion: product.selectedPortion || 'regular',
      selectedToppings: product.selectedToppings || [],
      serviceType: product.serviceType || 'delivery',
      quantity: product.quantity || 1,
      // Store modifier prices if needed (mocked for now as 0 or based on config)
      modifiersPrice: 0 
    };

    setCart(prevCart => {
      const existingIndex = prevCart.findIndex(item => item.id === cartItem.id);
      if (existingIndex >= 0) {
        const newCart = [...prevCart];
        newCart[existingIndex].quantity += cartItem.quantity;
        return newCart;
      }
      return [...prevCart, cartItem];
    });
  };

  // Remove item from cart
  const removeFromCart = (itemId) => {
    setCart(prevCart => prevCart.filter(item => item.id !== itemId));
  };

  // Update item quantity
  const updateQuantity = (itemId, quantity) => {
    if (quantity < 1) return;
    if (!Number.isInteger(quantity)) return;

    setCart(prevCart => {
      const newCart = [...prevCart];
      const index = newCart.findIndex(item => item.id === itemId);
      if (index >= 0) {
        newCart[index].quantity = quantity;
      }
      return newCart;
    });
  };

  // Clear cart
  const clearCart = () => {
    setCart([]);
  };

  // Calculate item price (base price * multiplier)
  // Note: Toppings/Portions logic would go here if they had specific costs defined in the modal
  const calculateItemPrice = (item) => {
    return item.basePrice * country.priceMultiplier;
  };

  // Calculate cart totals
  const calculateTotals = (deliveryOption = 'pickup') => {
    // Calculate subtotal with regional prices
    const subtotal = cart.reduce((sum, item) => {
      const itemPrice = calculateItemPrice(item);
      return sum + (itemPrice * item.quantity);
    }, 0);

    // Calculate VAT
    const vat = subtotal * country.vatRate;

    // Amount including VAT (Order Cost)
    const amountInclVAT = subtotal + vat;

    // Calculate discount based on Order Cost (Amount incl VAT)
    // Find the highest applicable threshold
    // Sort thresholds descending to find the first matching one
    // Prioritize backend discounts if available
    const discounts = (regionConfig && regionConfig[selectedCountry]?.discounts && regionConfig[selectedCountry].discounts.length > 0)
        ? regionConfig[selectedCountry].discounts
        : (country.discounts || []);

    const discountRule = [...discounts]
      .sort((a, b) => b.threshold - a.threshold)
      .find(rule => amountInclVAT >= rule.threshold);
    
    const discountRate = discountRule ? discountRule.rate : 0;
    // If promo code is applied, its logic is handled in Checkout.js separately for display, 
    // but we could pass a promo rate here. However, the prompt says:
    // "discount amount should seperately be shown... instead of adding up".
    // So calculateTotals handles the *automatic* tiered discount here.
    
    const discount = amountInclVAT * discountRate;

    // Add delivery fee if delivery is selected (scaled by multiplier)
    // Note: This logic assumes DELIVERY_FEE is a base UZS value that needs scaling, 
    // but practically each region might have its own flat fee. 
    // For now, we scale the base fee.
    // deliveryOption passed here overrides item-level service type for the checkout summary
    const deliveryFee = deliveryOption === 'delivery' ? (DELIVERY_FEE / 12000) * country.priceMultiplier : 0;

    // Calculate final total
    const total = amountInclVAT - discount + deliveryFee;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      vat: Math.round(vat * 100) / 100,
      amountInclVAT: Math.round(amountInclVAT * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      discountRate,
      deliveryFee: Math.round(deliveryFee * 100) / 100,
      total: Math.round(total * 100) / 100
    };
  };

  // Format price with currency
  const formatPrice = (price) => {
    const formattedNumber = new Intl.NumberFormat(country.locale || 'en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(price);

    return `${formattedNumber} ${country.currency}`;
  };

  const value = {
    // Country selection
    countries: REGION_PRICING,
    selectedCountry,
    setSelectedCountry,
    country,

    // Cart management
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,

    // Pricing
    calculateItemPrice,
    calculateTotals,
    formatPrice,

    // User
    user,
    setUser,

    // Cart counter
    cartCount: cart.reduce((sum, item) => sum + item.quantity, 0)
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
