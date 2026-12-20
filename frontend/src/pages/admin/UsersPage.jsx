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

  const changeDepartment = async (id, department) => {
    setError('');
    setBusyId(id);
    try {
      const r = await api.patch(`/users/${id}/department`, { department });
      setUsers((prev) => prev.map((u) => (u.id === id ? r.data : u)));
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusyId(null);
    }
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
        title="Users & roles"
        description="Manage registered users: promote roles, set departments for staff/faculty, or remove accounts. Users register themselves; you control access here."
      />
      <ErrorBox message={error} />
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
                    <td>
                      {isSelf ? (
                        u.department || <span className="muted">—</span>
                      ) : (
                        <input
                          className="role-select"
                          style={{ minWidth: 140 }}
                          defaultValue={u.department || ''}
                          placeholder="Set department"
                          disabled={busyId === u.id}
                          onBlur={(e) => {
                            const val = e.target.value;
                            if (val !== (u.department || '')) changeDepartment(u.id, val);
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                        />
                      )}
                    </td>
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
