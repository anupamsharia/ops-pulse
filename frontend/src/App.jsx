import { useEffect, useState } from 'react';
import {
  getIncidents,
  createIncident,
  updateIncidentStatus,
  deleteIncident,
} from './services/api';

const ROLES = [
  {
    id: 'reporter',
    name: 'Reporter (L1 Support)',
    email: 'reporter@opspulse.com',
    desc: 'Can only log new incidents and view dashboard.',
    canCreate: true,
    canUpdate: false,
    canDelete: false,
    canExport: false,
  },
  {
    id: 'engineer',
    name: 'Incident Responder (SRE)',
    email: 'engineer@opspulse.com',
    desc: 'Can investigate, resolve incidents & copy updates.',
    canCreate: false,
    canUpdate: true,
    canDelete: false,
    canExport: true,
  },
  {
    id: 'admin',
    name: 'Incident Lead (Admin)',
    email: 'admin@opspulse.com',
    desc: 'Full access: log, update, delete & export reports.',
    canCreate: true,
    canUpdate: true,
    canDelete: true,
    canExport: true,
  },
];

const EMPTY_FORM = {
  title: '',
  service: '',
  severity: 'Medium',
  description: '',
};

const SLA_MINUTES = {
  Critical: 15,
  High: 60,
  Medium: 240,
  Low: 1440,
};

const SEVERITY_COLORS = {
  Critical: { bg: '#fef2f2', text: '#b91c1c', border: '#dc2626' },
  High: { bg: '#fff7ed', text: '#c2410c', border: '#f97316' },
  Medium: { bg: '#fffbeb', text: '#b45309', border: '#f59e0b' },
  Low: { bg: '#f0fdf4', text: '#15803d', border: '#22c55e' },
};

const getElapsedMinutes = (dateStr, now) =>
  Math.max(0, Math.floor((now - new Date(dateStr).getTime()) / 60000));

const isSlaBreached = (item, now) => {
  if (item.status === 'Resolved') return false;
  return getElapsedMinutes(item.createdAt, now) > (SLA_MINUTES[item.severity] || 240);
};

