import api from './client';

const FIELDS = ['first_name', 'last_name', 'email', 'position', 'department', 'salary', 'date_of_joining'];

// Builds multipart/form-data so text fields and the picture go in one request.
function toFormData(values, file, removePicture) {
  const fd = new FormData();
  FIELDS.forEach((f) => {
    if (values[f] !== undefined && values[f] !== null) fd.append(f, String(values[f]).trim());
  });
  if (file) fd.append('profile_picture', file);
  if (removePicture) fd.append('remove_picture', 'true');
  return fd;
}

export async function getEmployees() {
  const { data } = await api.get('/emp/employees');
  return data;
}

// Calls the backend search API (filtering is done server-side).
export async function searchEmployees({ department, position }, signal) {
  const params = {};
  if (department?.trim()) params.department = department.trim();
  if (position?.trim()) params.position = position.trim();
  const { data } = await api.get('/emp/employees/search', { params, signal });
  return data;
}

export async function getEmployee(id) {
  const { data } = await api.get(`/emp/employees/${encodeURIComponent(id)}`);
  return data;
}

export async function createEmployee(values, file) {
  const { data } = await api.post('/emp/employees', toFormData(values, file));
  return data;
}

export async function updateEmployee(id, values, file, removePicture) {
  const { data } = await api.put(`/emp/employees/${encodeURIComponent(id)}`, toFormData(values, file, removePicture));
  return data;
}

export async function deleteEmployee(id) {
  await api.delete('/emp/employees', { params: { eid: id } });
}
