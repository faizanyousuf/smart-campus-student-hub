import { useEffect, useState } from 'react';
import api from '../../api/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge, ErrorBox, PageHeader, apiError } from '../../components/ui.jsx';

const ROLES = ['STUDENT', 'STAFF', 'ADMIN'];

export default function UsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    api.get('/users')
      .then((r) => setUsers(r.data))
      .catch((e) => setError(apiError(e)));
  };

  useEffect(() => { load(); }, []);

  const changeRole = async (id, role) => {
    setError('');
    setBusyId(id);
    try {
      const r = await api.patch(`/users/${id}/role`, { role });
      setUsers((prev) => prev.map((u) => (u.id === id ? r.data : u)));
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusyId(null);
    }
  };

  const [depts, setDepts] = useState([]);
  const [newDept, setNewDept] = useState('');

  const loadDepts = () => { api.get('/departments').then(r=>setDepts(r.data)).catch(()=>{}); };
  useEffect(() => { loadDepts(); }, []);

  const addDept = async (e) => {
    e.preventDefault();
    if (!newDept.trim()) return;
    setError('');
    try { await api.post('/departments', { name: newDept.trim() }); setNewDept(''); loadDepts(); }
    catch (e2) { setError(apiError(e2)); }
  };

  const removeDept = async (d) => {
    if (!window.confirm(`Delete department "${d.name}"?`)) return;
    setError('');
    try { await api.delete(`/departments/${d.id}`); loadDepts(); }
    catch (e2) { setError(apiError(e2)); }
  };

  const removeUser = async (u) => {
    if (!window.confirm(`Delete user "${u.fullName}" (${u.email})? This cannot be undone.`)) return;
    setError('');
    setBusyId(u.id);
    try {
      await api.delete(`/users/${u.id}`);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Users & departments"
        description="Manage registered users and the department list. Students and staff select their department from this list."
      />
      <ErrorBox message={error} />

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div>
            <h3 className="card-title">Departments</h3>
            <p className="card-sub">Create the official department list. Students and staff can select from it.</p>
          </div>
        </div>
        <form onSubmit={addDept} style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
          <input className="role-select" style={{ minWidth: 240, flex: 1 }} placeholder="New department name" value={newDept} onChange={(e) => setNewDept(e.target.value)} />
          <button className="btn btn-primary btn-sm" type="submit">Add department</button>
        </form>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {depts.map((d) => (
            <span key={d.id} className="badge badge-neutral" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {d.name}
              <button className="btn btn-sm btn-danger" style={{ padding: '2px 8px' }} onClick={() => removeDept(d)}>x</button>
            </span>
          ))}
          {depts.length === 0 && <span className="muted">No departments yet.</span>}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h3 className="card-title">All users</h3>
            <p className="card-sub">{users.length} registered account{users.length === 1 ? '' : 's'}</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.email === user?.email;
                return (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.fullName}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{u.studentId || '—'}</div>
                    </td>
                    <td>{u.email}</td>
                    <td>{u.department || <span className="muted">—</span>}</td>
                    <td>
                      {isSelf ? (
                        <Badge tone="violet">{u.role} (you)</Badge>
                      ) : (
                        <select
                          className="role-select"
                          value={u.role}
                          disabled={busyId === u.id}
                          onChange={(e) => changeRole(u.id, e.target.value)}
                        >
                          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      )}
                    </td>
                    <td>
                      {isSelf ? (
                        <span className="muted">—</span>
                      ) : (
                        <button className="btn btn-sm btn-danger" disabled={busyId === u.id} onClick={() => removeUser(u)}>
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <tr><td colSpan="5" className="muted" style={{ padding: 18 }}>No users yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
