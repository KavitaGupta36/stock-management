import { useState, useEffect } from 'react';
import './App.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Search, Filter & Sort states
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('id-asc');
  
  // Product Modal states (Add / Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    id: '',
    title: '',
    price: '',
    count: ''
  });

  // Authentication states
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('aerostock_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authFormData, setAuthFormData] = useState({
    full_name: '',
    email: '',
    password: ''
  });
  const [authSubmitting, setAuthSubmitting] = useState(false);
  
  // Toast Notification states
  const [toasts, setToasts] = useState([]);

  // Toast Helper
  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  };

  // Fetch all products
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/products`);
      if (!response.ok) {
        throw new Error('Failed to fetch products');
      }
      const data = await response.json();
      setProducts(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Could not connect to the backend server. Make sure your FastAPI app is running on port 8000.');
      showToast('Error connecting to backend server', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchProducts();
    }
  }, [currentUser]);

  // Save currentUser to localStorage on change
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('aerostock_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('aerostock_user');
    }
  }, [currentUser]);

  // Auth Input Handler
  const handleAuthInputChange = (e) => {
    const { name, value } = e.target;
    setAuthFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // Login Submit Handler (Post-login redirect to dashboard)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!authFormData.email || !authFormData.password) {
      showToast('Please provide both email and password', 'error');
      return;
    }

    try {
      setAuthSubmitting(true);
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authFormData.email.trim(),
          password: authFormData.password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed');
      }

      setCurrentUser(data.user);
      showToast(`Welcome back, ${data.user.full_name}! Redirecting to dashboard...`);
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Login failed', 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Register Submit Handler (Post-register redirect to dashboard)
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!authFormData.full_name || !authFormData.email || !authFormData.password) {
      showToast('All fields are required for registration', 'error');
      return;
    }

    try {
      setAuthSubmitting(true);
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: authFormData.full_name.trim(),
          email: authFormData.email.trim(),
          password: authFormData.password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Registration failed');
      }

      setCurrentUser(data.user);
      showToast(`Account registered successfully! Welcome ${data.user.full_name}!`);
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Registration failed', 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Logout Handler (Redirects to Landing Page)
  const handleLogout = () => {
    setCurrentUser(null);
    showToast('Logged out successfully. Returning to landing page.');
  };

  // Open Modal for Add Product
  const handleOpenAddModal = () => {
    const nextId = products.length > 0 ? Math.max(...products.map(p => p.id || 0)) + 1 : 1;
    setEditingProduct(null);
    setFormData({
      id: nextId,
      title: '',
      price: '',
      count: ''
    });
    setModalOpen(true);
  };

  // Open Modal for Edit Product
  const handleOpenEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      id: product.id,
      title: product.title,
      price: product.price,
      count: product.count
    });
    setModalOpen(true);
  };

  // Close Product Modal
  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingProduct(null);
  };

  // Form input change handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // Product Submit Handler (Add or Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const idNum = parseInt(formData.id, 10);
    const priceNum = parseInt(formData.price, 10);
    const countNum = parseInt(formData.count, 10);

    if (isNaN(idNum) || idNum <= 0) {
      showToast('Product ID must be a positive integer', 'error');
      return;
    }
    if (!formData.title.trim()) {
      showToast('Product Title is required', 'error');
      return;
    }
    if (isNaN(priceNum) || priceNum < 0) {
      showToast('Price must be a non-negative number', 'error');
      return;
    }
    if (isNaN(countNum) || countNum < 0) {
      showToast('Stock Count must be a non-negative integer', 'error');
      return;
    }

    const payload = {
      id: idNum,
      title: formData.title.trim(),
      price: priceNum,
      count: countNum
    };

    try {
      if (editingProduct) {
        // UPDATE product
        const response = await fetch(`${API_BASE_URL}/update_product/${editingProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await response.json();
        
        if (!response.ok || (data.message && data.message.includes('not found'))) {
          throw new Error(data.message || 'Failed to update product');
        }

        showToast('Product updated successfully!');
      } else {
        // Prevent duplicate IDs locally
        if (products.some(p => p.id === idNum)) {
          showToast(`Product with ID ${idNum} already exists! Choose another ID.`, 'error');
          return;
        }

        // CREATE product
        const response = await fetch(`${API_BASE_URL}/create_product`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to create product');
        }

        showToast('Product created successfully!');
      }
      
      fetchProducts();
      handleCloseModal();
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Failed to save product', 'error');
    }
  };

  // Delete product handler
  const handleDelete = async (productId) => {
    if (!window.confirm(`Are you sure you want to delete product #${productId}?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/delete_product?product_id=${productId}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (!response.ok || (data.message && data.message.includes('not found'))) {
        throw new Error(data.message || 'Failed to delete product');
      }

      showToast('Product deleted successfully!');
      fetchProducts();
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Failed to delete product', 'error');
    }
  };

  // Filter and Sort calculation
  const filteredProducts = products.filter(product => 
    product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.id.toString().includes(searchTerm)
  );

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case 'title-asc':
        return a.title.localeCompare(b.title);
      case 'title-desc':
        return b.title.localeCompare(a.title);
      case 'price-asc':
        return a.price - b.price;
      case 'price-desc':
        return b.price - a.price;
      case 'count-asc':
        return a.count - b.count;
      case 'count-desc':
        return b.count - a.count;
      case 'id-desc':
        return b.id - a.id;
      case 'id-asc':
      default:
        return a.id - b.id;
    }
  });

  // Stats calculation
  const totalProducts = products.length;
  const totalStockCount = products.reduce((acc, curr) => acc + (curr.count || 0), 0);
  const totalValue = products.reduce((acc, curr) => acc + ((curr.price || 0) * (curr.count || 0)), 0);

  // Helper for stock level badge
  const getStockBadge = (count) => {
    if (count === 0) return <span className="badge badge-outstock">Out of Stock</span>;
    if (count < 5) return <span className="badge badge-lowstock">Low Stock ({count})</span>;
    return <span className="badge badge-instock">In Stock</span>;
  };

  return (
    <div className="app-layout">
      {/* Toast Notification Area */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <span className="toast-icon">
              {toast.type === 'success' ? '✓' : '⚠'}
            </span>
            <div className="toast-content">{toast.message}</div>
          </div>
        ))}
      </div>

      {/* RENDER CONDITIONAL VIEWS: Landing Page vs Dashboard */}
      {!currentUser ? (
        /* -------------------------------------------------------------
           UNAUTHENTICATED VIEW: LANDING PAGE WITH LOGIN / REGISTER
        ------------------------------------------------------------- */
        <div className="view-animated">
          {/* Landing Header */}
          <header className="app-header">
            <div className="logo-section">
              <div className="logo-icon">Q</div>
              <div className="logo-text">
                <h1>AeroStock</h1>
                <p>Quantum Inventory Portal</p>
              </div>
            </div>
            <div className="header-actions">
              <button 
                className="btn btn-secondary" 
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              >
                {authMode === 'login' ? 'Create Account' : 'Sign In'}
              </button>
            </div>
          </header>

          {/* Hero Content Grid */}
          <section className="landing-hero-grid">
            <div className="landing-left-column">
              <div className="landing-tag-badge">
                <span>🚀 Quantum Stock Engine v2.0</span>
              </div>
              <h2 className="landing-title">
                Smart Inventory Management for <span className="gradient-text">Next-Gen Teams</span>
              </h2>
              <p className="landing-description">
                AeroStock provides real-time inventory tracking, automated stock level alerts, and seamless product catalog analytics powered by FastAPI & React.
              </p>

              {/* Feature Highlights */}
              <div className="landing-features-list">
                <div className="feature-item-card">
                  <div className="feature-icon-wrapper indigo">⚡</div>
                  <div className="feature-content">
                    <h4>Instant Product Cataloging</h4>
                    <p>Add, update, or remove stock items in real-time with instant API sync.</p>
                  </div>
                </div>
                <div className="feature-item-card">
                  <div className="feature-icon-wrapper purple">📊</div>
                  <div className="feature-content">
                    <h4>Portfolio Analytics</h4>
                    <p>Automatically calculate total warehouse valuation and inventory counts.</p>
                  </div>
                </div>
                <div className="feature-item-card">
                  <div className="feature-icon-wrapper green">🛡️</div>
                  <div className="feature-content">
                    <h4>Role-Based Access Guard</h4>
                    <p>Secure login & registration protecting warehouse management operations.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Auth Box */}
            <div className="hero-auth-card">
              <h3>{authMode === 'login' ? 'Sign In to AeroStock' : 'Create Account'}</h3>
              <p>
                {authMode === 'login' 
                  ? 'Access your product catalog and warehouse management dashboard.' 
                  : 'Register now to start managing your inventory.'}
              </p>

              {/* Auth Tabs */}
              <div className="auth-tabs">
                <button 
                  className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
                  onClick={() => setAuthMode('login')}
                >
                  Sign In
                </button>
                <button 
                  className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
                  onClick={() => setAuthMode('register')}
                >
                  Register
                </button>
              </div>

              {authMode === 'login' ? (
                <form onSubmit={handleLoginSubmit}>
                  <div className="form-group">
                    <label htmlFor="hero-email">Email Address</label>
                    <input 
                      type="email"
                      id="hero-email"
                      name="email"
                      className="form-input"
                      placeholder="e.g. admin@aerostock.com"
                      value={authFormData.email}
                      onChange={handleAuthInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="hero-password">Password</label>
                    <input 
                      type="password"
                      id="hero-password"
                      name="password"
                      className="form-input"
                      placeholder="••••••••"
                      value={authFormData.password}
                      onChange={handleAuthInputChange}
                      required
                    />
                  </div>
                  
                  <div style={{ marginBottom: '1.25rem', fontSize: '0.82rem', color: 'var(--text-secondary)', background: 'var(--bg-subtle)', padding: '0.5rem 0.75rem', borderRadius: '8px' }}>
                    💡 <em>Demo Admin: <strong>admin@aerostock.com</strong> / <strong>password123</strong></em>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={authSubmitting}>
                    {authSubmitting ? 'Authenticating...' : 'Sign In & Launch Dashboard →'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit}>
                  <div className="form-group">
                    <label htmlFor="hero-fullname">Full Name</label>
                    <input 
                      type="text"
                      id="hero-fullname"
                      name="full_name"
                      className="form-input"
                      placeholder="e.g. Alex Johnson"
                      value={authFormData.full_name}
                      onChange={handleAuthInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="hero-reg-email">Email Address</label>
                    <input 
                      type="email"
                      id="hero-reg-email"
                      name="email"
                      className="form-input"
                      placeholder="e.g. alex@example.com"
                      value={authFormData.email}
                      onChange={handleAuthInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="hero-reg-password">Password</label>
                    <input 
                      type="password"
                      id="hero-reg-password"
                      name="password"
                      className="form-input"
                      placeholder="At least 6 characters"
                      value={authFormData.password}
                      onChange={handleAuthInputChange}
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={authSubmitting}>
                    {authSubmitting ? 'Registering...' : 'Complete Registration & Open Dashboard →'}
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      ) : (
        /* -------------------------------------------------------------
           AUTHENTICATED VIEW: PRODUCT DASHBOARD & MANAGEMENT
        ------------------------------------------------------------- */
        <div className="view-animated">
          {/* Dashboard Header */}
          <header className="app-header">
            <div className="logo-section">
              <div className="logo-icon">Q</div>
              <div className="logo-text">
                <h1>AeroStock</h1>
                <p>Quantum Inventory Portal</p>
              </div>
            </div>

            <div className="header-actions">
              <div className="user-profile-badge">
                <div className="avatar-circle">
                  {currentUser.full_name ? currentUser.full_name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="user-info">
                  <span className="user-name">{currentUser.full_name}</span>
                  <span className="user-email">{currentUser.email}</span>
                </div>
                <button 
                  className="btn btn-secondary btn-sm" 
                  onClick={handleLogout} 
                  title="Log out and return to Landing Page"
                  style={{ marginLeft: '0.5rem' }}
                >
                  Logout
                </button>
              </div>

              <button className="btn btn-primary" onClick={handleOpenAddModal}>
                <span>+</span> Add Product
              </button>
            </div>
          </header>

          {/* Stats Bar */}
          <section className="stats-grid" style={{ marginTop: '2rem' }}>
            <div className="stat-card">
              <div className="stat-icon blue">📦</div>
              <div className="stat-info">
                <span className="stat-label">Unique Products</span>
                <span className="stat-value">{totalProducts}</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green">💰</div>
              <div className="stat-info">
                <span className="stat-label">Total Portfolio Value</span>
                <span className="stat-value">${totalValue.toLocaleString()}</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon purple">📊</div>
              <div className="stat-info">
                <span className="stat-label">Total Units Stocked</span>
                <span className="stat-value">{totalStockCount}</span>
              </div>
            </div>
          </section>

          {/* Toolbar Controls */}
          <section className="toolbar" style={{ marginTop: '1.5rem' }}>
            <div className="search-wrapper">
              <span className="search-icon">🔍</span>
              <input 
                type="text" 
                placeholder="Search by product title or ID..." 
                className="search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="filter-actions">
              <select 
                className="select-input"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="id-asc">Sort: ID (Lowest First)</option>
                <option value="id-desc">Sort: ID (Highest First)</option>
                <option value="title-asc">Sort: Name (A-Z)</option>
                <option value="title-desc">Sort: Name (Z-A)</option>
                <option value="price-asc">Sort: Price (Low to High)</option>
                <option value="price-desc">Sort: Price (High to Low)</option>
                <option value="count-asc">Sort: Inventory (Low to High)</option>
                <option value="count-desc">Sort: Inventory (High to Low)</option>
              </select>
              <button className="btn btn-secondary btn-sm" onClick={fetchProducts} title="Refresh catalog">
                🔄 Refresh
              </button>
            </div>
          </section>

          {/* Main Content Area */}
          <main style={{ marginTop: '1.5rem' }}>
            {loading ? (
              <div className="loading-container">
                <div className="spinner"></div>
                <p>Syncing database connection...</p>
              </div>
            ) : error ? (
              <div className="empty-state">
                <span className="empty-icon" style={{color: 'var(--danger)'}}>⚡</span>
                <h3>Connection Interrupted</h3>
                <p>{error}</p>
                <button className="btn btn-primary" onClick={fetchProducts}>Try Reconnect</button>
              </div>
            ) : sortedProducts.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">📂</span>
                <h3>No Products Found</h3>
                {searchTerm ? (
                  <p>No products match your search term "{searchTerm}". Try checking your spelling or reset the filter.</p>
                ) : (
                  <p>Your inventory is empty. Start adding items using the "Add Product" button in the upper-right corner.</p>
                )}
                {searchTerm && (
                  <button className="btn btn-secondary btn-sm" onClick={() => setSearchTerm('')}>
                    Clear Search
                  </button>
                )}
              </div>
            ) : (
              <div className="products-grid">
                {sortedProducts.map((product) => (
                  <article key={product.id} className="product-card">
                    <div className="card-header">
                      <span className="product-id">ID: {product.id}</span>
                      {getStockBadge(product.count)}
                    </div>
                    <div className="card-body">
                      <h3 className="product-title">{product.title}</h3>
                      <div className="product-price-section">
                        <span className="price-currency">$</span>
                        <span className="price-val">{(product.price || 0).toLocaleString()}</span>
                      </div>
                      <div className="stock-count">
                        {product.count} unit{product.count !== 1 ? 's' : ''} in warehouse
                      </div>
                    </div>
                    <div className="card-footer">
                      <button 
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenEditModal(product)}
                      >
                        ✏️ Edit
                      </button>
                      <button 
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDelete(product.id)}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </main>
        </div>
      )}

      {/* Product Modal Dialog for Add/Edit */}
      {modalOpen && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-window" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingProduct ? 'Update Product Details' : 'Register New Product'}</h2>
              <button className="btn-close" onClick={handleCloseModal}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="id">Product ID</label>
                  <input 
                    type="number" 
                    id="id"
                    name="id"
                    className="form-input"
                    value={formData.id}
                    onChange={handleInputChange}
                    disabled={!!editingProduct}
                    required
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="title">Product Name</label>
                  <input 
                    type="text" 
                    id="title"
                    name="title"
                    className="form-input"
                    placeholder="e.g. iPhone 15 Pro Max"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="price">Price ($)</label>
                  <input 
                    type="number" 
                    id="price"
                    name="price"
                    className="form-input"
                    placeholder="e.g. 1000"
                    value={formData.price}
                    onChange={handleInputChange}
                    required
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="count">Initial Inventory Count</label>
                  <input 
                    type="number" 
                    id="count"
                    name="count"
                    className="form-input"
                    placeholder="e.g. 15"
                    value={formData.count}
                    onChange={handleInputChange}
                    required
                    min="0"
                  />
                </div>
                
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingProduct ? 'Save Changes' : 'Create Product'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
