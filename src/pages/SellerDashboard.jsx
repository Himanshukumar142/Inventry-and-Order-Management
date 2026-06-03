import React, { useEffect, useState } from 'react';
import { useAuth } from '../App.jsx';
import Navbar from '../components/Navbar.jsx';
import { 
  Search, ShoppingCart, Trash2, CheckCircle2, History, Package, Eye, EyeOff, Loader2,
  TrendingUp, Sparkles, Award, DollarSign, ArrowUpDown, Filter, HelpCircle
} from 'lucide-react';

const UNIT_GROUPS = {
  WEIGHT: ['g', 'kg'],
  VOLUME: ['mL', 'L'],
  COUNT: ['items']
};

const UNIT_CONVERSIONS = {
  'g': { 'g': 1, 'kg': 0.001 },
  'kg': { 'g': 1000, 'kg': 1 },
  'mL': { 'mL': 1, 'L': 0.001 },
  'L': { 'mL': 1000, 'L': 1 },
  'items': { 'items': 1 }
};

const SellerDashboard = () => {
  const { token, showToast } = useAuth();
  
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [dimensionFilter, setDimensionFilter] = useState('');
  const [sortKey, setSortKey] = useState('name');
  const [fastFilter, setFastFilter] = useState('ALL');

  const [cart, setCart] = useState([]);

  const [calculatorInputs, setCalculatorInputs] = useState({});

  const [expandedOrders, setExpandedOrders] = useState({});

  const loadData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const prodRes = await fetch(`/api/products?search=${search}&dimension=${dimensionFilter}`, { headers });
      const prodData = await prodRes.json();
      if (prodRes.ok) {
        setProducts(prodData.products);
        
        const defaultInputs = {};
        prodData.products.forEach((p) => {
          defaultInputs[p.id] = { quantity: '', unit: p.baseUnit };
        });
        setCalculatorInputs(prev => ({ ...defaultInputs, ...prev }));
      }

      const orderRes = await fetch('/api/orders', { headers });
      const orderData = await orderRes.json();
      if (orderRes.ok) setOrders(orderData.orders);
    } catch (err) {
      showToast('Error loading page details.', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, [token, search, dimensionFilter]);

  const handleCalcQuantityChange = (productId, val) => {
    setCalculatorInputs(prev => ({
      ...prev,
      [productId]: { ...prev[productId], quantity: val }
    }));
  };

  const handleCalcUnitChange = (productId, val) => {
    setCalculatorInputs(prev => ({
      ...prev,
      [productId]: { ...prev[productId], unit: val }
    }));
  };

  const calculateCardDetails = (product) => {
    const input = calculatorInputs[product.id] || { quantity: '', unit: product.baseUnit };
    const quantity = parseFloat(input.quantity);
    const unit = input.unit;

    if (isNaN(quantity) || quantity <= 0) {
      return {
        baseQuantity: 0,
        pricePerOrderedUnit: 0,
        itemTotalPrice: 0,
        isStockAvailable: true,
        stockPercentUsed: 0,
        error: ''
      };
    }

    const convRateToBase = UNIT_CONVERSIONS[unit][product.baseUnit];
    const baseQuantity = quantity * convRateToBase;

    const availableStock = parseFloat(product.stockQuantity);
    const isStockAvailable = baseQuantity <= availableStock;

    const pricePerBase = parseFloat(product.pricePerBaseUnit);
    const pricePerOrderedUnit = pricePerBase * convRateToBase;

    const itemTotalPrice = quantity * pricePerOrderedUnit;
    const stockPercentUsed = availableStock > 0 ? Math.min(Math.round((baseQuantity / availableStock) * 100), 100) : 0;

    return {
      baseQuantity,
      pricePerOrderedUnit,
      itemTotalPrice,
      isStockAvailable,
      stockPercentUsed,
      error: !isStockAvailable 
        ? `Limit Exceeded: Max stock is ${availableStock.toString()} ${product.baseUnit}` 
        : ''
    };
  };

  const handleAddToCart = (product) => {
    const input = calculatorInputs[product.id];
    if (!input || !input.quantity || parseFloat(input.quantity) <= 0) {
      showToast('Please enter a valid quantity.', 'error');
      return;
    }

    const { baseQuantity, pricePerOrderedUnit, itemTotalPrice, isStockAvailable, error } = calculateCardDetails(product);

    if (!isStockAvailable) {
      showToast(error, 'error');
      return;
    }

    const newItem = {
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      orderedQuantity: parseFloat(input.quantity),
      orderedUnit: input.unit,
      baseQuantity,
      pricePerOrderedUnit,
      itemTotalPrice,
      baseUnit: product.baseUnit
    };

    setCart(prev => {
      const filtered = prev.filter(item => item.productId !== product.id);
      return [...filtered, newItem];
    });

    showToast(`Added ${input.quantity} ${input.unit} of ${product.name} to order list.`, 'success');
    
    setCalculatorInputs(prev => ({
      ...prev,
      [product.id]: { ...prev[product.id], quantity: '' }
    }));
  };

  const handleRemoveFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.productId !== productId));
    showToast('Item removed from order list.', 'success');
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    setLoading(true);
    try {
      const itemsPayload = cart.map(item => ({
        productId: item.productId,
        orderedQuantity: item.orderedQuantity,
        orderedUnit: item.orderedUnit
      }));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ items: itemsPayload })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to place order.');
      }

      showToast('Quotation/Order submitted successfully!', 'success');
      setCart([]);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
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
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return num.toString();
  };

  const getCompatibleUnits = (baseUnit) => {
    if (UNIT_GROUPS.WEIGHT.includes(baseUnit)) return UNIT_GROUPS.WEIGHT;
    if (UNIT_GROUPS.VOLUME.includes(baseUnit)) return UNIT_GROUPS.VOLUME;
    return UNIT_GROUPS.COUNT;
  };

  // Seller Agent KPI Stats
  const pendingQuotesCount = orders.filter(o => o.status === 'PENDING').length;
  const approvedRevenueSum = orders.filter(o => o.status === 'APPROVED').reduce((sum, o) => sum + parseFloat(o.totalPrice), 0);
  const commissionEstimate = approvedRevenueSum * 0.02; 
  const completedQuotesCount = orders.filter(o => o.status === 'APPROVED').length;

  // Sorting and Fast-filtering products
  const getSortedProducts = () => {
    let list = [...products];

    if (fastFilter === 'LOW') {
      const lowStockThresholds = { kg: 200, g: 10000, L: 300, mL: 15000, items: 30 };
      list = list.filter(p => {
        const stock = parseFloat(p.stockQuantity);
        const limit = lowStockThresholds[p.baseUnit] || 50;
        return stock < limit;
      });
    } else if (fastFilter === 'VOLUME') {
      list = list.filter(p => p.dimension === 'VOLUME');
    } else if (fastFilter === 'WEIGHT') {
      list = list.filter(p => p.dimension === 'WEIGHT');
    }

    list.sort((a, b) => {
      if (sortKey === 'name') {
        return a.name.localeCompare(b.name);
      } else if (sortKey === 'price_asc') {
        return parseFloat(a.pricePerBaseUnit) - parseFloat(b.pricePerBaseUnit);
      } else if (sortKey === 'price_desc') {
        return parseFloat(b.pricePerBaseUnit) - parseFloat(a.pricePerBaseUnit);
      } else if (sortKey === 'stock_desc') {
        return parseFloat(b.stockQuantity) - parseFloat(a.stockQuantity);
      }
      return 0;
    });

    return list;
  };

  const sortedProducts = getSortedProducts();
  const cartTotal = cart.reduce((sum, item) => sum + item.itemTotalPrice, 0);

  return (
    <div className="app-container">
      <Navbar />

      <main className="main-content">
        <div className="dashboard-header" style={{ marginBottom: '1.5rem' }}>
          <div className="dashboard-title-group">
            <h2>Seller Agent Command Center</h2>
            <p>Browse chemistry inventory, perform conversions on-the-fly, and place quotations.</p>
          </div>
        </div>

        {/* Seller Agent KPI Panel */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '3px solid var(--accent-primary)' }}>
            <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)' }}>
              <ShoppingCart size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Draft Cart Total</div>
              <h3 style={{ fontSize: '1.35rem', color: 'var(--text-primary)' }}>{formatINR(cartTotal)}</h3>
            </div>
          </div>

          <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '3px solid var(--accent-warning)' }}>
            <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-warning)' }}>
              <History size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>My Pending Quotes</div>
              <h3 style={{ fontSize: '1.35rem' }}>{pendingQuotesCount} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>proposals</span></h3>
            </div>
          </div>

          <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '3px solid var(--accent-success)' }}>
            <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-success)' }}>
              <TrendingUp size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>My Approved Revenue</div>
              <h3 style={{ fontSize: '1.35rem', color: 'var(--accent-success)' }}>{formatINR(approvedRevenueSum)}</h3>
            </div>
          </div>

          <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', borderLeft: '3px solid var(--accent-secondary)' }}>
            <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent-secondary)' }}>
              <Award size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Commission Est. (2%)</div>
              <h3 style={{ fontSize: '1.35rem', color: 'var(--accent-secondary)' }}>{formatINR(commissionEstimate)}</h3>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <div>
            <div className="search-filter-row" style={{ marginBottom: '1rem' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search 
                  size={16} 
                  style={{ 
                    position: 'absolute', 
                    left: '12px', 
                    top: '50%', 
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)' 
                  }} 
                />
                <input
                  type="text"
                  className="input-control"
                  placeholder="Search by product name or SKU..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ paddingLeft: '2.5rem', width: '100%', height: '42px' }}
                />
              </div>

              <select
                className="input-control"
                value={dimensionFilter}
                onChange={(e) => setDimensionFilter(e.target.value)}
                style={{ width: '150px', height: '42px' }}
              >
                <option value="">All Dimensions</option>
                <option value="WEIGHT">WEIGHT</option>
                <option value="VOLUME">VOLUME</option>
                <option value="COUNT">COUNT</option>
              </select>

              <select
                className="input-control"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value)}
                style={{ width: '150px', height: '42px' }}
              >
                <option value="name">Sort by Name</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="stock_desc">Stock: High to Low</option>
              </select>
            </div>

            {/* Fast Filters Row */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
              <button 
                className="btn" 
                style={{ 
                  padding: '0.35rem 0.75rem', 
                  fontSize: '0.75rem', 
                  borderRadius: '20px', 
                  backgroundColor: fastFilter === 'ALL' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.04)',
                  color: 'white',
                  border: fastFilter === 'ALL' ? 'none' : '1px solid var(--border-color)',
                  height: '28px'
                }}
                onClick={() => setFastFilter('ALL')}
              >
                All Products
              </button>
              <button 
                className="btn" 
                style={{ 
                  padding: '0.35rem 0.75rem', 
                  fontSize: '0.75rem', 
                  borderRadius: '20px', 
                  backgroundColor: fastFilter === 'LOW' ? 'var(--accent-warning)' : 'rgba(255,255,255,0.04)',
                  color: 'white',
                  border: fastFilter === 'LOW' ? 'none' : '1px solid var(--border-color)',
                  height: '28px'
                }}
                onClick={() => setFastFilter('LOW')}
              >
                ⚠️ Low Stock Alerts
              </button>
              <button 
                className="btn" 
                style={{ 
                  padding: '0.35rem 0.75rem', 
                  fontSize: '0.75rem', 
                  borderRadius: '20px', 
                  backgroundColor: fastFilter === 'VOLUME' ? 'var(--accent-secondary)' : 'rgba(255,255,255,0.04)',
                  color: 'white',
                  border: fastFilter === 'VOLUME' ? 'none' : '1px solid var(--border-color)',
                  height: '28px'
                }}
                onClick={() => setFastFilter('VOLUME')}
              >
                💧 Liquids / Volume
              </button>
              <button 
                className="btn" 
                style={{ 
                  padding: '0.35rem 0.75rem', 
                  fontSize: '0.75rem', 
                  borderRadius: '20px', 
                  backgroundColor: fastFilter === 'WEIGHT' ? 'var(--accent-success)' : 'rgba(255,255,255,0.04)',
                  color: 'white',
                  border: fastFilter === 'WEIGHT' ? 'none' : '1px solid var(--border-color)',
                  height: '28px'
                }}
                onClick={() => setFastFilter('WEIGHT')}
              >
                ⚖️ Solids / Weight
              </button>
            </div>

            <div className="product-grid">
              {sortedProducts.length === 0 ? (
                <div style={{ gridColumn: 'span 2', textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>
                  No matching products found in inventory.
                </div>
              ) : (
                sortedProducts.map((p) => {
                  const input = calculatorInputs[p.id] || { quantity: '', unit: p.baseUnit };
                  const calc = calculateCardDetails(p);
                  const isStockOut = parseFloat(p.stockQuantity) <= 0;

                  return (
                    <div key={p.id} className="card product-card">
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <span className="product-sku">{p.sku}</span>
                          <span className="badge badge-dimension">{p.dimension}</span>
                        </div>
                        <h4 style={{ margin: '0.25rem 0', fontSize: '1.1rem' }}>{p.name}</h4>
                        <p className="product-desc">{p.description}</p>
                        
                        <div className="product-price-tag">
                          {formatINR(p.pricePerBaseUnit)}
                          <span className="product-pricing-details">per {p.baseUnit} (Base Rate)</span>
                        </div>

                        <div style={{ fontSize: '0.85rem', marginBottom: '1.25rem', color: 'var(--text-secondary)' }}>
                          Available Stock: <strong style={{ color: isStockOut ? 'var(--accent-danger)' : 'var(--accent-success)' }}>
                            {formatQuantity(p.stockQuantity)} {p.baseUnit}
                          </strong>
                        </div>
                      </div>

                      <div className="order-setup-box">
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                          Real-time Unit Calculator
                        </div>
                        
                        <div className="calc-row">
                          <input
                            type="number"
                            step="any"
                            placeholder="Enter Quantity"
                            className="input-control"
                            value={input.quantity}
                            onChange={(e) => handleCalcQuantityChange(p.id, e.target.value)}
                            disabled={isStockOut}
                            style={{ height: '35px', fontSize: '0.85rem' }}
                          />
                          <select
                            className="input-control"
                            value={input.unit}
                            onChange={(e) => handleCalcUnitChange(p.id, e.target.value)}
                            disabled={isStockOut}
                            style={{ height: '35px', fontSize: '0.85rem' }}
                          >
                            {getCompatibleUnits(p.baseUnit).map(u => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>

                        {parseFloat(input.quantity) > 0 && (
                          <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                            {calc.error ? (
                              <span style={{ color: 'var(--accent-danger)', fontSize: '0.75rem', fontWeight: 600 }}>
                                {calc.error}
                              </span>
                            ) : (
                              <>
                                <div className="calc-price-display">
                                  <span>Converted:</span>
                                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {formatQuantity(calc.baseQuantity)} {p.baseUnit}
                                  </span>
                                </div>
                                <div className="calc-price-display">
                                  <span>Rate:</span>
                                  <span>{formatINR(calc.pricePerOrderedUnit)} / {input.unit}</span>
                                </div>
                                <div className="calc-price-display" style={{ borderTop: '1px dashed rgba(255,255,255,0.05)', paddingTop: '0.25rem', marginTop: '0.25rem' }}>
                                  <span>Calculated Cost:</span>
                                  <span className="calc-price-value">{formatINR(calc.itemTotalPrice)}</span>
                                </div>

                                {/* Visual Stock Reserve occupancy bar */}
                                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                                    <span>Stock reserve demand:</span>
                                    <span>{calc.stockPercentUsed}%</span>
                                  </div>
                                  <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                                    <div style={{ 
                                      width: `${calc.stockPercentUsed}%`, 
                                      height: '100%', 
                                      backgroundColor: calc.stockPercentUsed > 80 ? 'var(--accent-danger)' : calc.stockPercentUsed > 40 ? 'var(--accent-warning)' : 'var(--accent-primary)',
                                      transition: 'width 0.3s ease'
                                    }} />
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        <button
                          className="btn btn-primary"
                          style={{ width: '100%', marginTop: '0.75rem', height: '35px', fontSize: '0.85rem' }}
                          onClick={() => handleAddToCart(p)}
                          disabled={isStockOut || !calc.isStockAvailable || !input.quantity || parseFloat(input.quantity) <= 0}
                        >
                          {isStockOut ? 'Out of Stock' : 'Add to Order'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ShoppingCart size={20} style={{ color: 'var(--accent-primary)' }} />
                  <h3>New Order Proposal</h3>
                </div>
                <span className="nav-role-badge seller" style={{ textTransform: 'none' }}>
                  {cart.length} items
                </span>
              </div>

              {cart.length === 0 ? (
                <div className="cart-empty">
                  <Package size={36} style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }} />
                  <p>Your order proposal is empty.</p>
                  <p style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>Add chemical products from the catalog to build a quotation.</p>
                </div>
              ) : (
                <div>
                  <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
                    {cart.map((item) => (
                      <div key={item.productId} className="cart-item">
                        <div className="cart-item-info">
                          <span className="cart-item-name">{item.productName}</span>
                          <span className="cart-item-qty">
                            Quantity: <strong>{item.orderedQuantity} {item.orderedUnit}</strong> 
                            {item.orderedUnit !== item.baseUnit && ` (≈ ${formatQuantity(item.baseQuantity)} ${item.baseUnit})`}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Rate: {formatINR(item.pricePerOrderedUnit)} / {item.orderedUnit}
                          </span>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span className="cart-item-price">{formatINR(item.itemTotalPrice)}</span>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.3rem', color: 'var(--accent-danger)', borderColor: 'rgba(239, 68, 68, 0.1)' }}
                            onClick={() => handleRemoveFromCart(item.productId)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="cart-total-section">
                    <span>Order Value (INR):</span>
                    <span style={{ color: 'var(--accent-success)', fontSize: '1.25rem' }}>{formatINR(cartTotal)}</span>
                  </div>

                  <button
                    className="btn btn-success"
                    style={{ width: '100%', height: '42px' }}
                    onClick={handleCheckout}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        <span>Submitting Quotation...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        <span>Submit Quotation Order</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <History size={20} style={{ color: 'var(--accent-secondary)' }} />
                  <h3>Your Quotation History</h3>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '400px', overflowY: 'auto' }}>
                {orders.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                    No historical orders found.
                  </div>
                ) : (
                  orders.map((o) => {
                    let dotClass = 'success';
                    if (o.status === 'PENDING') dotClass = 'warning';
                    else if (o.status === 'REJECTED') dotClass = 'danger';

                    return (
                      <div key={o.id} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'rgba(0,0,0,0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            ID: <span style={{ fontFamily: 'monospace' }}>{o.id.substring(0, 8)}...</span>
                          </span>
                          <span className={`badge badge-${o.status.toLowerCase()}`} style={{ fontSize: '0.65rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <span className={`pulse-dot ${dotClass}`}></span>
                            {o.status}
                          </span>
                        </div>

                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          Date: {new Date(o.createdAt).toLocaleString('en-IN')}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                            Value: <span style={{ color: 'var(--accent-success)' }}>{formatINR(o.totalPrice)}</span>
                          </span>
                          
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}
                            onClick={() => setExpandedOrders(prev => ({ ...prev, [o.id]: !prev[o.id] }))}
                          >
                            {expandedOrders[o.id] ? <EyeOff size={10} /> : <Eye size={10} />}
                            <span>{expandedOrders[o.id] ? 'Hide' : 'Items'}</span>
                          </button>
                        </div>

                        {expandedOrders[o.id] && (
                          <div style={{ 
                            marginTop: '0.5rem', 
                            paddingTop: '0.5rem', 
                            borderTop: '1px dashed var(--border-color)',
                            fontSize: '0.75rem',
                            color: 'var(--text-secondary)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.4rem'
                          }}>
                            {o.items.map(item => {
                              const orderedUnit = item.orderedUnit;
                              const baseUnit = item.product?.baseUnit || item.orderedUnit;
                              const conversionMap = {
                                g: { g: 1, kg: 0.001 },
                                kg: { g: 1000, kg: 1 },
                                mL: { mL: 1, L: 0.001 },
                                L: { mL: 1000, L: 1 },
                                items: { items: 1 }
                              };
                              const multiplier = conversionMap[orderedUnit]?.[baseUnit] || 1;

                              return (
                                <div key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.3rem' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    <span>{item.product.name}</span>
                                    <span>{formatINR(item.itemTotalPrice)}</span>
                                  </div>
                                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '0.15rem' }}>
                                    Formula: {formatQuantity(item.orderedQuantity)} {orderedUnit} × {formatINR(item.pricePerOrderedUnit)}/{orderedUnit}
                                    {orderedUnit !== baseUnit && ` (converted from ${baseUnit} rate)`}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
};

export default SellerDashboard;
