import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ordersAPI, reservationsAPI, authAPI } from '../../services/api';
import { REGION_PRICING } from '../../config/regionPricing';
import './Account.css';

const Account = () => {
  const navigate = useNavigate();
  const { user, setUser, country } = useApp();
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');

  // Auth states
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const [authFormData, setAuthFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: ''
  });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: '',
    email: '',
    phone: ''
  });
  // Sync user data to edit form
  useEffect(() => {
    if (user) {
      setEditForm({
        fullName: user.full_name || user.fullName || '',
        email: user.email || '',
        phone: user.phone || ''
      });
    }
  }, [user]);

  // Fetch user data on mount
  useEffect(() => {
    fetchUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Helper to format price based on current region (Dynamic conversion as requested)
  const formatOrderPrice = (price, orderRegionCode) => {
    // If the order was placed in a specific region (orderRegionCode),
    // we should display it in THAT region's currency, using THAT region's multiplier.
    
    // If we use 'currentRegion' (user's current selection), it might confuse user 
    // if they switched country after ordering.
    // However, typically users want to see history in the currency they paid.
    
    // Let's find the region config for the order's region code
    const regionConfig = REGION_PRICING[orderRegionCode] || REGION_PRICING['UZB'];
    
    // Price stored in DB 'total' column is ALREADY converted to local currency.
    // Wait, let's check backend.
    // Backend 'place_order' -> PricingService returns 'total' which is calculated using 'unit_price' (base * multiplier).
    // So order.total IS in local currency (e.g. 180,000 UZS).
    
    // So we just need to format it with the currency symbol. We do NOT need to multiply again.
    
    const currency = regionConfig.currency;
    const locale = regionConfig.locale || 'en-US';
    
    const formattedNumber = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(price);

    return `${formattedNumber} ${currency}`;
  };

  const fetchUserData = async () => {
    setLoading(true);
    try {
      // Fetch orders
      const ordersResponse = await ordersAPI.getUserOrders();
      setOrders(ordersResponse.data || []);

      // Fetch reservations
      const reservationsResponse = await reservationsAPI.getUserReservations();
      setReservations(reservationsResponse.data || []);
    } catch (error) {
      console.error('Error fetching user data:', error);
      // Use empty arrays on error
      setOrders([]);
      setReservations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    navigate('/');
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      // Call API to update profile in database
      const response = await authAPI.updateProfile({
        full_name: editForm.fullName,
        email: editForm.email,
        phone: editForm.phone
      });
      
      // Update global user state with response from backend
      setUser(response.data); 
      setIsEditing(false);
      alert('Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      alert(error.response?.data?.detail || 'Failed to update profile');
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminError('');
    try {
      const response = await authAPI.login({ email: adminEmail, password: adminPassword });
      // Login successful, token is stored in localStorage by interceptor logic? 
      // Wait, authAPI.login returns response. Token handling is usually done in the component calling login 
      // OR api.js handles it. Let's check api.js logic.
      // api.js interceptor READS token. It doesn't WRITE it on login response automatically unless specific logic exists.
      // The mock login logic in AppContext might handle user setting.
      
      // Real auth implementation:
      const token = response.data.access_token;
      localStorage.setItem('authToken', token);
      
      // Fetch profile to check role
      const profileRes = await authAPI.getProfile();
      const userData = profileRes.data;
      
      if (userData.role === 'ADMIN') {
        navigate('/admin');
      } else {
        setAdminError('You do not have admin privileges.');
      }
    } catch (error) {
      console.error('Admin login failed:', error);
      setAdminError('Invalid email or password');
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      if (authMode === 'login') {
        const response = await authAPI.login({
          email: authFormData.email,
          password: authFormData.password
        });
        
        const token = response.data.access_token;
        localStorage.setItem('authToken', token);
        
        // Fetch user profile
        const profileRes = await authAPI.getProfile();
        const userData = profileRes.data;
        setUser(userData);
        
        // If admin, redirect to admin panel immediately or show admin options
        if (userData.role === 'ADMIN') {
          navigate('/admin');
        } else {
          // Fetch initial data for normal users
          fetchUserData();
        }
        
      } else {
        // Register
        await authAPI.register({
          email: authFormData.email,
          password: authFormData.password,
          full_name: authFormData.fullName,
          phone: authFormData.phone
        });
        
        // Auto-login after register
        const loginResponse = await authAPI.login({
          email: authFormData.email,
          password: authFormData.password
        });
        
        const token = loginResponse.data.access_token;
        localStorage.setItem('authToken', token);
        
        const profileRes = await authAPI.getProfile();
        const userData = profileRes.data;
        setUser(userData);
        
        fetchUserData();
      }
    } catch (error) {
      console.error('Auth error:', error);
      setAuthError(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="account-page">
        <div className="login-prompt-container">
          <div className="login-prompt">
            <h2>{authMode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
            <p>{authMode === 'login' ? 'Please log in to manage your orders.' : 'Join us to enjoy exclusive benefits.'}</p>
            
            {authError && <div className="error-message">{authError}</div>}
            
            <form onSubmit={handleAuthSubmit} className="auth-form">
              {authMode === 'register' && (
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="John Doe"
                    value={authFormData.fullName}
                    onChange={(e) => setAuthFormData({...authFormData, fullName: e.target.value})}
                  />
                </div>
              )}
              
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={authFormData.email}
                  onChange={(e) => setAuthFormData({...authFormData, email: e.target.value})}
                />
              </div>
              
              {authMode === 'register' && (
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+998 XX XXX XX XX"
                    value={authFormData.phone}
                    onChange={(e) => setAuthFormData({...authFormData, phone: e.target.value})}
                  />
                </div>
              )}
              
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={authFormData.password}
                  onChange={(e) => setAuthFormData({...authFormData, password: e.target.value})}
                />
              </div>

              <button type="submit" className="login-btn" disabled={authLoading}>
                {authLoading ? 'Processing...' : (authMode === 'login' ? 'Log In' : 'Sign Up')}
              </button>
            </form>

            <div className="auth-switch">
              <p>
                {authMode === 'login' ? "New to SteakKhana?" : "Already have an account?"}
              </p>
              <button 
                className="switch-btn"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  setAuthError('');
                  setAuthFormData({ email: '', password: '', fullName: '', phone: '' });
                }}
              >
                {authMode === 'login' ? 'Create an Account' : 'Log In to Existing Account'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Admin View
  if (user.role === 'ADMIN') {
    return (
      <div className="account-page">
        <div className="account-container">
          <div className="account-header">
            <div className="user-info">
              <div className="user-avatar">🛡️</div>
              <div>
                <h1>Admin Portal</h1>
                <p>Logged in as {user.email}</p>
              </div>
            </div>
            <button className="logout-btn" onClick={handleLogout}>Log Out</button>
          </div>
          
          <div className="account-content admin-redirect-section">
            <h2>Administration Panel</h2>
            <p style={{ marginBottom: '2rem', color: '#666' }}>
              Manage products, orders, reservations, and settings.
            </p>
            <button className="admin-redirect-btn" onClick={() => navigate('/admin')}>
              Go to Admin Dashboard <span>→</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="account-page">
      <div className="account-container">
          <div className="account-header">
            <div className="user-info">
              <div className="user-avatar">👤</div>
              <div>
                <h1>{user.full_name || user.fullName}</h1>
                <p>{user.email}</p>
              </div>
            </div>
            <button className="logout-btn" onClick={handleLogout}>Log Out</button>
          </div>

        <div className="account-content">
          {/* Tabs */}
          <div className="account-tabs">
            <button
              className={`tab ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              Orders
            </button>
            <button
              className={`tab ${activeTab === 'reservations' ? 'active' : ''}`}
              onClick={() => setActiveTab('reservations')}
            >
              Reservations
            </button>
            <button
              className={`tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              Profile
            </button>
          </div>

          {/* Tab Content */}
          <div className="tab-content">
            {loading ? (
              <div className="loading">Loading...</div>
            ) : (
              <>
                {activeTab === 'orders' && (
                  <div className="orders-section">
                    <h2>Order History</h2>
                    {orders.length === 0 ? (
                      <div className="empty-state">
                        <p>You haven't placed any orders yet.</p>
                        <button className="action-btn" onClick={() => navigate('/menu')}>
                          Browse Menu
                        </button>
                      </div>
                    ) : (
                      <div className="orders-list">
                        {orders.map(order => (
                          <div key={order.id} className="order-card">
                            <div className="order-header">
                              <div>
                                <h3>Order #{order.id}</h3>
                                <p className="order-date">
                                  {order.order_date ? new Date(order.order_date).toLocaleDateString() : new Date(order.created_at).toLocaleDateString()} at {order.time_slot || new Date(order.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </p>
                              </div>
                              <span className={`status-badge status-${order.status.toLowerCase()}`}>
                                {order.status}
                              </span>
                            </div>
                            <div className="order-items">
                              {order.items.map((item, idx) => (
                                <div key={idx} className="order-item">
                                  <div>
                                    <span className="item-qty">{item.quantity}x</span>
                                    <span>{item.product ? item.product.name : 'Product'}</span>
                                  </div>
                                  <span className="item-price">
                                    {item.unit_price
                                      ? formatOrderPrice(item.unit_price * item.quantity, order.region_code)
                                      : formatOrderPrice(0, order.region_code) 
                                    }
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="order-footer">
                              <span className="order-type">
                                {order.delivery_option === 'delivery' ? '🚚 Delivery' : '🏪 Pickup'}
                              </span>
                              <span className="order-total">Total: {formatOrderPrice(order.total, order.region_code)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'reservations' && (
                  <div className="reservations-section">
                    <h2>Reservation History</h2>
                    {reservations.length === 0 ? (
                      <div className="empty-state">
                        <p>You haven't made any reservations yet.</p>
                        <button className="action-btn" onClick={() => navigate('/reserve')}>
                          Reserve a Table
                        </button>
                      </div>
                    ) : (
                      <div className="reservations-list">
                        {reservations.map(reservation => (
                          <div key={reservation.id} className="reservation-card">
                            <div className="reservation-header">
                              <h3>Reservation #{reservation.id}</h3>
                              <span className={`status-badge status-${reservation.status.toLowerCase()}`}>
                                {reservation.status}
                              </span>
                            </div>
                            <div className="reservation-details">
                              <div className="detail-row">
                                <div className="detail-icon">📅</div>
                                <div className="detail-text">
                                  <strong>Date</strong>
                                  <span>{new Date(reservation.date).toLocaleDateString()}</span>
                                </div>
                              </div>
                              <div className="detail-row">
                                <div className="detail-icon">⏰</div>
                                <div className="detail-text">
                                  <strong>Time</strong>
                                  <span>{reservation.time || reservation.timeSlot}</span>
                                </div>
                              </div>
                              <div className="detail-row">
                                <div className="detail-icon">👥</div>
                                <div className="detail-text">
                                  <strong>Guests</strong>
                                  <span>{reservation.party_size || reservation.guests} people</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'profile' && (
                  <div className="profile-section">
                    <div className="profile-header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <h2>Profile Information</h2>
                      {!isEditing && (
                        <button 
                          className="edit-profile-btn"
                          onClick={() => setIsEditing(true)}
                          style={{ padding: '0.5rem 1rem', borderRadius: '5px', background: '#2D402C', color: '#fff', border: 'none', cursor: 'pointer' }}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <div className="profile-form">
                      {isEditing ? (
                        <form onSubmit={handleUpdateProfile}>
                          <div className="form-group">
                            <label>Full Name</label>
                            <input 
                              type="text" 
                              value={editForm.fullName} 
                              onChange={(e) => setEditForm({...editForm, fullName: e.target.value})}
                              required 
                            />
                          </div>
                          <div className="form-group">
                            <label>Email</label>
                            <input 
                              type="email" 
                              value={editForm.email} 
                              onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                              required 
                            />
                          </div>
                          <div className="form-group">
                            <label>Phone</label>
                            <input 
                              type="tel" 
                              value={editForm.phone} 
                              onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                              placeholder="+998 XX XXX XX XX"
                            />
                          </div>
                          <div className="form-actions" style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                            <button 
                              type="submit" 
                              style={{ padding: '0.8rem 1.5rem', borderRadius: '5px', background: '#2D402C', color: '#fff', border: 'none', cursor: 'pointer' }}
                            >
                              Save
                            </button>
                            <button 
                              type="button" 
                              onClick={() => {
                                setIsEditing(false);
                                setEditForm({
                                  fullName: user.fullName || '',
                                  email: user.email || '',
                                  phone: user.phone || ''
                                });
                              }}
                              style={{ padding: '0.8rem 1.5rem', borderRadius: '5px', background: '#ccc', color: '#000', border: 'none', cursor: 'pointer' }}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="form-group">
                            <label>Full Name</label>
                            <input type="text" value={user.full_name || user.fullName || ''} readOnly />
                          </div>
                          <div className="form-group">
                            <label>Email</label>
                            <input type="email" value={user.email || ''} readOnly />
                          </div>
                          <div className="form-group">
                            <label>Phone</label>
                            <input type="tel" value={user.phone || ''} readOnly />
                          </div>
                          <p className="profile-note">
                            Click Edit to update your information.
                          </p>
                        </>
                      )}
                      
                      <button 
                        className="logout-btn"
                        onClick={handleLogout}
                        style={{ marginTop: '2rem', width: '100%' }}
                      >
                        Log Out
                      </button>
                    </div>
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

export default Account;

