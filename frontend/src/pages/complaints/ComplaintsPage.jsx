import { useEffect, useState } from 'react';
import api from '../../api/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../../components/Icon.jsx';
import {
  Badge,
  EmptyState,
  ErrorBox,
  PageHeader,
  apiError,
  statusTone
} from '../../components/ui.jsx';

const emptyForm = { title: '', description: '', category: 'FACILITY' };

export default function ComplaintsPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'STAFF' || user?.role === 'ADMIN';
  const isAdmin = user?.role === 'ADMIN';

  const [complaints, setComplaints] = useState([]);
  const [staff, setStaff] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const load = () => {
    api
      .get('/complaints')
      .then((response) => setComplaints(response.data))
      .catch((err) => setError(apiError(err)));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    api.get('/users')
      .then((r) => setStaff(r.data.filter((u) => u.role === 'STAFF' || u.role === 'ADMIN')))
      .catch(() => { /* non-fatal: assignment dropdown just won't show */ });
  }, [isAdmin]);

  const create = async (event) => {
    event.preventDefault();
    setError('');
    try {
      if (editingId) {
        await api.put(`/complaints/${editingId}`, form);
      } else {
        await api.post('/complaints', form);
      }
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const startEdit = (c) => { setEditingId(c.id); setForm({ title: c.title, description: c.description, category: c.category }); };
  const cancelEdit = () => { setEditingId(null); setForm(emptyForm); };
  const remove = async (c) => {
    if (!window.confirm('Delete this complaint?')) return;
    setError('');
    try { await api.delete(`/complaints/${c.id}`); if (editingId === c.id) cancelEdit(); load(); }
    catch (err) { setError(apiError(err)); }
  };

  const assignToMe = async (complaint) => {
    try {
      await api.patch(`/complaints/${complaint.id}/assign`);
      load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const assignToUser = async (complaint, assigneeId) => {
    setError('');
    try {
      await api.patch(`/complaints/${complaint.id}/assign`, { assigneeId: Number(assigneeId) });
      load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const changeStatus = async (complaint, status) => {
    try {
      await api.patch(`/complaints/${complaint.id}/status`, { status });
      load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const openCount = complaints.filter((c) => c.status === 'OPEN').length;
  const myAssigned = canManage ? complaints.filter((c) => c.assignedToId === user?.id) : [];

  const renderComplaint = (complaint, showActions) => (
    <article className="list-item" key={complaint.id}>
      <div className="item-top">
        <h4 className="item-title">
          <span className="mono">{complaint.referenceCode}</span> — {complaint.title}
        </h4>
        <Badge tone={statusTone(complaint.status)}>{complaint.status}</Badge>
      </div>
      <p className="item-body">{complaint.description}</p>
      <div className="item-meta">
        <span>{complaint.category}</span>
        <span>
          <Icon name="users" size={13} /> {complaint.createdByName}
        </span>
        {complaint.assignedToName && (
          <span>Assigned to {complaint.assignedToName}</span>
        )}
      </div>
      {(showActions && (canManage || complaint.createdById === user?.id)) && (
        <div className="item-actions">
          {complaint.createdById === user?.id && (
            <>
              <button className="btn btn-sm" onClick={() => startEdit(complaint)}>Edit</button>
              <button className="btn btn-sm btn-danger" onClick={() => remove(complaint)}>Delete</button>
            </>
          )}
          {canManage && !complaint.assignedToId && (
            <button className="btn btn-sm" onClick={() => assignToMe(complaint)}>
              <Icon name="check" size={13} /> Assign to me
            </button>
          )}
          {isAdmin && staff.length > 0 && (
            <select
              aria-label={`Assign ${complaint.referenceCode}`}
              value={complaint.assignedToId ? String(complaint.assignedToId) : ''}
              onChange={(e) => { if (e.target.value) assignToUser(complaint, e.target.value); }}
            >
              <option value="">Assign to staff…</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} ({s.role})</option>
              ))}
            </select>
          )}
          {(isAdmin || complaint.assignedToId === user?.id) && (
            <select
              aria-label={`Status for ${complaint.referenceCode}`}
              value={complaint.status}
              onChange={(e) => changeStatus(complaint, e.target.value)}
            >
              <option>OPEN</option>
              <option>IN_PROGRESS</option>
              <option>RESOLVED</option>
              <option>REJECTED</option>
            </select>
          )}
        </div>
      )}
    </article>
  );

  return (
    <>
      <PageHeader
        eyebrow="Support"
        title="Complaints"
        description="Submit an issue and follow its progress from open to resolved."
        actions={
          <>
            <Badge tone="amber">{openCount} open</Badge>
            {canManage && (
              <Badge tone="violet">
                <Icon name="shield" size={12} /> Staff view
              </Badge>
            )}
          </>
        }
      />

      <ErrorBox message={error} />

      {canManage && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-head">
            <div>
              <h3 className="card-title">Assigned to me</h3>
              <p className="card-sub">Complaints assigned to you for action.</p>
            </div>
            <Badge tone="blue">{myAssigned.length}</Badge>
          </div>
          {myAssigned.length === 0 ? (
            <EmptyState title="No assigned complaints" text="Complaints assigned to you will appear here." />
          ) : (
            <div className="list">{myAssigned.map((c) => renderComplaint(c, true))}</div>
          )}
        </div>
      )}

      <div className="content-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">{editingId ? 'Edit complaint' : 'New complaint'}</h3>
              <p className="card-sub">{editingId ? 'Update your complaint details.' : 'Tell us what needs attention.'}</p>
            </div>
            <Icon name="plus" size={18} />
          </div>
          <form onSubmit={create}>
            <div className="form-grid">
              <div className="field field-full">
                <label htmlFor="complaint-title">Title</label>
                <input
                  id="complaint-title"
                  placeholder="Short summary of the issue"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="field field-full">
                <label htmlFor="complaint-description">Description</label>
                <textarea
                  id="complaint-description"
                  placeholder="Add details that will help us resolve it..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="field field-full">
                <label htmlFor="complaint-category">Category</label>
                <select
                  id="complaint-category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option>FACILITY</option>
                  <option>ACADEMIC</option>
                  <option>HOSTEL</option>
                  <option>TRANSPORT</option>
                  <option>OTHER</option>
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit">
                <Icon name="plus" size={15} /> {editingId ? 'Save changes' : 'Submit complaint'}
              </button>
              {editingId && <button className="btn" type="button" onClick={cancelEdit}>Cancel</button>}
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Complaint queue</h3>
              <p className="card-sub">{complaints.length} total record{complaints.length === 1 ? '' : 's'}</p>
            </div>
            <Icon name="complaint" size={18} />
          </div>

          {complaints.length === 0 ? (
            <EmptyState title="No complaints yet" text="Submitted issues will appear here." />
          ) : (
            <div className="list">{complaints.map((c) => renderComplaint(c, true))}</div>
          )}
        </div>
      </div>
    </>
  );
}
