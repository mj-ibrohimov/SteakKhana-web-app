import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { adminAPI } from '../../services/api';
import { REGION_PRICING, DEFAULT_REGION } from '../../config/regionPricing';
import Analytics from '../Analytics/Analytics';
import './Admin.css';

const Admin = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [promoCodes, setPromoCodes] = useState([]);
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);

  // Load country from localStorage or default to UZB
  const [selectedCountry, setSelectedCountry] = useState(() => {
    const saved = localStorage.getItem('selectedCountry');
    return saved && REGION_PRICING[saved] ? saved : DEFAULT_REGION;
  });

  // Product form state
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    basePrice: '',
    category: '',
    image: '',
    imageFile: null,
    available: true,
    isFeatured: false
  });

  // Discount form state
  const [discountForm, setDiscountForm] = useState({
    minAmount: '',
    rate: '',
    productId: '',
    category: ''
  });

  // Promo code form state
  const [promoForm, setPromoForm] = useState({
    code: '',
    discount: '',
    validUntil: ''
  });

  // Region form state
  const [regionForm, setRegionForm] = useState({
    code: '',
    vatRate: ''
  });

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'products') {
        const response = await adminAPI.getProducts();
        // Map backend snake_case to frontend camelCase
        const mappedProducts = response.data.map(p => ({
          id: p.id,
          name: p.name,
          description: p.description,
          basePrice: p.base_price,
          category: p.category,
          image: p.image_url,
          available: p.availability,
          isFeatured: p.is_featured
        }));
        setProducts(mappedProducts);
      } else if (activeTab === 'discounts') {
        const response = await adminAPI.getDiscounts();
        setDiscounts(response.data);
      } else if (activeTab === 'promo-codes') {
        const response = await adminAPI.getPromoCodes();
        setPromoCodes(response.data);
      } else if (activeTab === 'regions') {
        const response = await adminAPI.getRegions();
        const mappedRegions = response.data.map(r => ({
          ...r,
          vatRate: r.vat_rate
        }));
        setRegions(mappedRegions);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      description: product.description,
      basePrice: product.basePrice,
      category: product.category,
      image: product.image,
      imageFile: null,
      available: product.available,
      isFeatured: product.isFeatured
    });
  };

  const handleCancelEdit = () => {
    setEditingProductId(null);
    setProductForm({
      name: '',
      description: '',
      basePrice: '',
      category: '',
      image: '',
      imageFile: null,
      available: true,
      isFeatured: false
    });
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingProductId) {
        await adminAPI.updateProduct(editingProductId, {
          name: productForm.name,
          description: productForm.description,
          base_price: parseFloat(productForm.basePrice),
          category: productForm.category,
          availability: productForm.available,
          is_featured: productForm.isFeatured
        });
        alert('Product updated successfully!');
        handleCancelEdit();
      } else {
        const formData = new FormData();
        formData.append('name', productForm.name);
        formData.append('description', productForm.description);
        formData.append('base_price', productForm.basePrice);
        formData.append('category', productForm.category);
        formData.append('available', productForm.available);
        formData.append('is_featured', productForm.isFeatured);
        
        if (productForm.imageFile) {
          formData.append('image', productForm.imageFile);
        }

        await adminAPI.createProduct(formData);
        alert('Product created successfully!');
        setProductForm({
          name: '',
          description: '',
          basePrice: '',
          category: '',
          image: '',
          imageFile: null,
          available: true,
          isFeatured: false
        });
      }
      fetchData();
    } catch (error) {
      console.error('Error saving product:', error);
      alert(error.response?.data?.detail || 'Failed to save product');
    }
  };

  const handleDiscountSubmit = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createDiscount({
        threshold: discountForm.minAmount ? parseFloat(discountForm.minAmount) : null,
        rate: parseFloat(discountForm.rate) / 100,
        product_id: discountForm.productId ? parseInt(discountForm.productId) : null,
        category: discountForm.category || null,
        region_code: selectedCountry // Default to UZB for now, or add region selector
      });
      alert('Discount created successfully!');
      setDiscountForm({ minAmount: '', rate: '', productId: '', category: '' });
      fetchData();
    } catch (error) {
      console.error('Error creating discount:', error);
      alert('Failed to create discount');
    }
  };

  const handlePromoSubmit = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createPromoCode({
        code: promoForm.code,
        discount_percent: parseFloat(promoForm.discount) / 100,
        expiration_date: promoForm.validUntil
      });
      alert('Promo code created successfully!');
      setPromoForm({ code: '', discount: '', validUntil: '' });
      fetchData();
    } catch (error) {
      console.error('Error creating promo code:', error);
      alert('Failed to create promo code: ' + (error.response?.data?.detail || 'Unknown error'));
    }
  };

  const handleRegionUpdate = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.updateRegion(regionForm.code, {
        vat_rate: parseFloat(regionForm.vatRate) / 100
      });
      alert('Region updated successfully!');
      setRegionForm({ code: '', vatRate: '' });
      fetchData();
    } catch (error) {
      console.error('Error updating region:', error);
      alert('Failed to update region');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await adminAPI.deleteProduct(id);
        alert('Product deleted successfully!');
        fetchData();
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Failed to delete product');
      }
    }
  };

  const handleDeleteDiscount = async (id) => {
    if (window.confirm('Are you sure you want to delete this discount?')) {
      try {
        await adminAPI.deleteDiscount(id);
        alert('Discount deleted successfully!');
        fetchData();
      } catch (error) {
        console.error('Error deleting Discount:', error);
        alert('Failed to Discount product');
      }
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-container">
        <div className="admin-header">
          <h1>{t('admin.panel_title')}</h1>
        </div>

        <div className="admin-content">
          {/* Tabs */}
          <div className="admin-tabs">
            <button
              className={`tab ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => setActiveTab('products')}
            >
              {t('admin.products')}
            </button>
            <button
              className={`tab ${activeTab === 'discounts' ? 'active' : ''}`}
              onClick={() => setActiveTab('discounts')}
            >
              {t('admin.discounts')}
            </button>
            <button
              className={`tab ${activeTab === 'promo-codes' ? 'active' : ''}`}
              onClick={() => setActiveTab('promo-codes')}
            >
              {t('admin.promo_codes')}
            </button>
            <button
              className={`tab ${activeTab === 'regions' ? 'active' : ''}`}
              onClick={() => setActiveTab('regions')}
            >
              {t('admin.regions')}
            </button>
            <button
              className={`tab ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
            >
              Analytics
            </button>
          </div>

          {/* Tab Content */}
          <div className="tab-content">
            {loading ? (
              <div className="loading">{t('admin.loading')}</div>
            ) : (
              <>
                {/* Products Tab */}
                {activeTab === 'products' && (
                  <div className="products-section">
                    <div className="section-header">
                      <h2>{t('admin.product_catalog')}</h2>
                    </div>

                    <div className="admin-grid">
                      <div className="form-panel">
                        <h3>{editingProductId ? 'Edit Product' : t('admin.add_product')}</h3>
                        <form className="admin-form" onSubmit={handleProductSubmit}>
                          <div className="form-group">
                            <label>{t('admin.product_name')}</label>
                            <input
                              type="text"
                              value={productForm.name}
                              onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                              required
                            />
                          </div>
                          <div className="form-group">
                            <label>{t('admin.description')}</label>
                            <textarea
                              value={productForm.description}
                              onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                              required
                              rows="3"
                            />
                          </div>
                          <div className="form-group">
                            <label>{t('admin.base_price')} (USD)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={productForm.basePrice}
                              onChange={(e) => setProductForm({...productForm, basePrice: e.target.value})}
                              required
                            />
                          </div>
                          <div className="form-group">
                            <label>{t('admin.category')}</label>
                            <select
                              value={productForm.category}
                              onChange={(e) => setProductForm({...productForm, category: e.target.value})}
                              required
                            >
                              <option value="">{t('admin.select_category')}</option>
                              <option value="Main Course">Main Course</option>
                              <option value="Appetizers">Appetizers</option>
                              <option value="Desserts">Desserts</option>
                              <option value="Beverages">Beverages</option>
                            </select>
                          </div>
                          <div className="form-group">
                            <label>{t('admin.image_url')}</label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => setProductForm({...productForm, imageFile: e.target.files[0]})}
                              required={!editingProductId}
                            />
                            {editingProductId && <small>Leave empty to keep current image</small>}
                          </div>
                          <div className="form-group checkbox">
                            <label>
                              <input
                                type="checkbox"
                                checked={productForm.available}
                                onChange={(e) => setProductForm({...productForm, available: e.target.checked})}
                              />
                              <span>{t('product.available')}</span>
                            </label>
                          </div>
                          <div className="form-group checkbox">
                            <label>
                              <input
                                type="checkbox"
                                checked={productForm.isFeatured}
                                onChange={(e) => setProductForm({...productForm, isFeatured: e.target.checked})}
                              />
                              <span>Featured (Max 3)</span>
                            </label>
                          </div>
                          <div className="form-actions" style={{ display: 'flex', gap: '10px' }}>
                            <button type="submit" className="submit-btn">
                              {editingProductId ? 'Update Product' : t('admin.add_product')}
                            </button>
                            {editingProductId && (
                              <button 
                                type="button" 
                                className="cancel-btn" 
                                onClick={handleCancelEdit}
                                style={{ background: '#ccc', border: 'none', padding: '0.8rem', borderRadius: '5px', cursor: 'pointer' }}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </form>
                      </div>

                      <div className="list-panel">
                        <h3>{t('admin.existing_products')}</h3>
                        <div className="items-list">
                          {products.map(product => (
                            <div key={product.id} className="item-card">
                              <div className="item-info">
                                <h4>{product.name}</h4>
                                <p>{product.description}</p>
                                <span className="item-price">${product.basePrice}</span>
                                <span className={`item-status ${product.available ? 'available' : 'unavailable'}`}>
                                  {product.available ? t('product.available') : t('product.unavailable')}
                                </span>
                                {product.isFeatured && <span className="item-status available" style={{marginLeft: '5px', background: 'gold', color: 'black'}}>⭐ Featured</span>}
                              </div>
                              <div className="item-actions" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <button 
                                  className="edit-btn"
                                  onClick={() => handleEditClick(product)}
                                  style={{ background: '#2D402C', color: '#fff', border: 'none', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }}
                                >
                                  Edit
                                </button>
                                <button 
                                  className="delete-btn"
                                  onClick={() => handleDeleteProduct(product.id)}
                                >
                                  {t('admin.delete')}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Discounts Tab */}
                {activeTab === 'discounts' && (
                  <div className="discounts-section">
                    <div className="section-header">
                      <h2>{t('admin.discount_management')}</h2>
                    </div>

                    <div className="admin-grid">
                      <div className="form-panel">
                        <h3>{t('admin.add_discount')}</h3>
                        <form className="admin-form" onSubmit={handleDiscountSubmit}>
                          <div className="form-group">
                            <label>Discount Type</label>
                            <select
                              value={discountForm.productId ? 'product' : discountForm.category ? 'category' : 'order'}
                              onChange={(e) => {
                                const type = e.target.value;
                                setDiscountForm(prev => ({
                                  ...prev,
                                  productId: '',
                                  category: '',
                                  minAmount: type === 'order' ? prev.minAmount : ''
                                }));
                              }}
                            >
                              <option value="order">Order Total</option>
                              <option value="product">Specific Product</option>
                              <option value="category">Product Category</option>
                            </select>
                          </div>

                          {discountForm.productId === '' && discountForm.category === '' && (
                            <div className="form-group">
                              <label>{t('admin.min_amount')}</label>
                              <input
                                type="number"
                                step="0.01"
                                value={discountForm.minAmount}
                                onChange={(e) => setDiscountForm({...discountForm, minAmount: e.target.value})}
                                required
                              />
                            </div>
                          )}

                          {discountForm.productId !== undefined && (
                             // Logic to check which mode we are in is a bit tricky with just state.
                             // Let's rely on the Select above to clear fields.
                             null
                          )}

                          {/* Show Product Select if Product Mode (inferred from previous selection logic or add a mode state) */}
                          {/* Actually simpler to just show optional fields */}
                          
                          <div className="form-group">
                            <label>Specific Product (Optional)</label>
                            <select
                              value={discountForm.productId}
                              onChange={(e) => setDiscountForm({...discountForm, productId: e.target.value, category: '', minAmount: ''})}
                            >
                              <option value="">Select Product</option>
                              {products.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                          </div>

                          <div className="form-group">
                            <label>Category (Optional)</label>
                            <select
                              value={discountForm.category}
                              onChange={(e) => setDiscountForm({...discountForm, category: e.target.value, productId: '', minAmount: ''})}
                            >
                              <option value="">Select Category</option>
                              <option value="Main Course">Main Course</option>
                              <option value="Appetizers">Appetizers</option>
                              <option value="Desserts">Desserts</option>
                              <option value="Beverages">Beverages</option>
                            </select>
                          </div>

                          <div className="form-group">
                            <label>{t('admin.rate')} (%)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={discountForm.rate}
                              onChange={(e) => setDiscountForm({...discountForm, rate: e.target.value})}
                              required
                            />
                          </div>
                          <button type="submit" className="submit-btn">{t('admin.add_discount')}</button>
                        </form>
                      </div>

                      <div className="list-panel">
                        <h3>{t('admin.current_discounts')}</h3>
                        <div className="items-list">
                          {discounts.map(discount => (
                            <div key={discount.id} className="item-card">
                              <div className="item-info">
                                <h4>{(discount.rate * 100).toFixed(0)}% Discount</h4>
                                {discount.threshold && <p>Orders above {discount.threshold}</p>}
                                {discount.product_id && <p>Product ID: {discount.product_id}</p>}
                                {discount.category && <p>Category: {discount.category}</p>}
                              </div>

                              <div className="item-actions" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <button 
                                  className="delete-btn"
                                  onClick={() => handleDeleteDiscount(discount.id)}
                                >
                                  {t('admin.delete')}
                                </button>
                              </div>
                            </div>
                            
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Promo Codes Tab */}
                {activeTab === 'promo-codes' && (
                  <div className="promo-section">
                    <div className="section-header">
                      <h2>{t('admin.promo_management')}</h2>
                    </div>

                    <div className="admin-grid">
                      <div className="form-panel">
                        <h3>{t('admin.create_promo')}</h3>
                        <form className="admin-form" onSubmit={handlePromoSubmit}>
                          <div className="form-group">
                            <label>{t('admin.promo_code')}</label>
                            <input
                              type="text"
                              value={promoForm.code}
                              onChange={(e) => setPromoForm({...promoForm, code: e.target.value.toUpperCase()})}
                              required
                              placeholder="SUMMER2025"
                            />
                          </div>
                          <div className="form-group">
                            <label>{t('admin.discount_percent')}</label>
                            <input
                              type="number"
                              step="0.01"
                              value={promoForm.discount}
                              onChange={(e) => setPromoForm({...promoForm, discount: e.target.value})}
                              required
                            />
                          </div>
                          <div className="form-group">
                            <label>{t('admin.valid_until')}</label>
                            <input
                              type="date"
                              value={promoForm.validUntil}
                              onChange={(e) => setPromoForm({...promoForm, validUntil: e.target.value})}
                              required
                            />
                          </div>
                          <button type="submit" className="submit-btn">{t('admin.create_promo')}</button>
                        </form>
                      </div>

                      <div className="list-panel">
                        <h3>{t('admin.active_promos')}</h3>
                        <div className="items-list">
                          {promoCodes.map(promo => (
                            <div key={promo.id} className="item-card">
                              <div className="item-info">
                                <h4>{promo.code}</h4>
                                <p>{(promo.discount_percent * 100).toFixed(0)}% off</p>
                                <p>Valid until: {new Date(promo.expiration_date).toLocaleDateString()}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Regions Tab */}
                {activeTab === 'regions' && (
                  <div className="regions-section">
                    <div className="section-header">
                      <h2>{t('admin.region_settings')}</h2>
                    </div>

                    <div className="admin-grid">
                      <div className="form-panel">
                        <h3>{t('admin.update_vat')}</h3>
                        <form className="admin-form" onSubmit={handleRegionUpdate}>
                          <div className="form-group">
                            <label>{t('admin.region_code')}</label>
                            <select
                              value={regionForm.code}
                              onChange={(e) => setRegionForm({...regionForm, code: e.target.value})}
                              required
                            >
                              <option value="">{t('admin.select_region')}</option>
                              {Object.values(REGION_PRICING).map(region => (
                                <option key={region.code} value={region.code}>
                                  {region.name} ({region.code})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="form-group">
                            <label>{t('admin.vat_rate')} (%)</label>
                            <input
                              type="number"
                              step="0.1"
                              value={regionForm.vatRate}
                              onChange={(e) => setRegionForm({...regionForm, vatRate: e.target.value})}
                              required
                            />
                          </div>
                          <button type="submit" className="submit-btn">{t('admin.update_vat')}</button>
                        </form>
                      </div>

                      <div className="list-panel">
                        <h3>{t('admin.current_settings')}</h3>
                        <div className="items-list">
                          {regions.map(region => (
                            <div key={region.code} className="item-card">
                              <div className="item-info">
                                <h4>{region.name} ({region.code})</h4>
                                <p>VAT Rate: {(region.vatRate * 100).toFixed(0)}%</p>
                                <p>Currency: {region.currency}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Analytics Tab */}
                {activeTab === 'analytics' && (
                  <div className="analytics-section">
                    <Analytics />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Admin;
