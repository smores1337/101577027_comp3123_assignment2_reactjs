import { Link, useNavigate, useParams } from 'react-router-dom';
import { updateEmployee } from '../api/employeeApi';
import { useToast } from '../context/ToastContext';
import useEmployee from '../hooks/useEmployee';
import EmployeeForm from '../components/EmployeeForm';
import { ErrorState, Spinner } from '../components/Feedback';
import { toDateInput } from '../utils/format';

export default function EditEmployee() {
  const { id } = useParams();
  const { employee, status, error, errorCode, reload } = useEmployee(id);
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (values, file, removePicture) => {
    await updateEmployee(id, values, file, removePicture);
    toast.success('Employee details updated.');
    navigate(`/employees/${id}`);
  };

  return (
    <section className="narrow">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/employees">Employees</Link> <span aria-hidden="true">/</span> Update
      </nav>
      <h1>Update Employee</h1>

      {status === 'loading' && <Spinner label="Loading employee…" />}
      {status === 'error' && (
        <>
          <ErrorState message={error} onRetry={errorCode && errorCode < 500 ? undefined : reload} />
          <Link to="/employees" className="btn btn-outline">Back to employees</Link>
        </>
      )}
      {status === 'ready' && employee && (
        <EmployeeForm
          key={employee._id}
          initialValues={{
            first_name: employee.first_name,
            last_name: employee.last_name,
            email: employee.email,
            position: employee.position,
            department: employee.department,
            salary: String(employee.salary),
            date_of_joining: toDateInput(employee.date_of_joining),
          }}
          currentPicture={employee.profile_picture}
          submitLabel="Save Changes"
          busyLabel="Saving…"
          onSubmit={handleSubmit}
          cancelTo={`/employees/${id}`}
        />
      )}
    </section>
  );
}
