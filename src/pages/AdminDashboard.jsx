import React, { useEffect, useState } from 'react';
import { useAuth } from '../App.jsx';
import Navbar from '../components/Navbar.jsx';
import Modal from '../components/Modal.jsx';
import { 
  Plus, Edit2, Trash2, Eye, EyeOff, Check, X, Package, ShoppingBag, Clipboard, 
  User, Lock, ShieldAlert, Award, FolderHeart, Landmark, CheckSquare, Settings
} from 'lucide-react';

const AdminDashboard = () => {
  const { token, user, login, showToast } = useAuth();
  
  // Tab control state: 'inventory', 'orders', 'profile'
  const [activeTab, setActiveTab] = useState('inventory');
  
  // Data State
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [profileLoading, setProfileLoading] = useState(false);

  // Profile Management State
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // UI State
  const [expandedOrders, setExpandedOrders] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [currentProductId, setCurrentProductId] = useState(null);

  // Form Fields State for products
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [dimension, setDimension] = useState('WEIGHT');
  const [baseUnit, setBaseUnit] = useState('kg');
  const [pricePerBaseUnit, setPricePerBaseUnit] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');

  // Align base units dynamically when dimension changes in form
  useEffect(() => {
    if (dimension === 'WEIGHT') {
      setBaseUnit('kg');
    } else if (dimension === 'VOLUME') {
      setBaseUnit('L');
    } else {
      setBaseUnit('items');
    }
  }, [dimension]);

  // Sync profile details if user context changes
  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfileEmail(user.email);
    }
  }, [user]);

  // Fetch Products & Orders
  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      // Fetch Products
      const prodRes = await fetch('/api/products', { headers });
      const prodData = await prodRes.json();
      if (prodRes.ok) setProducts(prodData.products);

      // Fetch Orders
      const orderRes = await fetch('/api/orders', { headers });
      const orderData = await orderRes.json();
      if (orderRes.ok) setOrders(orderData.orders);
    } catch (err) {
      showToast('Error loading system data.', 'error');
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Update Profile handler
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!profileName || !profileEmail) {
      showToast('Name and email are required.', 'error');
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    setProfileLoading(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: profileName,
          email: profileEmail,
          newPassword: newPassword || undefined
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile.');
      }

      // Update session context
      login(token, data.user);
      setNewPassword('');
      setConfirmPassword('');
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setProfileLoading(false);
    }
  };

  // Product Form handlers
  const handleOpenCreateModal = () => {
    setModalMode('create');
    setCurrentProductId(null);
    setSku('');
    setName('');
    setDescription('');
    setDimension('WEIGHT');
    setBaseUnit('kg');
    setPricePerBaseUnit('');
    setStockQuantity('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p) => {
    setModalMode('edit');
    setCurrentProductId(p.id);
    setSku(p.sku);
    setName(p.name);
    setDescription(p.description || '');
    setDimension(p.dimension);
    setBaseUnit(p.baseUnit);
    setPricePerBaseUnit(Number(p.pricePerBaseUnit).toString());
    setStockQuantity(Number(p.stockQuantity).toString());
    setIsModalOpen(true);
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    if (!sku || !name || !pricePerBaseUnit || !stockQuantity) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    const payload = {
      sku,
      name,
      description,
      dimension,
      baseUnit,
      pricePerBaseUnit: parseFloat(pricePerBaseUnit),
      stockQuantity: parseFloat(stockQuantity)
    };

    try {
      const url = modalMode === 'create' ? '/api/products' : `/api/products/${currentProductId}`;
      const method = modalMode === 'create' ? 'POST' : 'PUT';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save product.');
      }

      showToast(data.message, 'success');
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product? All historical records referencing it will remain.')) {
      return;
    }

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete product.');
      }

      showToast(data.message, 'success');
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Process Order (Approve / Reject)
  const handleProcessOrder = async (orderId, status) => {
    const actionText = status === 'APPROVED' ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${actionText} this order?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to process order.');
      }

      showToast(data.message, 'success');
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleOrderExpand = (orderId) => {
    setExpandedOrders(prev => ({
      ...prev,
      [orderId]: !prev[orderId]
    }));
  };

  // Helpers for display
  const formatINR = (val) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 4
    }).format(num);
  };

  const formatQuantity = (val) => {
    return parseFloat(val).toString();
  };

  // KPI calculations
  const totalCatalogItems = products.length;
  const outOfStockCount = products.filter(p => parseFloat(p.stockQuantity) <= 0).length;
  const pendingOrdersCount = orders.filter(o => o.status === 'PENDING').length;
  const totalApprovedSales = orders
    .filter(o => o.status === 'APPROVED')
    .reduce((sum, o) => sum + parseFloat(o.totalPrice), 0);

  return (
    <div className="app-container">
      <Navbar />
      
      {/* Dynamic Tab Layout Wrapper */}
      <div style={{ display: 'flex', flex: 1, minHeight: 'calc(100vh - 70px)' }}>
        
        {/* Sidebar Nav */}
        <aside style={{ 
          width: '260px', 
          backgroundColor: '#131b2e', 
          borderRight: '1px solid var(--border-color)', 
          padding: '2rem 1.5rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Navigation Menu
            </div>
            
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button 
                onClick={() => setActiveTab('inventory')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: 'none',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                  backgroundColor: activeTab === 'inventory' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  color: activeTab === 'inventory' ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}
              >
                <Package size={18} style={{ color: activeTab === 'inventory' ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
                <span>Inventory Catalog</span>
              </button>

              <button 
                onClick={() => setActiveTab('orders')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: 'none',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                  backgroundColor: activeTab === 'orders' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  color: activeTab === 'orders' ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <ShoppingBag size={18} style={{ color: activeTab === 'orders' ? 'var(--accent-secondary)' : 'var(--text-muted)' }} />
                  <span>Quotations & Audits</span>
                </div>
                {pendingOrdersCount > 0 && (
                  <span style={{ 
                    backgroundColor: 'var(--accent-danger)', 
                    color: 'white', 
                    fontSize: '0.7rem', 
                    fontWeight: 700, 
                    padding: '0.1rem 0.4rem', 
                    borderRadius: '20px' 
                  }}>
                    {pendingOrdersCount}
                  </span>
                )}
              </button>

              <button 
                onClick={() => setActiveTab('profile')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: 'none',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                  backgroundColor: activeTab === 'profile' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  color: activeTab === 'profile' ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}
              >
                <User size={18} style={{ color: activeTab === 'profile' ? 'var(--accent-success)' : 'var(--text-muted)' }} />
                <span>Profile Settings</span>
              </button>
            </nav>
          </div>

          <div style={{ padding: '1rem', backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: '10px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Signed in: <br />
            <strong style={{ color: 'var(--text-primary)' }}>{user?.email}</strong>
          </div>
        </aside>

        {/* Main Content Area */}
        <main style={{ flex: 1, padding: '2rem 3rem', overflowY: 'auto' }}>
          
          {/* Dashboard Stats Summary Cards Row (Renders on dashboards tabs) */}
          {activeTab !== 'profile' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
              <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)' }}>
                  <Package size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Catalog Size</div>
                  <h3 style={{ fontSize: '1.5rem' }}>{totalCatalogItems} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>products</span></h3>
                </div>
              </div>

              <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-danger)' }}>
                  <ShieldAlert size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Out of Stock</div>
                  <h3 style={{ fontSize: '1.5rem', color: outOfStockCount > 0 ? 'var(--accent-danger)' : 'var(--text-primary)' }}>{outOfStockCount}</h3>
                </div>
              </div>

              <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-warning)' }}>
                  <ShoppingBag size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Pending Proposals</div>
                  <h3 style={{ fontSize: '1.5rem' }}>{pendingOrdersCount}</h3>
                </div>
              </div>

              <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-success)' }}>
                  <Landmark size={24} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Total Approved Revenue</div>
                  <h3 style={{ fontSize: '1.25rem', color: 'var(--accent-success)' }}>{formatINR(totalApprovedSales)}</h3>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: INVENTORY CATALOG */}
          {activeTab === 'inventory' && (
            <div>
              <div className="dashboard-header" style={{ marginBottom: '1.5rem' }}>
                <div className="dashboard-title-group">
                  <h2>Inventory Management</h2>
                  <p>Configure product base pricing, base units, and monitor catalog counts.</p>
                </div>
                
                <button className="btn btn-primary" onClick={handleOpenCreateModal}>
                  <Plus size={18} />
                  <span>Configure New Product</span>
                </button>
              </div>

              <div className="card">
                <div className="table-wrapper">
                  <table className="sleek-table">
                    <thead>
                      <tr>
                        <th>SKU & Name</th>
                        <th>Dimension</th>
                        <th>Base Unit</th>
                        <th>Price/Base Unit</th>
                        <th>Stock Level</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                            No products found. Click "Configure New Product" to start.
                          </td>
                        </tr>
                      ) : (
                        products.map((p) => {
                          const stockVal = parseFloat(p.stockQuantity);
                          let stockClass = 'stock-ok';
                          if (stockVal === 0) stockClass = 'stock-out';
                          else if (p.dimension === 'WEIGHT' && stockVal < 5000) stockClass = 'stock-warning';
                          else if (p.dimension === 'VOLUME' && stockVal < 5000) stockClass = 'stock-warning';
                          else if (p.dimension === 'COUNT' && stockVal < 10) stockClass = 'stock-warning';

                          return (
                            <tr key={p.id}>
                              <td>
                                <div className="product-info-cell">
                                  <span className="product-name">{p.name}</span>
                                  <span className="product-sku">{p.sku}</span>
                                </div>
                              </td>
                              <td>
                                <span className="badge badge-dimension">{p.dimension}</span>
                              </td>
                              <td>
                                <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{p.baseUnit}</span>
                              </td>
                              <td>
                                <span style={{ fontWeight: 600 }}>{formatINR(p.pricePerBaseUnit)}</span>
                              </td>
                              <td>
                                <span className={stockClass}>
                                  {formatQuantity(p.stockQuantity)} {p.baseUnit}
                                  {stockClass === 'stock-out' && ' (Out of stock)'}
                                  {stockClass === 'stock-warning' && ' (Low Stock)'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                                  <button 
                                    className="btn btn-secondary" 
                                    style={{ padding: '0.4rem' }}
                                    onClick={() => handleOpenEditModal(p)}
                                    title="Edit Product Properties"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                  <button 
                                    className="btn btn-danger" 
                                    style={{ padding: '0.4rem' }}
                                    onClick={() => handleDeleteProduct(p.id)}
                                    title="Delete Product"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: QUOTATIONS & AUDITS */}
          {activeTab === 'orders' && (
            <div>
              <div className="dashboard-header" style={{ marginBottom: '1.5rem' }}>
                <div className="dashboard-title-group">
                  <h2>Quotation Audits & Approvals</h2>
                  <p>Inspect incoming proposals, verify conversion math, and lock in sales.</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {orders.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>
                    <FolderHeart size={36} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
                    <p>No proposals or quotations placed yet.</p>
                  </div>
                ) : (
                  orders.map((o) => (
                    <div key={o.id} className="card" style={{ padding: '1.25rem', backgroundColor: 'rgba(15, 23, 42, 0.3)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <div>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Proposal Agent: <strong style={{ color: 'var(--text-primary)' }}>{o.user.name}</strong> ({o.user.email})
                          </span>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                            Submitted: {new Date(o.createdAt).toLocaleString('en-IN')}
                          </div>
                        </div>
                        <span className={`badge badge-${o.status.toLowerCase()}`}>
                          {o.status}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                          Estimated Proposal Total: <span style={{ color: 'var(--accent-success)' }}>{formatINR(o.totalPrice)}</span>
                        </span>
                        
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.35rem 0.60rem', fontSize: '0.75rem' }}
                            onClick={() => toggleOrderExpand(o.id)}
                          >
                            {expandedOrders[o.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                            <span>{expandedOrders[o.id] ? 'Hide Formulas' : 'Verify Rates'}</span>
                          </button>

                          {o.status === 'PENDING' && (
                            <>
                              <button 
                                className="btn btn-success" 
                                style={{ padding: '0.35rem', borderRadius: '6px' }}
                                onClick={() => handleProcessOrder(o.id, 'APPROVED')}
                                title="Approve Proposal"
                              >
                                <Check size={14} />
                              </button>
                              <button 
                                className="btn btn-danger" 
                                style={{ padding: '0.35rem', borderRadius: '6px' }}
                                onClick={() => handleProcessOrder(o.id, 'REJECTED')}
                                title="Reject Proposal (Auto-Restock)"
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Verification details drawer */}
                      {expandedOrders[o.id] && (
                        <div className="order-details-drawer">
                          <div style={{ fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Clipboard size={12} />
                            <span>Detailed Conversion Logic:</span>
                          </div>
                          <table>
                            <thead>
                              <tr>
                                <th>Product Details</th>
                                <th>Client Quantity</th>
                                <th>Deducted Stock (Base)</th>
                                <th>Calculated Unit Rate</th>
                                <th>Subtotal</th>
                              </tr>
                            </thead>
                            <tbody>
                              {o.items.map((item) => (
                                <tr key={item.id}>
                                  <td>
                                    <div>{item.product.name}</div>
                                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                      SKU: {item.product.sku} | Base Rate: {formatINR(item.product.pricePerBaseUnit)}/{item.product.baseUnit}
                                    </div>
                                  </td>
                                  <td>
                                    <strong>{formatQuantity(item.orderedQuantity)} {item.orderedUnit}</strong>
                                  </td>
                                  <td>
                                    <span>{formatQuantity(item.baseQuantity)} {item.product.baseUnit}</span>
                                  </td>
                                  <td>
                                    <span>{formatINR(item.pricePerOrderedUnit)}/{item.orderedUnit}</span>
                                  </td>
                                  <td>
                                    <strong style={{ color: 'var(--text-primary)' }}>{formatINR(item.itemTotalPrice)}</strong>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ADMIN PROFILE & SETTINGS */}
          {activeTab === 'profile' && (
            <div>
              <div className="dashboard-header" style={{ marginBottom: '1.5rem' }}>
                <div className="dashboard-title-group">
                  <h2>Admin Profile Management</h2>
                  <p>Manage your account settings, update profile details, and refresh your security credentials.</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
                    <div style={{ 
                      width: '64px', 
                      height: '64px', 
                      borderRadius: '50%', 
                      background: 'var(--grad-primary)', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '1.5rem',
                      fontWeight: 800
                    }}>
                      {user?.name ? user.name.charAt(0) : 'A'}
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1.25rem' }}>{user?.name}</h3>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.25rem' }}>
                        <span className="nav-role-badge admin">Administrator</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Registered email: {user?.email}</span>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div className="form-group">
                        <label htmlFor="profile-name">Name</label>
                        <input
                          id="profile-name"
                          type="text"
                          className="input-control"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          required
                        />
                      </div>
                      
                      <div className="form-group">
                        <label htmlFor="profile-email">Email Address</label>
                        <input
                          id="profile-email"
                          type="email"
                          className="input-control"
                          value={profileEmail}
                          onChange={(e) => setProfileEmail(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', marginTop: '0.5rem' }}>
                      <h4 style={{ fontSize: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Lock size={16} style={{ color: 'var(--accent-primary)' }} />
                        <span>Update Password (Leave blank to keep current)</span>
                      </h4>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label htmlFor="new-password">New Password</label>
                          <input
                            id="new-password"
                            type="password"
                            className="input-control"
                            placeholder="Enter new password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                          />
                        </div>

                        <div className="form-group">
                          <label htmlFor="confirm-password">Confirm New Password</label>
                          <input
                            id="confirm-password"
                            type="password"
                            className="input-control"
                            placeholder="Confirm new password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                      <button 
                        type="submit" 
                        className="btn btn-primary"
                        disabled={profileLoading}
                        style={{ height: '42px', minWidth: '150px' }}
                      >
                        {profileLoading ? 'Saving Changes...' : 'Save Settings'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Create/Edit Product Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === 'create' ? 'Configure New Product to Catalog' : 'Edit Product Details'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSubmitProduct}>
              {modalMode === 'create' ? 'Configure Product' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmitProduct}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="modal-sku">SKU Code *</label>
              <input
                id="modal-sku"
                type="text"
                className="input-control"
                placeholder="e.g. CHEM-ETH-L"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                disabled={modalMode === 'edit'}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="modal-name">Product Name *</label>
              <input
                id="modal-name"
                type="text"
                className="input-control"
                placeholder="e.g. Ethanol (99.8%)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="modal-desc">Description</label>
            <textarea
              id="modal-desc"
              className="input-control"
              placeholder="Details about chemical specifications, purity grade, storage guidelines..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ resize: 'vertical', minHeight: '80px', fontFamily: 'inherit' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="modal-dim">Dimension Group *</label>
              <select
                id="modal-dim"
                className="input-control"
                value={dimension}
                onChange={(e) => setDimension(e.target.value)}
              >
                <option value="WEIGHT">WEIGHT (g, kg)</option>
                <option value="VOLUME">VOLUME (mL, L)</option>
                <option value="COUNT">COUNT (items)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="modal-unit">Base Unit *</label>
              <select
                id="modal-unit"
                className="input-control"
                value={baseUnit}
                onChange={(e) => setBaseUnit(e.target.value)}
              >
                {dimension === 'WEIGHT' && (
                  <>
                    <option value="kg">kilograms (kg)</option>
                    <option value="g">grams (g)</option>
                  </>
                )}
                {dimension === 'VOLUME' && (
                  <>
                    <option value="L">liters (L)</option>
                    <option value="mL">milliliters (mL)</option>
                  </>
                )}
                {dimension === 'COUNT' && (
                  <option value="items">items (pcs)</option>
                )}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="modal-price">Price per Base Unit (INR) *</label>
              <input
                id="modal-price"
                type="number"
                step="any"
                className="input-control"
                placeholder="e.g. 450.00"
                value={pricePerBaseUnit}
                onChange={(e) => setPricePerBaseUnit(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="modal-stock">Initial Stock Quantity *</label>
              <input
                id="modal-stock"
                type="number"
                step="any"
                className="input-control"
                placeholder="e.g. 500"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                required
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminDashboard;
