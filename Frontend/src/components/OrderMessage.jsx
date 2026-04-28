import axios from 'axios';
import React, { useEffect, useState } from 'react';
import toast, { Toaster } from 'react-hot-toast';

const STATUS_FLOW = ['Order Placed', 'Processing', 'Shipped', 'Delivered'];

const statusConfig = {
  'Order Placed': { color: '#B45309', bg: '#FFFBEB', icon: '📋', next: 'Processing' },
  'Processing':   { color: '#1D4ED8', bg: '#EFF6FF', icon: '⚙️', next: 'Shipped' },
  'Shipped':      { color: '#7C3AED', bg: '#F5F3FF', icon: '🚚', next: 'Delivered' },
  'Delivered':    { color: '#065F46', bg: '#ECFDF5', icon: '✅', next: null },
};

const getStatus = (s) => statusConfig[s] || { color: '#6B7280', bg: '#F9FAFB', icon: '📦', next: null };

// Inject spinner keyframe once
if (!document.getElementById('agri-spin')) {
  const s = document.createElement('style');
  s.id = 'agri-spin';
  s.textContent = `@keyframes spin{to{transform:rotate(360deg)}}`;
  document.head.appendChild(s);
}

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const OrderMessage = () => {
  const [farmerName,    setFarmerName]    = useState('');
  const [farmerEmail,   setFarmerEmail]   = useState('');
  const [FarmerAllData, setFarmerAllData] = useState({});
  const [FarmAddress,   setFarmAddress]   = useState({});
  const [customers,     setCustomers]     = useState([]);
  const [fetched,       setFetched]       = useState(true);
  const [fetchFarm,     setFetchFarm]     = useState(true);

  const [selectedOrder,   setSelectedOrder]   = useState(null);
  const [selectedBuyer,   setSelectedBuyer]   = useState(null);
  const [buyerAddress,    setBuyerAddress]     = useState({});
  const [activeOrderId,   setActiveOrderId]   = useState(null);
  const [updating,        setUpdating]        = useState(false);
  const [searchQuery,     setSearchQuery]     = useState('');
  const [filterStatus,    setFilterStatus]    = useState('All');
  const [refreshTick,     setRefreshTick]     = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const farmerID = localStorage.getItem('FarmerId');
        if (!farmerID) return;
        const res = await axios.get(`${API}/currentFarmerData?FarmerID=${farmerID}`);
        if (res.status === 200) {
          const data = res.data.farmerData;
          setFarmerAllData(data);
          setFarmAddress((data.farmLocation?.[0]) || {});
          setCustomers(data.order || []);
          setFarmerName(data.firstName || '');
          setFarmerEmail(data.email || '');
          setFetchFarm(false);
          setFetched(false);
        }
      } catch (err) { console.error(err); }
    };
    load();
  }, [refreshTick]);

  const HandleOpen = async (order) => {
    setActiveOrderId(order._id);
    setSelectedOrder(order);
    try {
      const res = await axios.get(`${API}/currentUserData?userId=${order.buyerId}`);
      if (res.status === 200) {
        const u = res.data.userData;
        setSelectedBuyer(u);
        setBuyerAddress(u.address?.[0] || {});
      }
    } catch (err) { console.error(err); }
  };

  const HandleUpdateStatus = async () => {
    if (!selectedOrder) return;
    const st = getStatus(selectedOrder.status);
    const nextStatus = st.next;
    if (!nextStatus) { toast('Order is already delivered!'); return; }
    setUpdating(true);
    try {
      const farmerID = localStorage.getItem('FarmerId');
      await axios.post(
        `${API}/updateOrderStatus?farmerId=${farmerID}&orderId=${selectedOrder._id}&userId=${selectedOrder.buyerId}&userOrderId=${selectedOrder.userOrder}&status=${encodeURIComponent(nextStatus)}`
      );
      toast.success(`Status updated to "${nextStatus}"`);
      setRefreshTick(p => !p);
      setSelectedOrder(prev => ({ ...prev, status: nextStatus }));
    } catch (err) {
      toast.error('Failed to update status');
      console.error(err);
    } finally { setUpdating(false); }
  };

  const filtered = customers.slice().reverse().filter(o => {
    const matchQ = o.title?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchS = filterStatus === 'All' || o.status === filterStatus;
    return matchQ && matchS;
  });

  const currentStatusIdx = STATUS_FLOW.indexOf(selectedOrder?.status);
  const cfg = getStatus(selectedOrder?.status);

  return (
    <div style={S.page}>

      <div style={S.layout}>
        {/* ── Left sidebar ── */}
        <aside style={S.sidebar}>
          <div style={S.sideHead}>
            <h2 style={S.sideTitle}>Incoming Orders</h2>
            <span style={S.badge}>{customers.length}</span>
          </div>

          <div style={S.searchBox}>
            <span>🔍</span>
            <input
              placeholder="Search orders…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={S.searchInput}
            />
          </div>

          <div style={S.filterRow}>
            {['All', ...STATUS_FLOW].map(s => (
              <button key={s} onClick={() => setFilterStatus(s)}
                style={{ ...S.filterBtn, ...(filterStatus === s ? S.filterActive : {}) }}>
                {s}
              </button>
            ))}
          </div>

          <div style={S.list}>
            {fetched ? (
              <div style={S.center}><div style={S.spinner} /><p>Loading…</p></div>
            ) : filtered.length === 0 ? (
              <div style={S.center}><span style={{ fontSize: 40 }}>📭</span><p style={{ color: '#6B7280', marginTop: 8 }}>No orders yet</p></div>
            ) : filtered.map((o, i) => {
              const sc = getStatus(o.status);
              const active = activeOrderId === o._id;
              return (
                <div key={i} onClick={() => HandleOpen(o)}
                  style={{ ...S.card, ...(active ? S.cardActive : {}) }}>
                  <div style={S.cardIcon}>🌾</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={S.cardTop}>
                      <span style={S.cardTitle}>{o.title}</span>
                      <span style={{ ...S.pill, color: sc.color, background: sc.bg }}>{sc.icon} {o.status}</span>
                    </div>
                    <div style={S.cardMeta}>📅 {o.orderDate?.slice(0, 10)}</div>
                    <div style={S.cardBot}>
                      <span style={{ fontSize: 12, color: '#6B7280' }}>{o.quantity} kg</span>
                      <span style={{ fontWeight: 700, color: '#059669' }}>₹{o.price}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* ── Main detail ── */}
        <main style={S.main}>
          {!selectedOrder ? (
            <div style={S.empty}>
              <div style={{ fontSize: 72 }}>📋</div>
              <h3 style={S.emptyTitle}>Select an order to manage it</h3>
              <p style={S.emptySub}>Click any order from the left panel to see full details and update its status</p>
            </div>
          ) : (
            <div style={S.detail}>
              {/* Header */}
              <div style={S.dHead}>
                <div>
                  <h2 style={S.dTitle}>{selectedOrder.title}</h2>
                  <p style={S.dSub}>Order ID: #{activeOrderId?.slice(-8).toUpperCase()}</p>
                </div>
                <div style={{ ...S.bigPill, color: cfg.color, background: cfg.bg, border: `1.5px solid ${cfg.color}` }}>
                  <span style={{ fontSize: 20 }}>{cfg.icon}</span>
                  <span style={{ marginLeft: 6, fontWeight: 700 }}>{selectedOrder.status}</span>
                </div>
              </div>

              {/* Progress tracker */}
              <div style={S.progress}>
                {STATUS_FLOW.map((step, i) => {
                  const done = i <= currentStatusIdx;
                  return (
                    <React.Fragment key={i}>
                      <div style={S.step}>
                        <div style={{
                          ...S.dot,
                          background: done ? '#059669' : '#E5E7EB',
                          color: done ? '#fff' : '#9CA3AF',
                        }}>{done ? '✓' : i + 1}</div>
                        <span style={{ ...S.stepLabel, color: done ? '#059669' : '#9CA3AF', fontWeight: done ? 700 : 400 }}>{step}</span>
                      </div>
                      {i < STATUS_FLOW.length - 1 && (
                        <div style={{ ...S.line, background: i < currentStatusIdx ? '#059669' : '#E5E7EB' }} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Action button */}
              {cfg.next && (
                <div style={S.actionRow}>
                  <button onClick={HandleUpdateStatus} disabled={updating} style={{ ...S.actionBtn, opacity: updating ? 0.7 : 1 }}>
                    {updating ? '⏳ Updating…' : `Mark as "${cfg.next}" →`}
                  </button>
                  <span style={{ fontSize: 12, color: '#9CA3AF', marginLeft: 12 }}>Next step in the delivery pipeline</span>
                </div>
              )}
              {!cfg.next && (
                <div style={{ ...S.actionRow, background: '#ECFDF5', borderRadius: 10, padding: '12px 18px' }}>
                  <span style={{ color: '#065F46', fontWeight: 700 }}>✅ This order has been delivered successfully!</span>
                </div>
              )}

              {/* Info cards */}
              <div style={S.cards}>
                {/* Order Summary */}
                <div style={S.infoCard}>
                  <div style={S.cardHdr}><span>🧾</span><h3 style={S.cardHdrTitle}>Order Summary</h3></div>
                  <div style={S.cardBody}>
                    {[['Product', selectedOrder.title], ['Quantity', `${selectedOrder.quantity} kg`], ['Price / kg', `₹${selectedOrder.price}`]].map(([k, v]) => (
                      <React.Fragment key={k}>
                        <div style={S.row}><span style={S.lbl}>{k}</span><span style={S.val}>{v}</span></div>
                        <div style={S.hr} />
                      </React.Fragment>
                    ))}
                    <div style={S.row}>
                      <span style={{ fontWeight: 700 }}>Total</span>
                      <span style={{ fontWeight: 700, color: '#059669', fontSize: 17 }}>
                        ₹{selectedOrder.price && selectedOrder.quantity
                          ? (parseFloat(selectedOrder.price) * parseFloat(selectedOrder.quantity)).toLocaleString()
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Buyer Info */}
                <div style={S.infoCard}>
                  <div style={S.cardHdr}><span>👤</span><h3 style={S.cardHdrTitle}>Buyer Info</h3></div>
                  <div style={S.cardBody}>
                    <div style={S.personRow}>
                      <div style={{ ...S.pAvatar, background: 'linear-gradient(135deg,#60A5FA,#2563EB)' }}>
                        {selectedBuyer?.firstName?.[0] || 'U'}
                      </div>
                      <div>
                        <div style={S.pName}>{selectedBuyer?.firstName || '—'}</div>
                        <div style={S.pEmail}>{selectedBuyer?.email || '—'}</div>
                      </div>
                    </div>
                    <div style={S.hr} />
                    {[['Phone', selectedBuyer?.phoneNumber || '—'], ['Pincode', buyerAddress?.pincode || '—'], ['District', buyerAddress?.district || '—'], ['State', buyerAddress?.state || '—']].map(([k, v]) => (
                      <div key={k} style={S.row}><span style={S.lbl}>{k}</span><span style={S.val}>{v}</span></div>
                    ))}
                  </div>
                </div>

                {/* Farm Info */}
                <div style={S.infoCard}>
                  <div style={S.cardHdr}><span>🏡</span><h3 style={S.cardHdrTitle}>Your Farm</h3></div>
                  <div style={S.cardBody}>
                    <div style={S.personRow}>
                      <div style={{ ...S.pAvatar, background: 'linear-gradient(135deg,#34D399,#059669)' }}>
                        {farmerName?.[0] || 'F'}
                      </div>
                      <div>
                        <div style={S.pName}>{farmerName}</div>
                        <div style={S.pEmail}>{farmerEmail}</div>
                      </div>
                    </div>
                    <div style={S.hr} />
                    {[['Farm Name', FarmerAllData?.farmName || '—'], ['Pincode', FarmAddress?.pincode || '—'], ['District', FarmAddress?.district || '—'], ['State', FarmAddress?.state || '—']].map(([k, v]) => (
                      <div key={k} style={S.row}><span style={S.lbl}>{k}</span><span style={S.val}>{v}</span></div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Summary banner */}
              <div style={{ ...S.banner, borderLeft: `4px solid ${cfg.color}`, background: cfg.bg }}>
                <span style={{ fontSize: 22 }}>{cfg.icon}</span>
                <div style={{ marginLeft: 14 }}>
                  <div style={{ fontWeight: 700, color: cfg.color }}>
                    Current Status: {selectedOrder.status}
                  </div>
                  <div style={{ color: '#374151', fontSize: 13, marginTop: 3 }}>
                    Order for <strong>{selectedOrder.quantity} kg</strong> of <strong>{selectedOrder.title}</strong> at <strong>₹{selectedOrder.price}/kg</strong> — delivering to <strong>{buyerAddress?.district}, {buyerAddress?.state}</strong> ({buyerAddress?.pincode})
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
      <Toaster />
    </div>
  );
};

const S = {
  page: { minHeight: '100vh', background: '#F3F4F6', fontFamily: "'Inter','Segoe UI',sans-serif", paddingTop: 12 },
  layout: { display: 'flex', maxWidth: 1400, margin: '24px auto', padding: '0 16px', gap: 20, alignItems: 'flex-start' },
  sidebar: { width: 340, minWidth: 300, background: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(0,0,0,.08)', overflow: 'hidden', flexShrink: 0 },
  sideHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 18px 10px', borderBottom: '1px solid #F3F4F6' },
  sideTitle: { fontWeight: 800, fontSize: 17, color: '#1F2937', margin: 0 },
  badge: { background: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: 12, padding: '2px 10px', borderRadius: 20 },
  searchBox: { display: 'flex', alignItems: 'center', margin: '12px 14px 0', border: '1.5px solid #E5E7EB', borderRadius: 10, padding: '6px 12px', background: '#F9FAFB', gap: 6 },
  searchInput: { border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13, color: '#374151' },
  filterRow: { display: 'flex', gap: 6, padding: '10px 14px', overflowX: 'auto', scrollbarWidth: 'none' },
  filterBtn: { whiteSpace: 'nowrap', fontSize: 11, padding: '4px 10px', borderRadius: 20, border: '1.5px solid #E5E7EB', cursor: 'pointer', background: '#F9FAFB', color: '#6B7280', fontWeight: 500 },
  filterActive: { background: '#ECFDF5', borderColor: '#059669', color: '#065F46', fontWeight: 700 },
  list: { maxHeight: 'calc(100vh - 230px)', overflowY: 'auto', padding: '8px 10px 10px' },
  center: { textAlign: 'center', padding: '40px 20px', color: '#9CA3AF', fontSize: 14 },
  spinner: { width: 32, height: 32, border: '3px solid #E5E7EB', borderTop: '3px solid #059669', borderRadius: '50%', animation: 'spin .8s linear infinite', margin: '0 auto 12px' },
  card: { display: 'flex', alignItems: 'flex-start', gap: 12, padding: 12, borderRadius: 10, cursor: 'pointer', marginBottom: 8, border: '1.5px solid #F3F4F6', background: '#FAFAFA', transition: 'all .2s' },
  cardActive: { background: '#ECFDF5', borderColor: '#059669', boxShadow: '0 2px 8px rgba(5,150,105,.12)' },
  cardIcon: { fontSize: 28, marginTop: 2 },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontWeight: 700, fontSize: 14, color: '#1F2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 110 },
  pill: { fontSize: 11, padding: '2px 8px', borderRadius: 20, fontWeight: 600, whiteSpace: 'nowrap' },
  cardMeta: { fontSize: 11, color: '#9CA3AF', marginBottom: 4 },
  cardBot: { display: 'flex', justifyContent: 'space-between' },
  main: { flex: 1, background: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(0,0,0,.08)', minHeight: 500, overflow: 'hidden' },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 500, textAlign: 'center', padding: 40 },
  emptyTitle: { fontWeight: 800, fontSize: 22, color: '#1F2937', margin: '16px 0 8px' },
  emptySub: { color: '#9CA3AF', fontSize: 14 },
  detail: { padding: 28 },
  dHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, paddingBottom: 20, borderBottom: '1.5px solid #F3F4F6' },
  dTitle: { fontWeight: 800, fontSize: 24, color: '#1F2937', margin: '0 0 6px' },
  dSub: { color: '#9CA3AF', fontSize: 13, margin: 0 },
  bigPill: { display: 'flex', alignItems: 'center', padding: '8px 18px', borderRadius: 30, fontWeight: 700, fontSize: 15 },
  progress: { display: 'flex', alignItems: 'center', background: '#F9FAFB', borderRadius: 12, padding: '16px 20px', marginBottom: 20, overflowX: 'auto' },
  step: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 80 },
  dot: { width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 },
  stepLabel: { fontSize: 11, textAlign: 'center', whiteSpace: 'nowrap' },
  line: { flex: 1, height: 3, minWidth: 20, borderRadius: 2, margin: '0 4px', marginBottom: 22 },
  actionRow: { display: 'flex', alignItems: 'center', marginBottom: 20 },
  actionBtn: { padding: '12px 28px', borderRadius: 10, background: 'linear-gradient(90deg,#059669,#047857)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', cursor: 'pointer', boxShadow: '0 4px 14px rgba(5,150,105,.3)', transition: 'all .2s' },
  cards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))', gap: 16, marginBottom: 20 },
  infoCard: { border: '1.5px solid #F3F4F6', borderRadius: 12, overflow: 'hidden', background: '#FAFAFA' },
  cardHdr: { display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', background: 'linear-gradient(90deg,#F0FDF4,#ECFDF5)', borderBottom: '1px solid #D1FAE5' },
  cardHdrTitle: { fontWeight: 700, fontSize: 14, color: '#1F2937', margin: 0 },
  cardBody: { padding: '14px 16px' },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  lbl: { fontSize: 12, color: '#9CA3AF', fontWeight: 500 },
  val: { fontSize: 13, color: '#1F2937', fontWeight: 600, textAlign: 'right', maxWidth: '55%' },
  hr: { height: 1, background: '#F3F4F6', margin: '8px 0' },
  personRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 },
  pAvatar: { width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16, color: '#fff', flexShrink: 0 },
  pName: { fontWeight: 700, fontSize: 14, color: '#1F2937' },
  pEmail: { fontSize: 11, color: '#9CA3AF' },
  banner: { display: 'flex', alignItems: 'flex-start', padding: '16px 20px', borderRadius: 10 },
};

export default OrderMessage;
