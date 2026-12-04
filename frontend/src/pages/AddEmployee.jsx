import { Link, useNavigate } from 'react-router-dom';
import { createEmployee } from '../api/employeeApi';
import { useToast } from '../context/ToastContext';
import EmployeeForm from '../components/EmployeeForm';

export default function AddEmployee() {
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (values, file) => {
    const data = await createEmployee(values, file);
    toast.success(`${values.first_name} ${values.last_name} was added.`);
    navigate(`/employees/${data.employee_id}`);
  };

  return (
    <section className="narrow">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/employees">Employees</Link> <span aria-hidden="true">/</span> Add
      </nav>
      <h1>Add Employee</h1>
      <EmployeeForm submitLabel="Save Employee" busyLabel="Saving…" onSubmit={handleSubmit} cancelTo="/employees" />
    </section>
  );
}
