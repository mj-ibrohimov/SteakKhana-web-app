import React, { useState, useEffect } from 'react';
import ProductCard from '../../components/ProductCard/ProductCard';
import { productsAPI, API_BASE_URL } from '../../services/api';
import './Menu.css';

const Menu = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await productsAPI.getAll();
        // Map backend fields to frontend expectation
        const mappedProducts = response.data.map(p => {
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
            category: p.category, // backend uses lowercase singular: 'main', 'appetizer', 'dessert', 'drink'
            available: p.availability,
            image: imageUrl
          };
        });
        setProducts(mappedProducts);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Map display category to backend category key
  const getBackendCategory = (displayCategory) => {
    const map = {
      'All': 'All',
      'Main Course': 'main',
      'Appetizers': 'appetizer',
      'Desserts': 'dessert',
      'Beverages': 'drink'
    };
    return map[displayCategory] || 'All';
  };

  const filteredProducts = selectedCategory === 'All'
    ? products
    : products.filter(product => product.category === getBackendCategory(selectedCategory));

  if (loading) return <div className="menu-page"><div className="menu-container">Loading...</div></div>;

  return (
    <div className="menu-page">
      <div className="menu-container">
        <div className="menu-header">
          <h1 className="menu-title">
            Menu<span className="title-emoji">🍽️</span>
          </h1>
          
          {/* Category Filter */}
          <div className="category-filter">
            {['All', 'Main Course', 'Appetizers', 'Desserts', 'Beverages'].map(category => (
              <button
                key={category}
                className={`category-btn ${selectedCategory === category ? 'active' : ''}`}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div className="products-grid">
          {filteredProducts.length > 0 ? (
            filteredProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))
          ) : (
            <div className="no-products">
              <p>No products found in this category.</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="menu-footer">
        <p className="footer-phone">📞 +998 (77) 777-77-77</p>
      </div>
    </div>
  );
};

export default Menu;

