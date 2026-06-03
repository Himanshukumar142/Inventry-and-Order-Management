import React, { useEffect, useState } from 'react';
import { useAuth } from '../App.jsx';
import Navbar from '../components/Navbar.jsx';
import Modal from '../components/Modal.jsx';
import { 
  Plus, Edit2, Trash2, Eye, EyeOff, Check, X, Package, ShoppingBag, Clipboard, 
  User, Lock, ShieldAlert, Award, FolderHeart, Landmark, CheckSquare, Settings,
  Activity, TrendingUp, HelpCircle, Truck, Info, RefreshCw,
  Search, Filter, ArrowUpDown, Download, Brain, Cpu, Terminal
} from 'lucide-react';

const AdminDashboard = () => {
  const { token, user, login, showToast } = useAuth();
  
  // Tab control state: 'overview', 'inventory', 'orders', 'profile'
  const [activeTab, setActiveTab] = useState('overview');
  
  // Data State
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [restockLoading, setRestockLoading] = useState({});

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

  // Advanced Inventory search & sorting
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryDimension, setInventoryDimension] = useState('ALL');
  const [inventoryStockStatus, setInventoryStockStatus] = useState('ALL');
  const [sortColumn, setSortColumn] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');

  // AI Stock Optimization Simulator
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationProgress, setSimulationProgress] = useState(0);
  const [simulationComplete, setSimulationComplete] = useState(false);
  const [simulatedAlerts, setSimulatedAlerts] = useState([]);

  // Terminal log search
  const [terminalSearch, setTerminalSearch] = useState('');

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

  // One-click quick restock handler
  const handleQuickRestock = async (product, restockAmt = 500) => {
    setRestockLoading(prev => ({ ...prev, [product.id]: true }));
    const currentStock = parseFloat(product.stockQuantity);
    const newStock = currentStock + restockAmt;

    const payload = {
      sku: product.sku,
      name: product.name,
      description: product.description,
      dimension: product.dimension,
      baseUnit: product.baseUnit,
      pricePerBaseUnit: parseFloat(product.pricePerBaseUnit),
      stockQuantity: newStock
    };

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to restock product.');
      }

      showToast(`Quick Restocked +${restockAmt} ${product.baseUnit} for ${product.name}!`, 'success');
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRestockLoading(prev => ({ ...prev, [product.id]: false }));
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

  // Helpers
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

  // KPI Calculations
  const totalCatalogItems = products.length;
  const outOfStockCount = products.filter(p => parseFloat(p.stockQuantity) <= 0).length;
  const pendingOrdersCount = orders.filter(o => o.status === 'PENDING').length;
  const totalApprovedSales = orders
    .filter(o => o.status === 'APPROVED')
    .reduce((sum, o) => sum + parseFloat(o.totalPrice), 0);

  // Warehouse Max Capacity guidelines for gauges (simulated limits)
  const MAX_CAPACITY = {
    L: 2000,
    mL: 100000,
    kg: 1000,
    g: 50000,
    items: 300
  };

  const getCapacityPercent = (quantity, unit) => {
    const limit = MAX_CAPACITY[unit] || 1000;
    const percent = (parseFloat(quantity) / limit) * 100;
    return Math.min(Math.round(percent), 100);
  };

  // Warehouse aggregate capacities calculations
  const getWarehouseOccupancy = () => {
    let totalWeightKg = 0;
    let totalVolumeL = 0;
    let totalCountItems = 0;

    products.forEach(p => {
      const qty = parseFloat(p.stockQuantity) || 0;
      if (p.dimension === 'WEIGHT') {
        if (p.baseUnit === 'kg') {
          totalWeightKg += qty;
        } else if (p.baseUnit === 'g') {
          totalWeightKg += qty * 0.001;
        }
      } else if (p.dimension === 'VOLUME') {
        if (p.baseUnit === 'L') {
          totalVolumeL += qty;
        } else if (p.baseUnit === 'mL') {
          totalVolumeL += qty * 0.001;
        }
      } else if (p.dimension === 'COUNT') {
        totalCountItems += qty;
      }
    });

    const weightPct = Math.min(Math.round((totalWeightKg / 1000) * 100), 100);
    const volumePct = Math.min(Math.round((totalVolumeL / 2000) * 100), 100);
    const countPct = Math.min(Math.round((totalCountItems / 500) * 100), 100);

    return {
      weightKg: totalWeightKg,
      weightPct,
      volumeL: totalVolumeL,
      volumePct,
      countItems: totalCountItems,
      countPct
    };
  };

  const occupancy = getWarehouseOccupancy();

  // Get low stock items based on dimension thresholds
  const lowStockThresholds = { kg: 200, g: 10000, L: 300, mL: 15000, items: 30 };
  const lowStockProducts = products.filter(p => {
    const stock = parseFloat(p.stockQuantity);
    const limit = lowStockThresholds[p.baseUnit] || 50;
    return stock < limit;
  });

  // Dynamic SVG Trend Chart generator based on database APPROVED orders
  const getTrendData = () => {
    const approved = orders
      .filter(o => o.status === 'APPROVED')
      .map(o => ({
        id: o.id,
        time: new Date(o.createdAt),
        value: parseFloat(o.totalPrice) || 0,
        agent: o.user?.name || 'Seller Agent'
      }))
      .sort((a, b) => a.time - b.time);

    if (approved.length === 0) return null;

    // Calculate running cumulative total
    let runningTotal = 0;
    const points = approved.map(o => {
      runningTotal += o.value;
      return {
        time: o.time,
        total: runningTotal,
        val: o.value,
        agent: o.agent
      };
    });

    // SVG Canvas box (Width: 400, Height: 150)
    const paddingLeft = 50;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 25;
    const chartWidth = 400 - paddingLeft - paddingRight;
    const chartHeight = 150 - paddingTop - paddingBottom;

    const maxTotal = runningTotal || 1000;
    const tMin = points[0].time.getTime();
    const tMax = points[points.length - 1].time.getTime();
    const timeRange = tMax - tMin;

    const coords = points.map((p, idx) => {
      let x;
      if (points.length === 1) {
        x = paddingLeft + chartWidth / 2;
      } else if (timeRange === 0) {
        x = paddingLeft + (idx / (points.length - 1)) * chartWidth;
      } else {
        x = paddingLeft + ((p.time.getTime() - tMin) / timeRange) * chartWidth;
      }
      const y = (150 - paddingBottom) - (p.total / maxTotal) * chartHeight;
      return { x, y, ...p };
    });

    let linePath = '';
    let areaPath = '';
    if (coords.length > 0) {
      if (coords.length === 1) {
        const pt = coords[0];
        linePath = `M ${paddingLeft} ${pt.y} L ${paddingLeft + chartWidth} ${pt.y}`;
        areaPath = `M ${paddingLeft} ${150 - paddingBottom} L ${paddingLeft} ${pt.y} L ${paddingLeft + chartWidth} ${pt.y} L ${paddingLeft + chartWidth} ${150 - paddingBottom} Z`;
      } else {
        linePath = `M ${coords[0].x} ${coords[0].y}`;
        coords.slice(1).forEach(c => {
          linePath += ` L ${c.x} ${c.y}`;
        });

        areaPath = `M ${coords[0].x} ${150 - paddingBottom}`;
        coords.forEach(c => {
          areaPath += ` L ${c.x} ${c.y}`;
        });
        areaPath += ` L ${coords[coords.length - 1].x} ${150 - paddingBottom} Z`;
      }
    }

    return {
      coords,
      linePath,
      areaPath,
      maxTotal,
      tMin,
      tMax
    };
  };

  const trend = getTrendData();

  // Run AI Stock Optimization & Prediction Engine simulation
  const runStockSimulation = () => {
    setIsSimulating(true);
    setSimulationProgress(0);
    setSimulationComplete(false);
    
    // Animate loading simulation bar
    const interval = setInterval(() => {
      setSimulationProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsSimulating(false);
          setSimulationComplete(true);
          
          // Generate recommendations dynamically from actual current products and orders
          const recommendations = products.map(p => {
            const qty = parseFloat(p.stockQuantity) || 0;
            const unit = p.baseUnit;
            let status = 'HEALTHY';
            let message = `Stock level is safe at ${qty} ${unit}. Demand forecast is normal.`;
            let urgency = 'low';
            
            const limit = lowStockThresholds[unit] || 50;
            
            // Count pending requested quantities
            let blockedQty = 0;
            let blockedOrdersCount = 0;
            orders.filter(o => o.status === 'PENDING').forEach(o => {
              o.items.forEach(item => {
                if (item.productId === p.id) {
                  blockedQty += parseFloat(item.baseQuantity) || 0;
                  blockedOrdersCount++;
                }
              });
            });

            if (qty <= 0) {
              status = 'CRITICAL';
              urgency = 'high';
              if (blockedOrdersCount > 0) {
                message = `OUT OF STOCK. Blocks ${blockedOrdersCount} pending orders (${blockedQty} ${unit} requested). Action: Restock immediately!`;
              } else {
                message = `OUT OF STOCK. No safety reserve remaining in warehouse. Action: Quick Stock +${limit * 2} ${unit}.`;
              }
            } else if (qty < limit) {
              status = 'WARNING';
              urgency = 'medium';
              if (blockedOrdersCount > 0) {
                message = `LOW STOCK (${qty} ${unit}). Blocks ${blockedOrdersCount} pending orders. Restock required.`;
              } else {
                message = `LOW STOCK (${qty} ${unit}). Below safety margin of ${limit} ${unit}. Action: Refill.`;
              }
            } else if (blockedQty > qty) {
              status = 'CRITICAL';
              urgency = 'high';
              message = `STOCK DEFICIT. Current stock (${qty} ${unit}) is less than pending order requirements of ${blockedQty} ${unit}.`;
            }
            
            return {
              id: p.id,
              name: p.name,
              status,
              urgency,
              message
            };
          });
          
          setSimulatedAlerts(recommendations);
          showToast('AI Stock Optimization successfully completed!', 'success');
          return 100;
        }
        return prev + 20;
      });
    }, 150);
  };

  // Timeline Logs audit trail setup (constructed dynamically from orders and products)
  const auditLogs = [];
  orders.forEach(o => {
    auditLogs.push({
      time: new Date(o.createdAt),
      type: o.status === 'PENDING' ? 'proposal_submit' : o.status === 'APPROVED' ? 'proposal_approved' : 'proposal_rejected',
      text: `Order proposal ${o.status.toLowerCase()} for value ${formatINR(o.totalPrice)}`,
      user: o.user?.name || 'Seller Agent'
    });
  });
  products.forEach(p => {
    auditLogs.push({
      time: new Date(p.createdAt),
      type: 'product_create',
      text: `Product '${p.name}' configured with SKU ${p.sku}`,
      user: 'Administrator'
    });
  });
  auditLogs.sort((a, b) => b.time - a.time);

  // Sorting Handler
  const handleSort = (col) => {
    if (sortColumn === col) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(col);
      setSortDirection('asc');
    }
  };

  // Filter Catalog Products
  const filteredProducts = products.filter(p => {
    const queryStr = inventorySearch.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(queryStr) || 
                          p.sku.toLowerCase().includes(queryStr) || 
                          (p.description && p.description.toLowerCase().includes(queryStr));
    
    const matchesDimension = inventoryDimension === 'ALL' || p.dimension === inventoryDimension;
    
    const stock = parseFloat(p.stockQuantity) || 0;
    const limit = lowStockThresholds[p.baseUnit] || 50;
    let matchesStock = true;
    if (inventoryStockStatus === 'OUT') {
      matchesStock = stock <= 0;
    } else if (inventoryStockStatus === 'LOW') {
      matchesStock = stock > 0 && stock < limit;
    } else if (inventoryStockStatus === 'OK') {
      matchesStock = stock >= limit;
    }

    return matchesSearch && matchesDimension && matchesStock;
  });

  // Sort Catalog Products
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let valA, valB;
    if (sortColumn === 'name') {
      valA = a.name.toLowerCase();
      valB = b.name.toLowerCase();
    } else if (sortColumn === 'sku') {
      valA = a.sku.toLowerCase();
      valB = b.sku.toLowerCase();
    } else if (sortColumn === 'price') {
      valA = parseFloat(a.pricePerBaseUnit) || 0;
      valB = parseFloat(b.pricePerBaseUnit) || 0;
    } else if (sortColumn === 'stock') {
      valA = parseFloat(a.stockQuantity) || 0;
      valB = parseFloat(b.stockQuantity) || 0;
    }

    if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  // Terminal auditor log export
  const handleExportLogsCSV = (logsToExport) => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Timestamp,Log Type,Audit Description,User Agent\n";
    
    logsToExport.forEach(log => {
      const row = `"${log.time.toISOString()}","${log.type}","${log.text.replace(/"/g, '""')}","${log.user}"`;
      csvContent += row + "\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `auditor_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Audit logs exported to CSV!", "success");
  };

  return (
    <div className="app-container">
      <Navbar />
      
      {/* Sidebar and Grid Wrapper */}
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
              Control Console
            </div>
            
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button 
                onClick={() => setActiveTab('overview')}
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
                  backgroundColor: activeTab === 'overview' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  color: activeTab === 'overview' ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}
              >
                <Activity size={18} style={{ color: activeTab === 'overview' ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
                <span>Overview Console</span>
              </button>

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
            System Status: <br />
            <strong style={{ color: 'var(--accent-success)', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.15rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent-success)', display: 'inline-block' }}></span>
              Connected to Neon
            </strong>
          </div>
        </aside>

        {/* Main Content Area */}
        <main style={{ flex: 1, padding: '2rem 3rem', overflowY: 'auto' }}>
          
          {/* TAB 0: OVERVIEW CONSOLE (NEW & UNIQUE) */}
          {activeTab === 'overview' && (
            <div>
              {/* Header */}
              <div className="dashboard-header" style={{ marginBottom: '1.5rem' }}>
                <div className="dashboard-title-group">
                  <h2>Overview Command Center</h2>
                  <p>Real-time storage status, sales analytics, and catalog health timeline.</p>
                </div>
              </div>

              {/* KPI Cards */}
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
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Low & Out of Stock</div>
                    <h3 style={{ fontSize: '1.5rem', color: lowStockProducts.length > 0 ? 'var(--accent-warning)' : 'var(--text-primary)' }}>
                      {lowStockProducts.length} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>items</span>
                    </h3>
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
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Approved Revenue</div>
                    <h3 style={{ fontSize: '1.25rem', color: 'var(--accent-success)' }}>{formatINR(totalApprovedSales)}</h3>
                  </div>
                </div>
              </div>

              {/* Row 2: Warehouse capacity gauges & AI Optimizer Predictor */}
              <div className="dashboard-grid" style={{ marginBottom: '2rem' }}>
                
                {/* Left: Capacity gauges */}
                <div className="card">
                  <div className="card-header" style={{ marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Activity size={18} style={{ color: 'var(--accent-primary)' }} />
                      <h3>Warehouse Capacity Monitor</h3>
                    </div>
                  </div>

                  {/* Aggregate Dials Section */}
                  <div className="capacity-gauge-grid">
                    <div className="capacity-gauge-card">
                      <div className="capacity-gauge-title">Weight capacity</div>
                      <div className="capacity-gauge-value" style={{ color: occupancy.weightPct > 80 ? 'var(--accent-danger)' : occupancy.weightPct > 50 ? 'var(--accent-warning)' : 'var(--accent-success)' }}>
                        {occupancy.weightKg.toFixed(2)} / 1000.00 kg
                      </div>
                      <div className="capacity-gauge-bar">
                        <div className="capacity-gauge-bar-fill" style={{ width: `${occupancy.weightPct}%`, backgroundColor: occupancy.weightPct > 80 ? 'var(--accent-danger)' : occupancy.weightPct > 50 ? 'var(--accent-warning)' : 'var(--accent-success)' }} />
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{occupancy.weightPct}% warehouse limit</div>
                    </div>

                    <div className="capacity-gauge-card">
                      <div className="capacity-gauge-title">Volume capacity</div>
                      <div className="capacity-gauge-value" style={{ color: occupancy.volumePct > 80 ? 'var(--accent-danger)' : occupancy.volumePct > 50 ? 'var(--accent-warning)' : 'var(--accent-success)' }}>
                        {occupancy.volumeL.toFixed(2)} / 2000.00 L
                      </div>
                      <div className="capacity-gauge-bar">
                        <div className="capacity-gauge-bar-fill" style={{ width: `${occupancy.volumePct}%`, backgroundColor: occupancy.volumePct > 80 ? 'var(--accent-danger)' : occupancy.volumePct > 50 ? 'var(--accent-warning)' : 'var(--accent-success)' }} />
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{occupancy.volumePct}% warehouse limit</div>
                    </div>

                    <div className="capacity-gauge-card">
                      <div className="capacity-gauge-title">Count capacity</div>
                      <div className="capacity-gauge-value" style={{ color: occupancy.countPct > 80 ? 'var(--accent-danger)' : occupancy.countPct > 50 ? 'var(--accent-warning)' : 'var(--accent-success)' }}>
                        {occupancy.countItems} / 500 pcs
                      </div>
                      <div className="capacity-gauge-bar">
                        <div className="capacity-gauge-bar-fill" style={{ width: `${occupancy.countPct}%`, backgroundColor: occupancy.countPct > 80 ? 'var(--accent-danger)' : occupancy.countPct > 50 ? 'var(--accent-warning)' : 'var(--accent-success)' }} />
                      </div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{occupancy.countPct}% warehouse limit</div>
                    </div>
                  </div>

                  {/* Individual products scrollable list */}
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    Individual Stock Levels
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', maxHeight: '180px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                    {products.length === 0 ? (
                      <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No products in warehouse.</div>
                    ) : (
                      products.map(p => {
                        const percent = getCapacityPercent(p.stockQuantity, p.baseUnit);
                        let barColor = 'var(--accent-success)';
                        if (percent < 20) barColor = 'var(--accent-danger)';
                        else if (percent < 50) barColor = 'var(--accent-warning)';

                        return (
                          <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                              <span style={{ fontWeight: 600 }}>{p.name} <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>({p.sku})</span></span>
                              <span style={{ color: 'var(--text-secondary)' }}>
                                {formatQuantity(p.stockQuantity)} / {MAX_CAPACITY[p.baseUnit]} {p.baseUnit} ({percent}%)
                              </span>
                            </div>
                            {/* Visual Progress Bar */}
                            <div style={{ width: '100%', height: '6px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                              <div style={{ 
                                width: `${percent}%`, 
                                height: '100%', 
                                background: barColor, 
                                borderRadius: '3px',
                                transition: 'width 1s ease-in-out'
                              }} />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right: AI Demand Predictor Engine */}
                <div className="card ai-engine-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div className="card-header" style={{ marginBottom: '1rem', borderBottom: 'none', paddingBottom: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Brain size={20} style={{ color: 'var(--accent-secondary)' }} />
                      <h3>AI Demand Predictor & Optimizer</h3>
                    </div>
                  </div>

                  <div style={{ flexGrow: 1, padding: '0.5rem 0', display: 'flex', flexDirection: 'column' }}>
                    {!isSimulating && !simulationComplete && (
                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', flexGrow: 1, padding: '1rem' }}>
                        <Cpu size={42} style={{ color: 'rgba(168, 85, 247, 0.4)', marginBottom: '1rem' }} />
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                          Analyze real-time warehouse velocity, Safety stock margins, and Seller Agent quotations to draft optimization plans.
                        </p>
                        <button className="btn btn-primary" onClick={runStockSimulation} style={{ background: 'var(--grad-primary)', padding: '0.6rem 1.5rem' }}>
                          Run Stock Optimization Simulation
                        </button>
                      </div>
                    )}

                    {isSimulating && (
                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', flexGrow: 1, padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem', fontWeight: 600 }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <RefreshCw size={12} className="animate-spin" />
                            Calculating Stock Velocities...
                          </span>
                          <span>{simulationProgress}%</span>
                        </div>
                        <div className="progress-bar-glowing">
                          <div className="progress-bar-glowing-inner" style={{ width: `${simulationProgress}%` }} />
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                          Locking products, evaluating order items, and verifying database decimals...
                        </div>
                      </div>
                    )}

                    {simulationComplete && (
                      <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-success)', textTransform: 'uppercase' }}>Simulation complete</span>
                          <button className="btn btn-secondary" onClick={runStockSimulation} style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}>
                            Re-Run
                          </button>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                          {simulatedAlerts.map(alert => {
                            let alertColor = 'rgba(16, 185, 129, 0.15)';
                            let borderC = 'rgba(16, 185, 129, 0.25)';
                            let dotClass = 'success';
                            if (alert.status === 'CRITICAL') {
                              alertColor = 'rgba(239, 68, 68, 0.08)';
                              borderC = 'rgba(239, 68, 68, 0.2)';
                              dotClass = 'danger';
                            } else if (alert.status === 'WARNING') {
                              alertColor = 'rgba(245, 158, 11, 0.08)';
                              borderC = 'rgba(245, 158, 11, 0.2)';
                              dotClass = 'warning';
                            }

                            return (
                              <div key={alert.id} style={{
                                padding: '0.6rem 0.8rem',
                                borderRadius: '8px',
                                backgroundColor: alertColor,
                                border: `1px solid ${borderC}`,
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: '0.6rem'
                              }}>
                                <span className={`pulse-dot ${dotClass}`} style={{ marginTop: '0.3rem', flexShrink: 0 }}></span>
                                <div>
                                  <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{alert.name}</div>
                                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{alert.message}</div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Row 3: Sales trend SVG chart & System Audit Logs timeline */}
              <div className="dashboard-grid equal">
                
                {/* Sales Revenue Trend Plot */}
                <div className="card">
                  <div className="card-header" style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <TrendingUp size={18} style={{ color: 'var(--accent-success)' }} />
                      <h3>Approved Sales Trend Chart</h3>
                    </div>
                  </div>

                  {/* SVG Custom Chart */}
                  <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
                    {!trend ? (
                      <div style={{ height: '150px', display: 'flex', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        No approved sales data yet. Approve orders to plot live trend.
                      </div>
                    ) : (
                      <div style={{ width: '100%' }}>
                        <svg viewBox="0 0 400 150" style={{ width: '100%', height: '150px' }}>
                          {/* Grid Lines */}
                          <line x1="50" y1="20" x2="380" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                          <line x1="50" y1="65" x2="380" y2="65" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                          <line x1="50" y1="110" x2="380" y2="110" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                          <line x1="50" y1="125" x2="380" y2="125" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                          
                          {/* Y Axis labels */}
                          <text x="5" y="25" fill="var(--text-muted)" fontSize="7">{formatINR(trend.maxTotal)}</text>
                          <text x="5" y="70" fill="var(--text-muted)" fontSize="7">{formatINR(trend.maxTotal / 2)}</text>
                          <text x="5" y="125" fill="var(--text-muted)" fontSize="7">₹0</text>

                          {/* Chart Glow Area */}
                          <path
                            d={trend.areaPath}
                            fill="url(#chart-area-grad)"
                          />

                          {/* Line Chart Path */}
                          <path 
                            d={trend.linePath} 
                            fill="none" 
                            stroke="url(#chart-grad)" 
                            strokeWidth="2.5" 
                            strokeLinecap="round"
                          />

                          {/* Dots */}
                          {trend.coords.map((c, i) => (
                            <circle 
                              key={i} 
                              cx={c.x} 
                              cy={c.y} 
                              r={trend.coords.length > 15 ? "2" : "3.5"} 
                              fill="var(--accent-primary)" 
                              stroke="var(--text-primary)" 
                              strokeWidth="1"
                            >
                              <title>Cumulative: {formatINR(c.total)} (Order val: {formatINR(c.val)} by {c.agent})</title>
                            </circle>
                          ))}

                          {/* Definitions */}
                          <defs>
                            <linearGradient id="chart-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#6366f1" />
                              <stop offset="100%" stopColor="#10b981" />
                            </linearGradient>
                            <linearGradient id="chart-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                              <stop offset="0%" stopColor="rgba(99, 102, 241, 0.2)" />
                              <stop offset="100%" stopColor="rgba(99, 102, 241, 0)" />
                            </linearGradient>
                          </defs>
                        </svg>
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 10px 0 50px', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                          <span>{new Date(trend.tMin).toLocaleDateString('en-IN', {month: 'short', day: 'numeric'})}</span>
                          <span>{trend.coords.length} Approved Orders Plotted</span>
                          <span>{new Date(trend.tMax).toLocaleDateString('en-IN', {month: 'short', day: 'numeric'})}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Audit Logs System Monospace Terminal Window */}
                <div className="card">
                  <div className="card-header" style={{ marginBottom: '0.5rem', borderBottom: 'none', paddingBottom: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Terminal size={18} style={{ color: 'var(--accent-primary)' }} />
                      <h3>System Audit Timeline</h3>
                    </div>
                  </div>

                  {/* Terminal Search and Action bar */}
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <div style={{ position: 'relative', flexGrow: 1 }}>
                      <Search size={12} style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input 
                        type="text" 
                        placeholder="Search logs (e.g. approved, user name)..."
                        className="input-control"
                        value={terminalSearch}
                        onChange={(e) => setTerminalSearch(e.target.value)}
                        style={{ padding: '0.35rem 0.5rem 0.35rem 1.75rem', fontSize: '0.75rem', width: '100%', height: '30px' }}
                      />
                    </div>
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => handleExportLogsCSV(auditLogs.filter(log => {
                        const query = terminalSearch.toLowerCase();
                        return log.text.toLowerCase().includes(query) || log.user.toLowerCase().includes(query) || log.type.toLowerCase().includes(query);
                      }))}
                      style={{ padding: '0 0.5rem', fontSize: '0.7rem', height: '30px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                      title="Export logs to CSV"
                    >
                      <Download size={12} />
                      <span>CSV</span>
                    </button>
                  </div>

                  <div className="terminal-window">
                    <div className="terminal-header">
                      <div className="terminal-dots">
                        <span className="terminal-dot red"></span>
                        <span className="terminal-dot yellow"></span>
                        <span className="terminal-dot green"></span>
                      </div>
                      <div className="terminal-title">Audit timeline console</div>
                      <div style={{ width: '30px' }}></div>
                    </div>
                    <div className="terminal-body">
                      {auditLogs.filter(log => {
                        const query = terminalSearch.toLowerCase();
                        return log.text.toLowerCase().includes(query) || log.user.toLowerCase().includes(query) || log.type.toLowerCase().includes(query);
                      }).length === 0 ? (
                        <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No timeline records matches search string.</div>
                      ) : (
                        auditLogs.filter(log => {
                          const query = terminalSearch.toLowerCase();
                          return log.text.toLowerCase().includes(query) || log.user.toLowerCase().includes(query) || log.type.toLowerCase().includes(query);
                        }).map((log, index) => {
                          let cClass = 'info';
                          if (log.type.includes('approved')) cClass = 'success';
                          else if (log.type.includes('reject')) cClass = 'danger';
                          else if (log.type.includes('submit')) cClass = 'warning';

                          return (
                            <div key={index} className="terminal-line">
                              <span className="terminal-timestamp">[{log.time.toLocaleTimeString()}]</span>
                              <span className="terminal-prompt">&gt;</span>
                              <span className={`terminal-content ${cClass}`}>
                                {log.text} (by {log.user})
                              </span>
                            </div>
                          );
                        })
                      )}
                      <div className="terminal-line">
                        <span className="terminal-timestamp">[{new Date().toLocaleTimeString()}]</span>
                        <span className="terminal-prompt">[root@aasamedchem ~]#</span>
                        <span className="terminal-cursor"></span>
                      </div>
                    </div>
                  </div>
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

              {/* Advanced search and filters bar */}
              <div className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem' }}>
                  <div style={{ position: 'relative' }}>
                    <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input 
                      type="text" 
                      placeholder="Search catalog by SKU, name, description..."
                      className="input-control"
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                      style={{ paddingLeft: '2rem', width: '100%', height: '40px' }}
                    />
                  </div>
                  
                  <div>
                    <select
                      className="input-control"
                      value={inventoryDimension}
                      onChange={(e) => setInventoryDimension(e.target.value)}
                      style={{ width: '100%', height: '40px' }}
                    >
                      <option value="ALL">All Dimensions</option>
                      <option value="WEIGHT">Weight (g, kg)</option>
                      <option value="VOLUME">Volume (mL, L)</option>
                      <option value="COUNT">Count (items)</option>
                    </select>
                  </div>

                  <div>
                    <select
                      className="input-control"
                      value={inventoryStockStatus}
                      onChange={(e) => setInventoryStockStatus(e.target.value)}
                      style={{ width: '100%', height: '40px' }}
                    >
                      <option value="ALL">All Stock Levels</option>
                      <option value="OUT">Out of Stock (0)</option>
                      <option value="LOW">Low Stock Alerts</option>
                      <option value="OK">Fully Stocked</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="table-wrapper">
                  <table className="sleek-table">
                    <thead>
                      <tr>
                        <th className="sortable-header" onClick={() => handleSort('name')}>
                          SKU & Name 
                          <span className="sort-indicator">
                            {sortColumn === 'name' ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ' ↕'}
                          </span>
                        </th>
                        <th className="sortable-header" onClick={() => handleSort('sku')}>
                          SKU Code
                          <span className="sort-indicator">
                            {sortColumn === 'sku' ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ' ↕'}
                          </span>
                        </th>
                        <th>Dimension</th>
                        <th>Base Unit</th>
                        <th className="sortable-header" onClick={() => handleSort('price')}>
                          Price / Base Unit
                          <span className="sort-indicator">
                            {sortColumn === 'price' ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ' ↕'}
                          </span>
                        </th>
                        <th className="sortable-header" onClick={() => handleSort('stock')}>
                          Stock Level
                          <span className="sort-indicator">
                            {sortColumn === 'stock' ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ' ↕'}
                          </span>
                        </th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedProducts.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                            No products found matching active filter constraints.
                          </td>
                        </tr>
                      ) : (
                        sortedProducts.map((p) => {
                          const stockVal = parseFloat(p.stockQuantity);
                          let stockClass = 'stock-ok';
                          let dotClass = 'success';
                          if (stockVal === 0) {
                            stockClass = 'stock-out';
                            dotClass = 'danger';
                          } else {
                            const limit = lowStockThresholds[p.baseUnit] || 50;
                            if (stockVal < limit) {
                              stockClass = 'stock-warning';
                              dotClass = 'warning';
                            }
                          }

                          return (
                            <tr key={p.id}>
                              <td>
                                <div className="product-info-cell">
                                  <span className="product-name">{p.name}</span>
                                  {p.description && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.description}</span>}
                                </div>
                              </td>
                              <td>
                                <span className="product-sku">{p.sku}</span>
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
                                <span className={stockClass} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                                  <span className={`pulse-dot ${dotClass}`}></span>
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

                      {/* Verification details drawer with Step-by-Step Math Solver */}
                      {expandedOrders[o.id] && (
                        <div className="order-details-drawer">
                          <div style={{ fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Clipboard size={12} />
                            <span>Detailed Conversion Logic (Audited Math):</span>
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
                              {o.items.map((item) => {
                                const orderedUnit = item.orderedUnit;
                                const baseUnit = item.product.baseUnit;
                                const conversionMap = {
                                  g: { g: 1, kg: 0.001 },
                                  kg: { g: 1000, kg: 1 },
                                  mL: { mL: 1, L: 0.001 },
                                  L: { mL: 1000, L: 1 },
                                  items: { items: 1 }
                                };
                                const multiplier = conversionMap[orderedUnit]?.[baseUnit] || 1;

                                return (
                                  <tr key={item.id}>
                                    <td>
                                      <div>{item.product.name}</div>
                                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                        SKU: {item.product.sku} | Base Rate: {formatINR(item.product.pricePerBaseUnit)} / {item.product.baseUnit}
                                      </div>
                                    </td>
                                    <td>
                                      <strong>{formatQuantity(item.orderedQuantity)} {item.orderedUnit}</strong>
                                    </td>
                                    <td>
                                      <span>{formatQuantity(item.baseQuantity)} {item.product.baseUnit}</span>
                                    </td>
                                    <td>
                                      <span>{formatINR(item.pricePerOrderedUnit)} / {item.orderedUnit}</span>
                                    </td>
                                    <td>
                                      <strong style={{ color: 'var(--text-primary)' }}>{formatINR(item.itemTotalPrice)}</strong>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>

                          {/* Mathematical audit breakdown */}
                          <div style={{ marginTop: '1rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.75rem' }}>
                            <div style={{ fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                              Step-by-Step Conversion Audit Solver:
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {o.items.map((item, idx) => {
                                const orderedUnit = item.orderedUnit;
                                const baseUnit = item.product.baseUnit;
                                const conversionMap = {
                                  g: { g: 1, kg: 0.001 },
                                  kg: { g: 1000, kg: 1 },
                                  mL: { mL: 1, L: 0.001 },
                                  L: { mL: 1000, L: 1 },
                                  items: { items: 1 }
                                };
                                const multiplier = conversionMap[orderedUnit]?.[baseUnit] || 1;

                                return (
                                  <div key={idx} style={{
                                    fontFamily: 'monospace',
                                    fontSize: '0.7rem',
                                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                                    padding: '0.5rem 0.75rem',
                                    borderRadius: '6px',
                                    borderLeft: '2.5px solid var(--accent-success)'
                                  }}>
                                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>Item {idx + 1}: {item.product.name}</div>
                                    <div>[Step 1] Factor multiplier: 1 {orderedUnit} = {multiplier} {baseUnit}</div>
                                    <div>[Step 2] Deducted base stock: {formatQuantity(item.orderedQuantity)} {orderedUnit} × {multiplier} = {formatQuantity(item.baseQuantity)} {baseUnit}</div>
                                    <div>[Step 3] Client unit price: {formatINR(item.product.pricePerBaseUnit)} × {multiplier} = {formatINR(item.pricePerOrderedUnit)} / {orderedUnit}</div>
                                    <div>[Step 4] Subtotal formula: {formatQuantity(item.orderedQuantity)} {orderedUnit} × {formatINR(item.pricePerOrderedUnit)} = {formatINR(item.itemTotalPrice)}</div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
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
