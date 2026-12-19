import { useEffect, useState } from 'react';
import {
  getIncidents,
  createIncident,
  updateIncidentStatus,
  deleteIncident,
} from './services/api';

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
  Critical: { bg: '#fee2e2', text: '#b91c1c', border: '#ef4444' },
  High: { bg: '#ffedd5', text: '#c2410c', border: '#f97316' },
  Medium: { bg: '#fef3c7', text: '#b45309', border: '#f59e0b' },
  Low: { bg: '#dcfce7', text: '#15803d', border: '#22c55e' },
};

const getElapsedMinutes = (dateStr, now) => {
  return Math.max(0, Math.floor((now - new Date(dateStr).getTime()) / 60000));
};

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
  if (item.status === 'Resolved') return 'SLA Met / Closed';
  const elapsed = getElapsedMinutes(item.createdAt, now);
  const limit = SLA_MINUTES[item.severity] || 240;
  const diff = limit - elapsed;
  return diff >= 0 ? `${diff}m left` : `Breached by ${Math.abs(diff)}m`;
};

export default function App() {
  const [allIncidents, setAllIncidents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await getIncidents();
      setAllIncidents(data);
    } catch {
      setError('Failed to load incidents. Make sure backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.service.trim()) {
      setError('Title and Service Name are required.');
      return;
    }
    try {
      setError('');
      await createIncident(form);
      setForm(EMPTY_FORM);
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
    if (!window.confirm('Delete this incident?')) return;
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

  // Mean Time To Resolve (MTTR)
  const resolvedWithTime = resolvedItems.filter((i) => i.resolvedAt);
  const avgMttr =
    resolvedWithTime.length > 0
      ? Math.round(
          resolvedWithTime.reduce((sum, i) => {
            return sum + Math.max(1, (new Date(i.resolvedAt) - new Date(i.createdAt)) / 60000);
          }, 0) / resolvedWithTime.length
        )
      : 0;

  // Filtered view
  const filteredIncidents = allIncidents.filter((item) => {
    const matchStatus = statusFilter === 'All' || item.status === statusFilter;
    const matchSeverity = severityFilter === 'All' || item.severity === severityFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      item.title.toLowerCase().includes(q) ||
      item.service.toLowerCase().includes(q);
    return matchStatus && matchSeverity && matchSearch;
  });

  // One-click CSV export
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
    <div style={{ maxWidth: 1040, margin: '0 auto', padding: '24px', fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>OpsPulse — SLA & Incident Tracker</h1>
          <p style={{ color: '#555', marginTop: 4, marginBottom: 0 }}>
            Real-time cloud incident monitoring with SLA tracking, MTTR metrics, service health & audit timeline.
          </p>
        </div>
        <button onClick={handleExportCsv} style={btnSecondary} disabled={filteredIncidents.length === 0}>
          ↓ Export CSV
        </button>
      </header>

      {/* Global Stats + MTTR */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 24 }}>
        <div style={cardStyle}>
          <div style={{ color: '#666', fontSize: 12 }}>Total Incidents</div>
          <div style={{ fontSize: 26, fontWeight: 700 }}>{totalCount}</div>
        </div>
        <div style={cardStyle}>
          <div style={{ color: '#c2410c', fontSize: 12 }}>Active (Open)</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#c2410c' }}>{openCount}</div>
        </div>
        <div style={{ ...cardStyle, borderColor: breachedCount > 0 ? '#ef4444' : '#e2e8f0' }}>
          <div style={{ color: '#b91c1c', fontSize: 12 }}>SLA Breached</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#b91c1c' }}>{breachedCount}</div>
        </div>
        <div style={cardStyle}>
          <div style={{ color: '#15803d', fontSize: 12 }}>Resolved</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#15803d' }}>{resolvedCount}</div>
        </div>
        <div style={cardStyle}>
          <div style={{ color: '#1d4ed8', fontSize: 12 }}>Avg MTTR</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#1d4ed8' }}>{avgMttr}m</div>
        </div>
      </div>

      {/* Service Health Overview */}
      {allIncidents.length > 0 && (
        <div style={{ ...cardStyle, marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 10 }}>
            Service Health Overview
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {[...new Set(allIncidents.map((i) => i.service))].map((svc) => {
              const active = allIncidents.filter((i) => i.service === svc && i.status !== 'Resolved');
              const isCritical = active.some((i) => i.severity === 'Critical' || isSlaBreached(i, now));
              const bg = active.length === 0 ? '#dcfce7' : isCritical ? '#fee2e2' : '#fef3c7';
              const color = active.length === 0 ? '#15803d' : isCritical ? '#b91c1c' : '#b45309';
              const label = active.length === 0 ? 'Healthy' : isCritical ? 'Outage / Critical' : 'Degraded';
              return (
                <div key={svc} style={{ padding: '6px 12px', borderRadius: 20, background: bg, color, fontSize: 13, fontWeight: 600 }}>
                  {svc}: {label}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div style={{ background: '#fdecea', color: '#c0392b', padding: 12, borderRadius: 6, marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* Create Form */}
      <form onSubmit={handleSubmit} style={{ ...cardStyle, marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Log New Incident</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 160px', gap: 10, marginBottom: 10 }}>
          <input
            placeholder="Incident title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            style={inputStyle}
          />
          <input
            placeholder="Service name (e.g., Auth API) *"
            value={form.service}
            onChange={(e) => setForm({ ...form, service: e.target.value })}
            style={inputStyle}
          />
          <select
            value={form.severity}
            onChange={(e) => setForm({ ...form, severity: e.target.value })}
            style={inputStyle}
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Critical</option>
          </select>
        </div>
        <textarea
          placeholder="Short description / impact (optional)"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={2}
          style={{ ...inputStyle, width: '100%', boxSizing: 'border-box', marginBottom: 10 }}
        />
        <button type="submit" style={btnPrimary}>
          + Log Incident
        </button>
      </form>

      {/* Search & Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          placeholder="Search by title or service..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ ...inputStyle, flex: 1, minWidth: 200 }}
        />
        <label style={{ fontSize: 14 }}>
          Status:{' '}
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={inputStyle}>
            <option>All</option>
            <option>Open</option>
            <option>Investigating</option>
            <option>Resolved</option>
          </select>
        </label>
        <label style={{ fontSize: 14 }}>
          Severity:{' '}
          <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} style={inputStyle}>
            <option>All</option>
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Critical</option>
          </select>
        </label>
      </div>

      {/* Incident List */}
      {loading ? (
        <p>Loading incidents...</p>
      ) : filteredIncidents.length === 0 ? (
        <p style={{ color: '#666' }}>No matching incidents found.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredIncidents.map((item) => {
            const sev = SEVERITY_COLORS[item.severity] || SEVERITY_COLORS.Medium;
            const breached = isSlaBreached(item, now);
            return (
              <div
                key={item._id}
                style={{
                  ...cardStyle,
                  borderLeft: `4px solid ${breached ? '#b91c1c' : item.status === 'Resolved' ? '#15803d' : sev.border}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {item.title}
                    <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 12, background: sev.bg, color: sev.text }}>
                      {item.severity}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        padding: '2px 8px',
                        borderRadius: 12,
                        background: breached ? '#b91c1c' : '#eef2f7',
                        color: breached ? '#fff' : '#334155',
                        fontWeight: breached ? 700 : 500,
                      }}
                    >
                      {getSlaStatusText(item, now)}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>
                    Service: <strong>{item.service}</strong> • Logged: {formatTimeAgo(item.createdAt, now)} • SLA: {SLA_MINUTES[item.severity]}m
                  </div>
                  {item.description && (
                    <p style={{ margin: '6px 0 0', fontSize: 14, color: '#333' }}>{item.description}</p>
                  )}
                  {item.resolutionNote && (
                    <div style={{ marginTop: 8, fontSize: 13, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: '6px 10px', borderRadius: 6 }}>
                      <strong>Post-mortem Fix:</strong> {item.resolutionNote}
                    </div>
                  )}
                  {item.history && item.history.length > 0 && (
                    <details style={{ marginTop: 8, fontSize: 12, color: '#475569' }}>
                      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                        View Audit Timeline ({item.history.length})
                      </summary>
                      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                        {item.history.map((h, idx) => (
                          <li key={idx}>
                            <strong>{h.status}</strong> — {h.note} ({new Date(h.timestamp).toLocaleTimeString()})
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 140 }}>
                  <select
                    value={item.status}
                    onChange={(e) => handleStatusChange(item._id, e.target.value)}
                    style={inputStyle}
                  >
                    <option>Open</option>
                    <option>Investigating</option>
                    <option>Resolved</option>
                  </select>
                  <button onClick={() => handleCopySummary(item)} style={{ ...btnSecondary, padding: '6px 10px', fontSize: 12 }}>
                    Copy Update
                  </button>
                  <button onClick={() => handleDelete(item._id)} style={btnDanger}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const cardStyle = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 8,
  padding: 16,
};

const inputStyle = {
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid #cbd5e1',
  fontSize: 14,
};

const btnPrimary = {
  background: '#111827',
  color: '#fff',
  border: 'none',
  padding: '9px 16px',
  borderRadius: 6,
  cursor: 'pointer',
  fontWeight: 600,
};

const btnSecondary = {
  background: '#fff',
  color: '#111827',
  border: '1px solid #cbd5e1',
  padding: '8px 14px',
  borderRadius: 6,
  cursor: 'pointer',
  fontWeight: 600,
};

const btnDanger = {
  background: '#fff',
  color: '#c0392b',
  border: '1px solid #e5b7b3',
  padding: '6px 10px',
  borderRadius: 6,
  cursor: 'pointer',
};
