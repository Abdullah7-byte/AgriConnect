import axios from 'axios';
import React, { useEffect, useState } from 'react';

const STATUS_FLOW = ['Order Placed', 'Processing', 'Shipped', 'Delivered'];

const statusConfig = {
  'Order Placed': { color: '#B45309', bg: '#FFFBEB', icon: '📋' },
  'Processing':   { color: '#1D4ED8', bg: '#EFF6FF', icon: '⚙️' },
  'Shipped':      { color: '#7C3AED', bg: '#F5F3FF', icon: '🚚' },
  'Delivered':    { color: '#065F46', bg: '#ECFDF5', icon: '✅' },
};

// Normalize legacy statuses so the tracker always works
const normalizeStatus = (s) => {
  if (!s || s === 'Pending') return 'Order Placed';
  if (s === 'Accepted!' || s === 'Accepted') return 'Processing';
  if (STATUS_FLOW.includes(s)) return s;
  return 'Order Placed';
};

const getStatusStyle = (status) => statusConfig[status] || { color: '#6B7280', bg: '#F3F4F6', icon: '📦' };

const OrderMessage = () => {
  const [UserData, setUserData] = useState([]);
  const [UserName, setUserName] = useState('');
  const [UserPhone, setUserPhone] = useState('');
  const [UserEmail, setUserEmail] = useState('');
  const [MyOrders, setMyOrders] = useState([]);
  const [fetched, setFetched] = useState(true);
  const [fetchUser, setFetchUser] = useState(true);
  const [selectedProductData, setSelectedProductData] = useState([]);
  const [farmAddress, setFarmAddress] = useState([]);
  const [User2Address, setUser2Address] = useState([]);
  const [Status, setStatus] = useState('');
  const [farmerData, setFarmerData] = useState([]);
  const [selectOrderBool, setSelectOrderBool] = useState(false);
  const [FarmerID, setFarmerID] = useState('');
  const [BuyerID, setBuyerID] = useState('');
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  useEffect(() => {
    const fetch = async () => {
      try {
        const UserID = localStorage.getItem('UserId');
        if (UserID) {
          const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/currentUserData?userId=${UserID}`);
          if (response.status === 200) {
            const data = response.data.userData;
            const location = data.address && data.address.length > 0 ? data.address[0] : {};
            const phone = data.phoneNumber || '';
            setUser2Address(location);
            setUserPhone(phone);
            const ordeR = data.myOrder || [];
            if (data) setUserData(data);
            setMyOrders(ordeR);
            setFetched(false);
            const Name = response.data.userData.firstName;
            const eMail = data.email;
            if (Name) { setUserName(Name); setUserEmail(eMail); setFetchUser(false); }
          }
        }
      } catch (err) {
        console.log('ERROR', err);
      }
    };
    fetch();
  }, []);

  const HandleOpen = async (BuyerId, order_id, farmerID) => {
    setBuyerID(BuyerId);
    setFarmerID(order_id);
    setActiveOrderId(order_id);
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/currentUserUserDataOrder?farmerId=${BuyerId}&orderId=${order_id}`);
      if (response.status === 200) {
        const data = response.data.ProductData;
        setSelectedProductData(data);
        setStatus(normalizeStatus(data.status));
      }
      const response2 = await axios.get(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/currentUserData?userId=${BuyerId}`);
      if (response2.status === 200) { setSelectOrderBool(true); }
      const response3 = await axios.get(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/currentFarmerData?FarmerID=${farmerID}`);
      if (response3.status === 200) {
        const data = response3.data.farmerData;
        const locatioN = data.farmLocation && data.farmLocation.length > 0 ? data.farmLocation[0] : {};
        setFarmAddress(locatioN);
        setFarmerData(data);
      }
    } catch (err) { console.log('Error: ', err); }
  };

  const filteredOrders = MyOrders.slice().reverse().filter(order => {
    const matchSearch = order.title?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === 'All' || order.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const statusBadge = getStatusStyle(Status);

  return (
    <div style={styles.pageWrapper}>

      <div style={styles.mainLayout}>
        {/* Left Sidebar – Order List */}
        <aside style={styles.sidebar}>
          <div style={styles.sidebarHeader}>
            <h2 style={styles.sidebarTitle}>Your Orders</h2>
            <span style={styles.orderCount}>{MyOrders.length} orders</span>
          </div>

          {/* Search & Filter */}
          <div style={styles.searchBox}>
            <span style={styles.searchIcon}>🔍</span>
            <input
              type="text"
              placeholder="Search orders..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
          </div>
          <div style={styles.filterRow}>
            {['All', 'Pending', 'Accepted!', 'Delivered', 'Rejected'].map(s => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                style={{
                  ...styles.filterBtn,
                  ...(filterStatus === s ? styles.filterBtnActive : {}),
                }}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Orders */}
          <div style={styles.orderList}>
            {fetched ? (
              <div style={styles.emptyState}>
                <div style={styles.spinner} />
                <p>Loading your orders...</p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={{ fontSize: 40 }}>📭</div>
                <p style={{ color: '#6B7280', marginTop: 8 }}>No orders found</p>
              </div>
            ) : (
              filteredOrders.map((order, idx) => {
                const st = getStatusStyle(normalizeStatus(order.status));
                const isActive = activeOrderId === order._id;
                return (
                  <div
                    key={idx}
                    onClick={() => HandleOpen(order.buyerId, order._id, order.farmerId)}
                    style={{
                      ...styles.orderCard,
                      ...(isActive ? styles.orderCardActive : {}),
                    }}
                  >
                    <div style={styles.orderCardIcon}>🌾</div>
                    <div style={styles.orderCardBody}>
                      <div style={styles.orderCardTop}>
                        <span style={styles.orderTitle}>{order.title}</span>
                        <span style={{ ...styles.statusPill, color: st.color, background: st.bg }}>
                          {st.icon} {order.status}
                        </span>
                      </div>
                      <div style={styles.orderMeta}>
                        <span>📅 {order.orderDate?.slice(0, 10)}</span>
                        <span style={{ marginLeft: 12 }}>🕐 {order.orderDate?.slice(11, 19)}</span>
                      </div>
                      <div style={styles.orderQtyRow}>
                        <span style={styles.orderQty}>Qty: {order.quantity || '—'} kg</span>
                        <span style={styles.orderPrice}>₹{order.price || '—'}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Detail Panel */}
        <main style={styles.detailPanel}>
          {!selectOrderBool ? (
            <div style={styles.emptyDetail}>
              <div style={styles.emptyDetailIcon}>📋</div>
              <h3 style={styles.emptyDetailTitle}>Select an order to view details</h3>
              <p style={styles.emptyDetailSub}>Click on any order from the left panel to see full information</p>
            </div>
          ) : (
            <div style={styles.detailContent}>
              {/* Order Header */}
              <div style={styles.detailHeader}>
                <div>
                  <h2 style={styles.detailProductName}>{selectedProductData.title}</h2>
                  <p style={styles.detailOrderId}>Order ID: {activeOrderId?.slice(-8)?.toUpperCase()}</p>
                </div>
                <div style={{
                  ...styles.bigStatusBadge,
                  color: statusBadge.color,
                  background: statusBadge.bg,
                  border: `1.5px solid ${statusBadge.color}`,
                }}>
                  <span style={{ fontSize: 20 }}>{statusBadge.icon}</span>
                  <span style={{ marginLeft: 6, fontWeight: 700, fontSize: 15 }}>{Status}</span>
                </div>
              </div>

              {/* Progress Tracker */}
              <div style={styles.progressSection}>
                {STATUS_FLOW.map((step, i) => {
                  const currentIdx = STATUS_FLOW.indexOf(Status);
                  const done = i <= currentIdx;
                  return (
                    <React.Fragment key={i}>
                      <div style={styles.progressStep}>
                        <div style={{
                          ...styles.progressDot,
                          background: done ? '#059669' : '#E5E7EB',
                          color: done ? '#fff' : '#9CA3AF',
                        }}>
                          {done ? '✓' : i + 1}
                        </div>
                        <span style={{ ...styles.progressLabel, color: done ? '#059669' : '#9CA3AF', fontWeight: done ? 600 : 400 }}>
                          {step}
                        </span>
                      </div>
                      {i < STATUS_FLOW.length - 1 && <div style={{ ...styles.progressLine, background: i < currentIdx ? '#059669' : '#E5E7EB' }} />}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Cards Row */}
              <div style={styles.cardsRow}>
                {/* Order Summary */}
                <div style={styles.card}>
                  <div style={styles.cardHeader}>
                    <span style={styles.cardHeaderIcon}>🧾</span>
                    <h3 style={styles.cardTitle}>Order Summary</h3>
                  </div>
                  <div style={styles.cardBody}>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Product</span>
                      <span style={styles.infoValue}>{selectedProductData.title || '—'}</span>
                    </div>
                    <div style={styles.divider} />
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Quantity</span>
                      <span style={styles.infoValue}>{selectedProductData.quantity} kg</span>
                    </div>
                    <div style={styles.divider} />
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Price per kg</span>
                      <span style={styles.infoValue}>₹{selectedProductData.price}</span>
                    </div>
                    <div style={styles.divider} />
                    <div style={{ ...styles.infoRow, marginTop: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: 15 }}>Total</span>
                      <span style={{ fontWeight: 700, fontSize: 17, color: '#067D62' }}>
                        ₹{selectedProductData.price && selectedProductData.quantity
                          ? (parseFloat(selectedProductData.price) * parseFloat(selectedProductData.quantity)).toLocaleString()
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Seller Info */}
                <div style={styles.card}>
                  <div style={styles.cardHeader}>
                    <span style={styles.cardHeaderIcon}>🧑‍🌾</span>
                    <h3 style={styles.cardTitle}>Seller (Farmer) Info</h3>
                  </div>
                  <div style={styles.cardBody}>
                    <div style={styles.personBadge}>
                      <div style={{ ...styles.personAvatar, background: 'linear-gradient(135deg,#34D399,#059669)' }}>
                        {farmerData.firstName ? farmerData.firstName[0] : 'F'}
                      </div>
                      <div>
                        <div style={styles.personName}>{farmerData.firstName || '—'}</div>
                        <div style={styles.personEmail}>{farmerData.email || '—'}</div>
                      </div>
                    </div>
                    <div style={styles.divider} />
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Farm Name</span>
                      <span style={styles.infoValue}>{farmerData.farmName || '—'}</span>
                    </div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Location</span>
                      <span style={styles.infoValue}>
                        {farmAddress?.district ? `${farmAddress.district}, ${farmAddress.state} - ${farmAddress.pincode}` : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Delivery Info */}
                <div style={styles.card}>
                  <div style={styles.cardHeader}>
                    <span style={styles.cardHeaderIcon}>🏠</span>
                    <h3 style={styles.cardTitle}>Delivery Address</h3>
                  </div>
                  <div style={styles.cardBody}>
                    <div style={styles.personBadge}>
                      <div style={{ ...styles.personAvatar, background: 'linear-gradient(135deg,#60A5FA,#2563EB)' }}>
                        {UserName ? UserName[0] : 'U'}
                      </div>
                      <div>
                        <div style={styles.personName}>{UserName || '—'}</div>
                        <div style={styles.personEmail}>{UserEmail || '—'}</div>
                      </div>
                    </div>
                    <div style={styles.divider} />
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Phone</span>
                      <span style={styles.infoValue}>{UserPhone || '—'}</span>
                    </div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Address</span>
                      <span style={styles.infoValue}>
                        {User2Address?.district
                          ? `${User2Address.district}, ${User2Address.state} - ${User2Address.pincode}`
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Message Banner */}
              <div style={{ ...styles.messageBanner, borderLeft: `4px solid ${statusBadge.color}`, background: statusBadge.bg }}>
                <span style={{ fontSize: 22 }}>{statusBadge.icon}</span>
                <div style={{ marginLeft: 14 }}>
                  <div style={{ fontWeight: 700, color: statusBadge.color, fontSize: 15 }}>Order Status: {Status}</div>
                  <div style={{ color: '#374151', fontSize: 13, marginTop: 3 }}>
                    Your order for <strong>{selectedProductData.quantity} kg</strong> of <strong>{selectedProductData.title}</strong> at{' '}
                    <strong>₹{selectedProductData.price}/kg</strong> is currently <strong>{Status}</strong>.
                    It will be delivered to <strong>{User2Address?.district}, {User2Address?.state}</strong> — PIN {User2Address?.pincode}.
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

const styles = {
  pageWrapper: {
    minHeight: '100vh',
    background: '#F3F4F6',
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    paddingTop: 12,
  },
  mainLayout: {
    display: 'flex',
    maxWidth: 1400,
    margin: '24px auto',
    padding: '0 16px',
    gap: 20,
    alignItems: 'flex-start',
  },
  sidebar: {
    width: 340,
    minWidth: 300,
    background: '#fff',
    borderRadius: 14,
    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
    overflow: 'hidden',
    flexShrink: 0,
  },
  sidebarHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '18px 18px 10px',
    borderBottom: '1px solid #F3F4F6',
  },
  sidebarTitle: { fontWeight: 800, fontSize: 17, color: '#1F2937', margin: 0 },
  orderCount: {
    background: '#ECFDF5', color: '#065F46', fontWeight: 700,
    fontSize: 12, padding: '2px 10px', borderRadius: 20,
  },
  searchBox: {
    display: 'flex', alignItems: 'center',
    margin: '12px 14px 0', border: '1.5px solid #E5E7EB',
    borderRadius: 10, padding: '6px 12px', background: '#F9FAFB',
  },
  searchIcon: { fontSize: 14, marginRight: 6 },
  searchInput: {
    border: 'none', background: 'transparent', outline: 'none',
    width: '100%', fontSize: 13, color: '#374151',
  },
  filterRow: {
    display: 'flex', gap: 6, padding: '10px 14px', overflowX: 'auto',
    scrollbarWidth: 'none',
  },
  filterBtn: {
    whiteSpace: 'nowrap', fontSize: 11, padding: '4px 10px',
    borderRadius: 20, border: '1.5px solid #E5E7EB',
    cursor: 'pointer', background: '#F9FAFB', color: '#6B7280',
    fontWeight: 500, transition: 'all 0.2s',
  },
  filterBtnActive: {
    background: '#ECFDF5', borderColor: '#059669', color: '#065F46', fontWeight: 700,
  },
  orderList: { maxHeight: 'calc(100vh - 220px)', overflowY: 'auto', padding: '8px 10px 10px' },
  orderCard: {
    display: 'flex', alignItems: 'flex-start', gap: 12,
    padding: '12px 12px', borderRadius: 10, cursor: 'pointer',
    marginBottom: 8, border: '1.5px solid #F3F4F6',
    background: '#FAFAFA', transition: 'all 0.2s',
  },
  orderCardActive: {
    background: '#ECFDF5', borderColor: '#059669',
    boxShadow: '0 2px 8px rgba(5,150,105,0.12)',
  },
  orderCardIcon: { fontSize: 28, marginTop: 2 },
  orderCardBody: { flex: 1, minWidth: 0 },
  orderCardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  orderTitle: { fontWeight: 700, fontSize: 14, color: '#1F2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 110 },
  statusPill: { fontSize: 11, padding: '2px 8px', borderRadius: 20, fontWeight: 600, whiteSpace: 'nowrap' },
  orderMeta: { fontSize: 11, color: '#9CA3AF', marginBottom: 4 },
  orderQtyRow: { display: 'flex', justifyContent: 'space-between' },
  orderQty: { fontSize: 12, color: '#6B7280' },
  orderPrice: { fontSize: 13, fontWeight: 700, color: '#059669' },
  emptyState: { textAlign: 'center', padding: '40px 20px', color: '#9CA3AF', fontSize: 14 },
  spinner: {
    width: 32, height: 32, border: '3px solid #E5E7EB',
    borderTop: '3px solid #059669', borderRadius: '50%',
    animation: 'spin 0.8s linear infinite', margin: '0 auto 12px',
  },
  detailPanel: {
    flex: 1,
    background: '#fff',
    borderRadius: 14,
    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
    minHeight: 500,
    overflow: 'hidden',
  },
  emptyDetail: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', height: 500, textAlign: 'center', padding: 40,
  },
  emptyDetailIcon: { fontSize: 64, marginBottom: 16 },
  emptyDetailTitle: { fontWeight: 800, fontSize: 22, color: '#1F2937', margin: '0 0 8px' },
  emptyDetailSub: { color: '#9CA3AF', fontSize: 14 },
  detailContent: { padding: 28 },
  detailHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: 24, paddingBottom: 20, borderBottom: '1.5px solid #F3F4F6',
  },
  detailProductName: { fontWeight: 800, fontSize: 24, color: '#1F2937', margin: '0 0 6px' },
  detailOrderId: { color: '#9CA3AF', fontSize: 13, margin: 0 },
  bigStatusBadge: {
    display: 'flex', alignItems: 'center', padding: '8px 18px',
    borderRadius: 30, fontWeight: 700, fontSize: 15,
  },
  progressSection: {
    display: 'flex', alignItems: 'center', marginBottom: 28,
    background: '#F9FAFB', borderRadius: 12, padding: '16px 20px',
    overflowX: 'auto',
  },
  progressStep: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 80 },
  progressDot: {
    width: 32, height: 32, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 700, fontSize: 13, transition: 'all 0.3s',
  },
  progressLabel: { fontSize: 11, textAlign: 'center', whiteSpace: 'nowrap' },
  progressLine: { flex: 1, height: 3, minWidth: 20, borderRadius: 2, margin: '0 4px', marginBottom: 22, transition: 'all 0.3s' },
  cardsRow: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 16, marginBottom: 20 },
  card: { border: '1.5px solid #F3F4F6', borderRadius: 12, overflow: 'hidden', background: '#FAFAFA' },
  cardHeader: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '12px 16px', background: 'linear-gradient(90deg,#F0FDF4,#ECFDF5)',
    borderBottom: '1px solid #D1FAE5',
  },
  cardHeaderIcon: { fontSize: 18 },
  cardTitle: { fontWeight: 700, fontSize: 14, color: '#1F2937', margin: 0 },
  cardBody: { padding: '14px 16px' },
  infoRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  infoLabel: { fontSize: 12, color: '#9CA3AF', fontWeight: 500 },
  infoValue: { fontSize: 13, color: '#1F2937', fontWeight: 600, textAlign: 'right', maxWidth: '55%' },
  divider: { height: 1, background: '#F3F4F6', margin: '8px 0' },
  personBadge: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 },
  personAvatar: {
    width: 40, height: 40, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 800, fontSize: 16, color: '#fff', flexShrink: 0,
  },
  personName: { fontWeight: 700, fontSize: 14, color: '#1F2937' },
  personEmail: { fontSize: 11, color: '#9CA3AF' },
  messageBanner: {
    display: 'flex', alignItems: 'flex-start', padding: '16px 20px',
    borderRadius: 10, marginTop: 4,
  },
};

// Keyframe animation injection
if (!document.getElementById('agri-spinner-style')) {
  const styleEl = document.createElement('style');
  styleEl.id = 'agri-spinner-style';
  styleEl.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
  document.head.appendChild(styleEl);
}

export default OrderMessage;
