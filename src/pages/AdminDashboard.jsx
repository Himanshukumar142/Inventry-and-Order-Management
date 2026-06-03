import React, { useEffect, useState } from 'react';
import { useAuth } from '../App.jsx';
import Navbar from '../components/Navbar.jsx';
import Modal from '../components/Modal.jsx';
import { 
  Plus, Edit2, Trash2, Eye, EyeOff, Check, X, Package, ShoppingBag, Clipboard 
} from 'lucide-react';

const AdminDashboard = () => {
  const { token, showToast } = useAuth();
  
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  
  const [expandedOrders, setExpandedOrders] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [currentProductId, setCurrentProductId] = useState(null);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [dimension, setDimension] = useState('WEIGHT');
  const [baseUnit, setBaseUnit] = useState('kg');
  const [pricePerBaseUnit, setPricePerBaseUnit] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');

  useEffect(() => {
    if (dimension === 'WEIGHT') {
      setBaseUnit('kg');
    } else if (dimension === 'VOLUME') {
      setBaseUnit('L');
    } else {
      setBaseUnit('items');
    }
  }, [dimension]);

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const prodRes = await fetch('/api/products', { headers });
      const prodData = await prodRes.json();
      if (prodRes.ok) setProducts(prodData.products);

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

  return (
    <div className="app-container">
      <Navbar />
      
      <main className="main-content">
        <div className="dashboard-header">
          <div className="dashboard-title-group">
            <h2>Administration Panel</h2>
            <p>Configure chemical base units, manage products, and audit incoming quotations.</p>
          </div>
          
          <button className="btn btn-primary" onClick={handleOpenCreateModal}>
            <Plus size={18} />
            <span>Add Product</span>
          </button>
        </div>

        <div className="dashboard-grid">
          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Package size={20} style={{ color: 'var(--accent-primary)' }} />
                <h3>Product Inventory Catalog</h3>
              </div>
              <span className="nav-role-badge seller" style={{ textTransform: 'none' }}>
                {products.length} Products configured
              </span>
            </div>
            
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
                        No products found in the catalog. Click "Add Product" to create one.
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

          <div className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingBag size={20} style={{ color: 'var(--accent-secondary)' }} />
                <h3>Quotations & Orders Audit</h3>
              </div>
              <span className="nav-role-badge admin" style={{ textTransform: 'none' }}>
                {orders.length} Total
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {orders.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                  No quotations or orders placed yet.
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="card" style={{ padding: '1rem', backgroundColor: 'rgba(15, 23, 42, 0.3)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Placed by <strong>{o.user.name}</strong> ({o.user.email})
                        </span>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          {new Date(o.createdAt).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <span className={`badge badge-${o.status.toLowerCase()}`}>
                        {o.status}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                        Total Value: <span style={{ color: 'var(--accent-success)' }}>{formatINR(o.totalPrice)}</span>
                      </span>
                      
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          className="btn btn-secondary" 
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                          onClick={() => toggleOrderExpand(o.id)}
                        >
                          {expandedOrders[o.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                          <span>{expandedOrders[o.id] ? 'Hide Details' : 'Verify Rates'}</span>
                        </button>

                        {o.status === 'PENDING' && (
                          <>
                            <button 
                              className="btn btn-success" 
                              style={{ padding: '0.35rem', borderRadius: '6px' }}
                              onClick={() => handleProcessOrder(o.id, 'APPROVED')}
                              title="Approve & Lock Quotation"
                            >
                              <Check size={14} />
                            </button>
                            <button 
                              className="btn btn-danger" 
                              style={{ padding: '0.35rem', borderRadius: '6px' }}
                              onClick={() => handleProcessOrder(o.id, 'REJECTED')}
                              title="Reject Order (Auto-Restock)"
                            >
                              <X size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {expandedOrders[o.id] && (
                      <div className="order-details-drawer">
                        <div style={{ fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Clipboard size={12} />
                          <span>Conversion and Rate calculations breakdown:</span>
                        </div>
                        <table>
                          <thead>
                            <tr>
                              <th>Product</th>
                              <th>Ordered Qty</th>
                              <th>Internal Base Qty</th>
                              <th>Ordered Rate</th>
                              <th>Line Cost</th>
                            </tr>
                          </thead>
                          <tbody>
                            {o.items.map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <div>{item.product.name}</div>
                                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                    Base Price: {formatINR(item.product.pricePerBaseUnit)}/{item.product.baseUnit}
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
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={modalMode === 'create' ? 'Add New Product to Catalog' : 'Edit Product Details'}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSubmitProduct}>
                {modalMode === 'create' ? 'Add Product' : 'Save Changes'}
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
      </main>
    </div>
  );
};

export default AdminDashboard;