const formatTimeAgo = (dateStr, now) => {
  const mins = getElapsedMinutes(dateStr, now);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const getSlaStatusText = (item, now) => {
  if (item.status === 'Resolved') return 'SLA Closed';
  const elapsed = getElapsedMinutes(item.createdAt, now);
  const limit = SLA_MINUTES[item.severity] || 240;
  const diff = limit - elapsed;
  return diff >= 0 ? `${diff}m left` : `Breached by ${Math.abs(diff)}m`;
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('opspulse_role');
    return ROLES.find((r) => r.id === saved) || null;
  });

  const [allIncidents, setAllIncidents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());

  const handleLogin = (role) => {
    localStorage.setItem('opspulse_role', role.id);
    setCurrentUser(role);
    setError('');
  };

  const handleLogout = () => {
    localStorage.removeItem('opspulse_role');
    setIsModalOpen(false);
    setStatusFilter('All');
    setSeverityFilter('All');
    setSearchQuery('');
    setError('');
    setCurrentUser(null);
  };

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await getIncidents();
      setAllIncidents(data);
    } catch {
      setError('Failed to load incidents. Make sure the backend server is running on port 5000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    fetchAll();
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [currentUser]);

  // Main Login Page (Split Enterprise Layout)
  if (!currentUser) {
    return (
      <div className="login-page">
        {/* Left Branding Panel */}
        <section className="login-hero">
          <div className="brand">
            <div className="brand-mark">OP</div>
            <div>
              <div className="brand-title" style={{ color: '#f8fafc' }}>OpsPulse</div>
              <div className="brand-sub">SLA & Incident Command Center</div>
            </div>
          </div>

          <div>
            <div className="login-hero-badge">
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#60a5fa' }} />
              Real-Time Incident Operations
            </div>
            <h1 className="login-hero-title">
              Track outages, protect SLAs, and resolve faster.
            </h1>
            <p className="login-hero-desc">
              A centralized command console for support, SRE, and engineering leads to manage incidents from report to post-mortem.
            </p>
            <div className="hero-features">
              <div className="hero-feature-item">
                <span className="hero-feature-dot" />
                <span>Live SLA countdowns with automatic breach detection & MTTR metrics</span>
              </div>
              <div className="hero-feature-item">
                <span className="hero-feature-dot" />
                <span>Service health visibility and complete chronological audit timelines</span>
              </div>
              <div className="hero-feature-item">
                <span className="hero-feature-dot" />
                <span>Role-based access workflows for Reporter, Responder, and Admin teams</span>
              </div>
            </div>
          </div>

          <div className="login-footer-meta">
            OpsPulse Workspace 
          </div>
        </section>

        {/* Right Role Selection Panel */}
        <section className="login-panel">
          <div className="login-card">
            <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
              Sign in to Workspace
            </h2>
            <p style={{ margin: '0 0 22px', fontSize: 13.5, color: '#64748b' }}>
              Choose a role below to launch the dashboard.
            </p>

            {ROLES.map((role) => (
              <button key={role.id} className="role-option" onClick={() => handleLogin(role)}>
                <div>
                  <div className="role-option-header">
                    <span className="role-name">{role.name}</span>
                    <span className="role-tag">
                      {role.id === 'reporter' ? 'Create' : role.id === 'engineer' ? 'Resolve' : 'Full Access'}
                    </span>
                  </div>
                  <div className="role-desc">{role.desc}</div>
                </div>
                <span className="role-arrow">→</span>
              </button>
            ))}

            <p className="login-note">
              Demo RBAC environment · Click any role to enter (no password required)
            </p>
          </div>
        </section>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.service.trim()) {
      setError('Incident Title and Service Name are required.');
      return;
    }
    try {
      setError('');
      await createIncident(form);
      setForm(EMPTY_FORM);
      setIsModalOpen(false);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create incident.');
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    let resolutionNote = '';
    if (newStatus === 'Resolved') {
      const note = window.prompt('Optional: Enter Root Cause / Fix Note for post-mortem:', '');
      if (note === null) return;
      resolutionNote = note;
    }
    try {
      await updateIncidentStatus(id, newStatus, resolutionNote);
      fetchAll();
    } catch {
      setError('Failed to update status.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this incident permanently?')) return;
    try {
      await deleteIncident(id);
      fetchAll();
    } catch {
      setError('Failed to delete incident.');
    }
  };

  const handleCopySummary = (item) => {
    const text = `[OpsPulse Incident Update]\nTitle: ${item.title}\nService: ${item.service}\nSeverity: ${item.severity}\nStatus: ${item.status} (${getSlaStatusText(item, now)})\nDetails: ${item.description || 'N/A'}`;
    navigator.clipboard.writeText(text);
    alert('Incident summary copied for Slack/Teams!');
  };

  // Global metrics
  const totalCount = allIncidents.length;
  const openCount = allIncidents.filter((i) => i.status !== 'Resolved').length;
  const breachedCount = allIncidents.filter((i) => isSlaBreached(i, now)).length;
  const resolvedItems = allIncidents.filter((i) => i.status === 'Resolved');
  const resolvedCount = resolvedItems.length;

  const resolvedWithTime = resolvedItems.filter((i) => i.resolvedAt);
  const avgMttr =
    resolvedWithTime.length > 0
      ? Math.round(
          resolvedWithTime.reduce(
            (sum, i) => sum + Math.max(1, (new Date(i.resolvedAt) - new Date(i.createdAt)) / 60000),
            0
          ) / resolvedWithTime.length
        )
      : 0;

  const filteredIncidents = allIncidents.filter((item) => {
    const matchStatus = statusFilter === 'All' || item.status === statusFilter;
    const matchSeverity = severityFilter === 'All' || item.severity === severityFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      item.title.toLowerCase().includes(q) || item.service.toLowerCase().includes(q);
    return matchStatus && matchSeverity && matchSearch;
  });

  const handleExportCsv = () => {
    const headers = ['Title', 'Service', 'Severity', 'Status', 'Created At', 'Resolved At', 'Resolution Note'];
    const rows = filteredIncidents.map((i) => [
      `"${i.title.replace(/"/g, '""')}"`,
      `"${i.service.replace(/"/g, '""')}"`,
      i.severity,
      i.status,
      new Date(i.createdAt).toLocaleString(),
      i.resolvedAt ? new Date(i.resolvedAt).toLocaleString() : '',
      `"${(i.resolutionNote || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'opspulse-incidents.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* Dark Enterprise Navbar */}
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <div className="brand-mark">OP</div>
            <div>
              <h1 className="brand-title">OpsPulse</h1>
              <p className="brand-sub">SLA & Incident Command Center</p>
            </div>
          </div>
          <div className="nav-actions">
            <span className="user-pill">{currentUser.name}</span>
            {currentUser.canExport && (
              <button
                className="btn btn-ghost-dark"
                onClick={handleExportCsv}
                disabled={filteredIncidents.length === 0}
              >
                ↓ Export CSV
              </button>
            )}
            {currentUser.canCreate && (
              <button className="btn btn-accent" onClick={() => setIsModalOpen(true)}>
                + New Incident
              </button>
            )}
            <button className="btn btn-ghost-dark" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {/* KPI Strip */}
        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Total Incidents</div>
            <div className="kpi-value">{totalCount}</div>
          </div>
          <div className="kpi-card kpi-open">
            <div className="kpi-label">Active (Open)</div>
            <div className="kpi-value" style={{ color: '#c2410c' }}>{openCount}</div>
          </div>
          <div className={`kpi-card kpi-breach ${breachedCount > 0 ? 'alert' : ''}`}>
            <div className="kpi-label">SLA Breached</div>
            <div className="kpi-value" style={{ color: '#dc2626' }}>{breachedCount}</div>
          </div>
          <div className="kpi-card kpi-resolved">
            <div className="kpi-label">Resolved</div>
            <div className="kpi-value" style={{ color: '#16a34a' }}>{resolvedCount}</div>
          </div>
          <div className="kpi-card kpi-mttr">
            <div className="kpi-label">Avg MTTR</div>
            <div className="kpi-value" style={{ color: '#2563eb' }}>{avgMttr}m</div>
          </div>
        </section>

        {/* Service Health Bar */}
        {allIncidents.length > 0 && (
          <section className="health-bar">
            <span className="health-label">Service Health</span>
            <div className="health-list">
              {[...new Set(allIncidents.map((i) => i.service))].map((svc) => {
                const active = allIncidents.filter((i) => i.service === svc && i.status !== 'Resolved');
                const isCritical = active.some((i) => i.severity === 'Critical' || isSlaBreached(i, now));
                const stateClass = active.length === 0 ? 'healthy' : isCritical ? 'critical' : 'degraded';
                const label = active.length === 0 ? 'Healthy' : isCritical ? 'Critical' : 'Degraded';
                return (
                  <span key={svc} className={`health-pill ${stateClass}`}>
                    <span className="health-dot" />
                    {svc}: {label}
                  </span>
                );
              })}
            </div>
          </section>
        )}

        {error && <div className="error-banner">{error}</div>}

        {/* Full-Width Incidents Panel */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Incidents <span className="panel-count">({filteredIncidents.length})</span>
              </h2>
            </div>
            <div className="toolbar">
              <input
                className="input search-input"
                placeholder="Search title or service..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select
                className="select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Open">Open</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved</option>
              </select>
              <select
                className="select"
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
              >
                <option value="All">All Severity</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading incidents...</div>
          ) : filteredIncidents.length === 0 ? (
            <div className="empty-state">No matching incidents found.</div>
          ) : (
            <div className="incident-list">
              {filteredIncidents.map((item) => {
                const sev = SEVERITY_COLORS[item.severity] || SEVERITY_COLORS.Medium;
                const breached = isSlaBreached(item, now);
                const borderColor = breached
                  ? '#dc2626'
                  : item.status === 'Resolved'
                  ? '#16a34a'
                  : sev.border;

                return (
                  <article
                    key={item._id}
                    className="incident-row"
                    style={{ borderLeftColor: borderColor }}
                  >
                    <div className="incident-main">
                      <div className="incident-header">
                        <h3 className="incident-title">{item.title}</h3>
                        <span className="badge" style={{ background: sev.bg, color: sev.text }}>
                          {item.severity}
                        </span>
                        <span className={`badge ${breached ? 'badge-breached' : 'badge-sla'}`}>
                          {getSlaStatusText(item, now)}
                        </span>
                        <span className="badge badge-sla">{item.status}</span>
                      </div>

                      <div className="incident-meta">
                        <strong>{item.service}</strong> · Logged {formatTimeAgo(item.createdAt, now)} · SLA {SLA_MINUTES[item.severity]}m
                      </div>

                      {item.description && <p className="incident-desc">{item.description}</p>}

                      {item.resolutionNote && (
                        <div className="postmortem-box">
                          <strong>Post-mortem Fix:</strong> {item.resolutionNote}
                        </div>
                      )}

                      {item.history && item.history.length > 0 && (
                        <details className="timeline">
                          <summary>Audit Timeline ({item.history.length})</summary>
                          <ul className="timeline-list">
                            {item.history.map((h, idx) => (
                              <li key={idx}>
                                <strong>{h.status}</strong> — {h.note} ({new Date(h.timestamp).toLocaleTimeString()})
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>

                    <div className="incident-actions">
                      {currentUser.canUpdate && (
                        <select
                          className="select"
                          value={item.status}
                          onChange={(e) => handleStatusChange(item._id, e.target.value)}
                        >
                          <option>Open</option>
                          <option>Investigating</option>
                          <option>Resolved</option>
                        </select>
                      )}
                      <button className="btn btn-secondary" onClick={() => handleCopySummary(item)}>
                        Copy
                      </button>
                      {currentUser.canDelete && (
                        <button className="btn btn-danger" onClick={() => handleDelete(item._id)}>
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Modal for Logging New Incident */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Log New Incident</h3>
              <button
                className="btn btn-secondary"
                style={{ padding: '4px 10px' }}
                onClick={() => setIsModalOpen(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Incident Title *</label>
                  <input
                    className="input"
                    placeholder="e.g., API Gateway Timeout"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Affected Service *</label>
                  <input
                    className="input"
                    placeholder="e.g., Auth Service"
                    value={form.service}
                    onChange={(e) => setForm({ ...form, service: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity & SLA</label>
                  <select
                    className="select"
                    value={form.severity}
                    onChange={(e) => setForm({ ...form, severity: e.target.value })}
                  >
                    <option value="Low">Low (24h SLA)</option>
                    <option value="Medium">Medium (4h SLA)</option>
                    <option value="High">High (1h SLA)</option>
                    <option value="Critical">Critical (15m SLA)</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Impact / Description</label>
                  <textarea
                    className="textarea"
                    placeholder="Short summary of impact or symptoms..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-accent">
                  Log Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
