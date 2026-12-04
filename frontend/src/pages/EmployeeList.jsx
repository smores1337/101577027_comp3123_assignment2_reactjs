import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { deleteEmployee, getEmployees, searchEmployees } from '../api/employeeApi';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import { ErrorState, Spinner } from '../components/Feedback';
import { formatDate, formatSalary, fullName } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

const DEBOUNCE_MS = 400;

export default function EmployeeList() {
  // Search terms live in the URL (?department=&position=) so they survive refresh/back.
  const [params, setParams] = useSearchParams();
  const [department, setDepartment] = useState(params.get('department') || '');
  const [position, setPosition] = useState(params.get('position') || '');
  const [employees, setEmployees] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const requestRef = useRef(null);

  const activeDept = params.get('department') || '';
  const activePos = params.get('position') || '';
  const isSearching = Boolean(activeDept || activePos);

  const load = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setStatus('loading');
    setError('');
    try {
      const data = isSearching
        ? await searchEmployees({ department: activeDept, position: activePos }, controller.signal)
        : await getEmployees();
      if (controller.signal.aborted) return;
      setEmployees(data);
      setStatus('ready');
    } catch (err) {
      if (controller.signal.aborted || err?.code === 'ERR_CANCELED') return;
      if (err?.response?.status === 401) return; // redirected to login globally
      setError(getErrorMessage(err, 'Could not load employees.'));
      setStatus('error');
    }
  }, [isSearching, activeDept, activePos]);

  useEffect(() => {
    load();
    return () => requestRef.current?.abort();
  }, [load]);

  // Debounce typing: update the URL (which triggers the API search) after a pause.
  useEffect(() => {
    const t = setTimeout(() => {
      const d = department.trim();
      const p = position.trim();
      if (d === activeDept && p === activePos) return;
      const next = {};
      if (d) next.department = d;
      if (p) next.position = p;
      setParams(next, { replace: true });
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [department, position, activeDept, activePos, setParams]);

  const clearSearch = () => {
    setDepartment('');
    setPosition('');
    setParams({}, { replace: true });
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteEmployee(toDelete._id);
      setEmployees((list) => list.filter((e) => e._id !== toDelete._id));
      toast.success(`${fullName(toDelete)} was deleted.`);
      setToDelete(null);
    } catch (err) {
      if (err?.response?.status !== 401) toast.error(getErrorMessage(err, 'Could not delete employee.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Employees</h1>
          <p className="muted">
            {status === 'ready' &&
              (isSearching
                ? `${employees.length} result${employees.length === 1 ? '' : 's'} found`
                : `${employees.length} employee${employees.length === 1 ? '' : 's'}`)}
          </p>
        </div>
        <Link to="/employees/add" className="btn btn-primary">+ Add Employee</Link>
      </div>

      <form className="card search-bar" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="search-department">Department</label>
          <input
            id="search-department"
            type="search"
            placeholder="e.g. Engineering"
            value={department}
            maxLength={100}
            onChange={(e) => setDepartment(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="search-position">Position</label>
          <input
            id="search-position"
            type="search"
            placeholder="e.g. Developer"
            value={position}
            maxLength={100}
            onChange={(e) => setPosition(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={clearSearch}
          disabled={!department && !position && !isSearching}
        >
          Clear search
        </button>
      </form>

      {isSearching && status !== 'loading' && (
        <p className="search-summary" aria-live="polite">
          Search results for
          {activeDept && <> department <mark>{activeDept}</mark></>}
          {activeDept && activePos && ' and'}
          {activePos && <> position <mark>{activePos}</mark></>}
        </p>
      )}

      {status === 'loading' && <Spinner label={isSearching ? 'Searching…' : 'Loading employees…'} />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}

      {status === 'ready' && employees.length === 0 && (
        <div className="card empty-state">
          {isSearching ? (
            <>
              <h2>No matching employees</h2>
              <p className="muted">No employees match this search. Try different terms.</p>
              <button type="button" className="btn btn-outline" onClick={clearSearch}>Show all employees</button>
            </>
          ) : (
            <>
              <h2>No employees yet</h2>
              <p className="muted">Add your first employee to get started.</p>
              <Link to="/employees/add" className="btn btn-primary">+ Add Employee</Link>
            </>
          )}
        </div>
      )}

      {status === 'ready' && employees.length > 0 && (
        <div className="card table-wrap">
          <table className="emp-table">
            <caption className="sr-only">{isSearching ? 'Employee search results' : 'Your employees'}</caption>
            <thead>
              <tr>
                <th scope="col">Employee</th>
                <th scope="col">Position</th>
                <th scope="col">Department</th>
                <th scope="col" className="col-md">Salary</th>
                <th scope="col" className="col-md">Joined</th>
                <th scope="col" className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp._id}>
                  <td data-label="Employee">
                    <div className="emp-cell">
                      <Avatar src={emp.profile_picture} name={fullName(emp)} size={40} />
                      <div>
                        <div className="emp-name">{fullName(emp)}</div>
                        <div className="emp-email">{emp.email}</div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Position">{emp.position}</td>
                  <td data-label="Department"><span className="badge">{emp.department}</span></td>
                  <td data-label="Salary" className="col-md">{formatSalary(emp.salary)}</td>
                  <td data-label="Joined" className="col-md">{formatDate(emp.date_of_joining)}</td>
                  <td data-label="Actions" className="col-actions">
                    <div className="row-actions">
                      <button type="button" className="btn btn-sm btn-outline" onClick={() => navigate(`/employees/${emp._id}`)} aria-label={`View ${fullName(emp)}`}>
                        View
                      </button>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => navigate(`/employees/${emp._id}/edit`)} aria-label={`Update ${fullName(emp)}`}>
                        Update
                      </button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => setToDelete(emp)} aria-label={`Delete ${fullName(emp)}`}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete employee?"
        message={toDelete ? `This will permanently delete ${fullName(toDelete)} and their profile picture. This cannot be undone.` : ''}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
