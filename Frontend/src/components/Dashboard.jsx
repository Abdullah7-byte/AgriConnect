import { faEnvelope, faHome, faMapMarkerAlt, faUser, faBox, faPen, faShoppingCart, faSeedling } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import React, { useState, useEffect } from 'react';

// ── inline keyframe injection ──────────────────────────────────────
if (!document.getElementById('dash-spin')) {
  const s = document.createElement('style');
  s.id = 'dash-spin';
  s.textContent = `@keyframes dashSpin{to{transform:rotate(360deg)}}`;
  document.head.appendChild(s);
}

const STATUS_COLOR = (s) => {
  if (!s) return '#9CA3AF';
  if (s === 'Delivered') return '#065F46';
  if (s === 'Shipped') return '#7C3AED';
  if (s === 'Processing') return '#1D4ED8';
  return '#B45309'; // Order Placed / legacy
};
const STATUS_BG = (s) => {
  if (!s) return '#F3F4F6';
  if (s === 'Delivered') return '#ECFDF5';
  if (s === 'Shipped') return '#F5F3FF';
  if (s === 'Processing') return '#EFF6FF';
  return '#FFFBEB';
};

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const Dashboard = () => {
  const [farmerData,   setFarmerData]   = useState({});
  const [farmAddress,  setFarmAddress]  = useState({});
  const [orders,       setOrders]       = useState([]);
  const [products,     setProducts]     = useState([]);
  const [blogs,        setBlogs]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const farmerID = localStorage.getItem('FarmerId');
        if (!farmerID) { setError('Not logged in as farmer.'); setLoading(false); return; }

        const [res, postsRes] = await Promise.all([
          axios.get(`${API}/currentFarmerData?FarmerID=${farmerID}`),
          axios.get(`${API}/currentFarmerDataPosts?FarmerID=${farmerID}`),
        ]);

        if (res.status === 200) {
          const d = res.data.farmerData;
          setFarmerData(d);
          // ✅ safe: guard against missing farmLocation
          setFarmAddress(Array.isArray(d.farmLocation) && d.farmLocation.length > 0 ? d.farmLocation[0] : {});
          // ✅ safe: guard against missing order array
          setOrders(Array.isArray(d.order) ? d.order : []);
          setProducts(Array.isArray(d.productSell) ? d.productSell : []);
        }
        if (postsRes.status === 200) {
          setBlogs(Array.isArray(postsRes.data.Blog) ? postsRes.data.Blog : []);
        }
      } catch (err) {
        console.error('Dashboard load error:', err);
        setError('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16, fontFamily: "'Inter',sans-serif" }}>
      <div style={{ width: 48, height: 48, border: '4px solid #E5E7EB', borderTop: '4px solid #059669', borderRadius: '50%', animation: 'dashSpin .8s linear infinite' }} />
      <p style={{ color: '#6B7280', fontSize: 15 }}>Loading your dashboard…</p>
    </div>
  );

  if (error) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', fontFamily: "'Inter',sans-serif" }}>
      <p style={{ color: '#DC2626', fontSize: 16 }}>{error}</p>
    </div>
  );

  const pendingOrders  = orders.filter(o => !o.status || o.status === 'Order Placed' || o.status === 'Pending').length;
  const deliveredOrders = orders.filter(o => o.status === 'Delivered').length;

  return (
    <div style={S.page}>
      {/* ── Page header ── */}
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>Welcome back, {farmerData.firstName || 'Farmer'} 👋</h1>
          <p style={S.pageSub}>Here's what's happening on your farm today</p>
        </div>
        <a href="/OrderMessage" style={S.manageBtn}>Manage Orders →</a>
      </div>

      {/* ── Stat cards ── */}
      <div style={S.statsRow}>
        {[
          { label: 'Total Orders',     value: orders.length,    icon: faShoppingCart, color: '#1D4ED8', bg: '#EFF6FF' },
          { label: 'Pending',          value: pendingOrders,    icon: faShoppingCart, color: '#B45309', bg: '#FFFBEB' },
          { label: 'Delivered',        value: deliveredOrders,  icon: faBox,          color: '#065F46', bg: '#ECFDF5' },
          { label: 'Products Listed',  value: products.length,  icon: faSeedling,     color: '#7C3AED', bg: '#F5F3FF' },
          { label: 'Blog Posts',       value: blogs.length,     icon: faPen,          color: '#0369A1', bg: '#F0F9FF' },
        ].map(({ label, value, icon, color, bg }) => (
          <div key={label} style={S.statCard}>
            <div style={{ ...S.statIcon, background: bg, color }}>
              <FontAwesomeIcon icon={icon} />
            </div>
            <div>
              <div style={S.statValue}>{value}</div>
              <div style={S.statLabel}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={S.grid2}>
        {/* ── Profile card ── */}
        <div style={S.card}>
          <div style={S.cardHead}><FontAwesomeIcon icon={faUser} style={{ color: '#059669' }} /><span style={S.cardTitle}>Your Profile</span></div>
          <div style={S.profileRow}>
            <div style={S.profileAvatar}>{farmerData.firstName?.[0] || 'F'}</div>
            <div>
              <div style={S.profileName}>{farmerData.firstName} {farmerData.lastName}</div>
              <div style={S.profileSub}>{farmerData.farmName}</div>
            </div>
          </div>
          <div style={S.divider} />
          {[
            [faEnvelope,      'Email',    farmerData.email],
            [faHome,          'Farm',     farmerData.farmName],
            [faMapMarkerAlt,  'Location', farmAddress.district
              ? `${farmAddress.district}, ${farmAddress.state} – ${farmAddress.pincode}`
              : 'Not set'],
          ].map(([ico, lbl, val]) => (
            <div key={lbl} style={S.infoRow}>
              <div style={S.infoIcon}><FontAwesomeIcon icon={ico} /></div>
              <div><span style={S.infoLbl}>{lbl}</span><div style={S.infoVal}>{val || '—'}</div></div>
            </div>
          ))}
        </div>

        {/* ── Recent Orders ── */}
        <div style={S.card}>
          <div style={S.cardHead}><FontAwesomeIcon icon={faShoppingCart} style={{ color: '#059669' }} /><span style={S.cardTitle}>Recent Orders</span><span style={S.countBadge}>{orders.length}</span></div>
          {orders.length === 0 ? (
            <div style={S.emptyMsg}>📭 No orders yet</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={S.table}>
                <thead><tr style={S.thead}>
                  <th style={S.th}>Order ID</th>
                  <th style={S.th}>Product</th>
                  <th style={S.th}>Qty</th>
                  <th style={S.th}>Status</th>
                </tr></thead>
                <tbody>
                  {orders.slice().reverse().slice(0, 8).map((o, i) => (
                    <tr key={i} style={i % 2 === 0 ? S.trEven : S.trOdd}>
                      <td style={S.td}>#{o._id?.slice(-6).toUpperCase()}</td>
                      <td style={S.td}>{o.title}</td>
                      <td style={S.td}>{o.quantity} kg</td>
                      <td style={S.td}>
                        <span style={{ ...S.statusPill, color: STATUS_COLOR(o.status), background: STATUS_BG(o.status) }}>
                          {o.status || 'Order Placed'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div style={S.grid3}>
        {/* ── Products ── */}
        <div style={S.card}>
          <div style={S.cardHead}><FontAwesomeIcon icon={faSeedling} style={{ color: '#059669' }} /><span style={S.cardTitle}>My Products</span><span style={S.countBadge}>{products.length}</span></div>
          {products.length === 0 ? <div style={S.emptyMsg}>No products listed yet</div> : (
            <table style={S.table}>
              <thead><tr style={S.thead}>
                <th style={S.th}>Title</th><th style={S.th}>Rate</th><th style={S.th}>Qty</th>
              </tr></thead>
              <tbody>
                {products.slice(0, 6).map((p, i) => (
                  <tr key={i} style={i % 2 === 0 ? S.trEven : S.trOdd}>
                    <td style={S.td}>{p.title}</td>
                    <td style={S.td}>₹{p.rate}/kg</td>
                    <td style={S.td}>{p.quantity} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <a href="/userProducts" style={S.viewAll}>View all products →</a>
        </div>

        {/* ── Blogs ── */}
        <div style={S.card}>
          <div style={S.cardHead}><FontAwesomeIcon icon={faPen} style={{ color: '#059669' }} /><span style={S.cardTitle}>My Blog Posts</span><span style={S.countBadge}>{blogs.length}</span></div>
          {blogs.length === 0 ? <div style={S.emptyMsg}>No blog posts yet</div> : (
            <table style={S.table}>
              <thead><tr style={S.thead}>
                <th style={S.th}>Title</th><th style={S.th}>Likes</th>
              </tr></thead>
              <tbody>
                {blogs.slice(0, 6).map((b, i) => (
                  <tr key={i} style={i % 2 === 0 ? S.trEven : S.trOdd}>
                    <td style={S.td}>{b.title?.slice(0, 30)}{b.title?.length > 30 ? '…' : ''}</td>
                    <td style={S.td}>❤️ {b.likes ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <a href="/manage-blogs" style={S.viewAll}>Manage blogs →</a>
        </div>

        {/* ── Quick links ── */}
        <div style={S.card}>
          <div style={S.cardHead}><span style={S.cardTitle}>⚡ Quick Actions</span></div>
          <div style={S.quickGrid}>
            {[
              { href: '/OrderMessage',   label: 'Order Messages', emoji: '📦' },
              { href: '/userProducts',   label: 'Add Product',    emoji: '➕' },
              { href: '/manage-blogs',   label: 'Write Blog',     emoji: '✍️' },
              { href: '/connectGov',     label: 'AgriLinkGov',    emoji: '🏛️' },
              { href: '/crop-prediction',label: 'Crop AI',        emoji: '🌱' },
              { href: '/settings',       label: 'Settings',       emoji: '⚙️' },
            ].map(({ href, label, emoji }) => (
              <a key={href} href={href} style={S.quickBtn}>
                <span style={{ fontSize: 22 }}>{emoji}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginTop: 4 }}>{label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const S = {
  page: { minHeight: '100vh', background: '#F3F4F6', padding: '20px 20px 40px', fontFamily: "'Inter','Segoe UI',sans-serif", maxWidth: 1300, margin: '0 auto' },
  pageHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  pageTitle: { fontSize: 26, fontWeight: 800, color: '#111827', margin: '0 0 4px' },
  pageSub: { fontSize: 14, color: '#6B7280', margin: 0 },
  manageBtn: { padding: '10px 20px', background: 'linear-gradient(90deg,#059669,#047857)', color: '#fff', fontWeight: 700, borderRadius: 10, textDecoration: 'none', fontSize: 14, boxShadow: '0 4px 12px rgba(5,150,105,.25)', whiteSpace: 'nowrap' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14, marginBottom: 20 },
  statCard: { background: '#fff', borderRadius: 14, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 1px 8px rgba(0,0,0,.07)' },
  statIcon: { width: 44, height: 44, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 },
  statValue: { fontSize: 24, fontWeight: 800, color: '#111827', lineHeight: 1 },
  statLabel: { fontSize: 12, color: '#6B7280', marginTop: 3, fontWeight: 500 },
  grid2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 18, marginBottom: 18 },
  grid3: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 18 },
  card: { background: '#fff', borderRadius: 14, padding: '20px 22px', boxShadow: '0 1px 8px rgba(0,0,0,.07)' },
  cardHead: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottom: '1.5px solid #F3F4F6' },
  cardTitle: { fontWeight: 700, fontSize: 15, color: '#111827', flex: 1 },
  countBadge: { background: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: 12, padding: '2px 10px', borderRadius: 20 },
  profileRow: { display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 },
  profileAvatar: { width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg,#34D399,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 22, color: '#fff', flexShrink: 0 },
  profileName: { fontWeight: 700, fontSize: 16, color: '#111827' },
  profileSub: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  divider: { height: 1, background: '#F3F4F6', margin: '0 0 14px' },
  infoRow: { display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  infoIcon: { width: 32, height: 32, borderRadius: 8, background: '#F0FDF4', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  infoLbl: { fontSize: 11, color: '#9CA3AF', fontWeight: 500 },
  infoVal: { fontSize: 13, color: '#111827', fontWeight: 600, marginTop: 1 },
  emptyMsg: { textAlign: 'center', color: '#9CA3AF', padding: '30px 0', fontSize: 14 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  thead: { background: '#F9FAFB' },
  th: { textAlign: 'left', padding: '10px 12px', fontWeight: 600, color: '#6B7280', fontSize: 12, borderBottom: '1.5px solid #E5E7EB' },
  td: { padding: '10px 12px', color: '#374151', borderBottom: '1px solid #F3F4F6' },
  trEven: { background: '#fff' },
  trOdd: { background: '#FAFAFA' },
  statusPill: { fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 600 },
  viewAll: { display: 'inline-block', marginTop: 12, fontSize: 12, color: '#059669', fontWeight: 600, textDecoration: 'none' },
  quickGrid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 },
  quickBtn: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '14px 8px', borderRadius: 12, background: '#F9FAFB', border: '1.5px solid #E5E7EB', textDecoration: 'none', cursor: 'pointer', transition: 'all .2s', gap: 2 },
};

export default Dashboard;
