import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteEmployee } from '../api/employeeApi';
import { useToast } from '../context/ToastContext';
import useEmployee from '../hooks/useEmployee';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import { ErrorState, Spinner } from '../components/Feedback';
import { formatDate, formatSalary, fullName } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

export default function EmployeeDetails() {
  const { id } = useParams();
  const { employee, status, error, errorCode, reload } = useEmployee(id);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const onDelete = async () => {
    setDeleting(true);
    try {
      await deleteEmployee(id);
      toast.success(`${fullName(employee)} was deleted.`);
      navigate('/employees', { replace: true });
    } catch (err) {
      if (err?.response?.status !== 401) toast.error(getErrorMessage(err, 'Could not delete employee.'));
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <section className="narrow">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/employees">Employees</Link> <span aria-hidden="true">/</span> Details
      </nav>

      {status === 'loading' && <Spinner label="Loading employee…" />}
      {status === 'error' && (
        <>
          <h1>Employee unavailable</h1>
          <ErrorState message={error} onRetry={errorCode && errorCode < 500 ? undefined : reload} />
          <Link to="/employees" className="btn btn-outline">Back to employees</Link>
        </>
      )}

      {status === 'ready' && employee && (
        <article className="card details-card">
          <header className="details-header">
            <Avatar src={employee.profile_picture} name={fullName(employee)} size={120} />
            <div>
              <h1>{fullName(employee)}</h1>
              <p className="details-sub">
                {employee.position} · <span className="badge">{employee.department}</span>
              </p>
            </div>
          </header>

          <dl className="details-grid">
            <div><dt>First name</dt><dd>{employee.first_name}</dd></div>
            <div><dt>Last name</dt><dd>{employee.last_name}</dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${employee.email}`}>{employee.email}</a></dd></div>
            <div><dt>Position</dt><dd>{employee.position}</dd></div>
            <div><dt>Department</dt><dd>{employee.department}</dd></div>
            <div><dt>Salary</dt><dd>{formatSalary(employee.salary)}</dd></div>
            <div><dt>Date of joining</dt><dd>{formatDate(employee.date_of_joining)}</dd></div>
            <div><dt>Record created</dt><dd>{formatDate(employee.created_at)}</dd></div>
            <div><dt>Last updated</dt><dd>{formatDate(employee.updated_at)}</dd></div>
          </dl>

          <div className="form-actions">
            <Link to="/employees" className="btn btn-outline">Back</Link>
            <Link to={`/employees/${id}/edit`} className="btn btn-secondary">Update</Link>
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>Delete</button>
          </div>
        </article>
      )}

      <ConfirmDialog
        open={confirming}
        title="Delete employee?"
        message={employee ? `This will permanently delete ${fullName(employee)} and their profile picture. This cannot be undone.` : ''}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={onDelete}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}
