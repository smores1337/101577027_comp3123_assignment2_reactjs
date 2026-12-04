// Client-side validation mirrors the backend rules. It is for usability only;
// the backend is the source of truth.
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;
export const USERNAME_REGEX = /^[A-Za-z0-9_.]{3,30}$/;
const NAME_REGEX = /^[\p{L}][\p{L} .'-]*$/u;

export const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateSignup({ username, email, password, confirmPassword }) {
  const e = {};
  if (!username.trim()) e.username = 'Username is required.';
  else if (!USERNAME_REGEX.test(username.trim()))
    e.username = 'Username must be 3-30 characters: letters, numbers, "_" or ".".';
  if (!email.trim()) e.email = 'Email is required.';
  else if (!EMAIL_REGEX.test(email.trim())) e.email = 'Enter a valid email address.';
  if (!password) e.password = 'Password is required.';
  else if (!PASSWORD_REGEX.test(password))
    e.password = 'Password must be 8-64 characters and include at least one letter and one number.';
  if (!confirmPassword) e.confirmPassword = 'Please confirm your password.';
  else if (confirmPassword !== password) e.confirmPassword = 'Passwords do not match.';
  return e;
}

export function validateLogin({ identifier, password }) {
  const e = {};
  const id = identifier.trim();
  if (!id) e.identifier = 'Username or email is required.';
  else if (id.includes('@') && !EMAIL_REGEX.test(id)) e.identifier = 'Enter a valid email address.';
  if (!password) e.password = 'Password is required.';
  return e;
}

export function validateEmployee(v) {
  const e = {};
  const req = (f, label) => {
    if (!String(v[f] ?? '').trim()) e[f] = `${label} is required.`;
  };
  req('first_name', 'First name');
  req('last_name', 'Last name');
  req('email', 'Email');
  req('position', 'Position');
  req('department', 'Department');
  req('salary', 'Salary');
  req('date_of_joining', 'Date of joining');

  if (!e.first_name && (v.first_name.trim().length > 50 || !NAME_REGEX.test(v.first_name.trim())))
    e.first_name = 'First name must be up to 50 letters.';
  if (!e.last_name && (v.last_name.trim().length > 50 || !NAME_REGEX.test(v.last_name.trim())))
    e.last_name = 'Last name must be up to 50 letters.';
  if (!e.email && !EMAIL_REGEX.test(v.email.trim())) e.email = 'Enter a valid email address.';
  if (!e.position && v.position.trim().length < 2) e.position = 'Position must be at least 2 characters.';
  if (!e.department && v.department.trim().length < 2) e.department = 'Department must be at least 2 characters.';
  if (!e.salary) {
    const n = Number(v.salary);
    if (!Number.isFinite(n) || n <= 0) e.salary = 'Salary must be a positive number.';
  }
  if (!e.date_of_joining && Number.isNaN(new Date(v.date_of_joining).getTime()))
    e.date_of_joining = 'Enter a valid date.';
  return e;
}

// Returns an error message, or null when the file is acceptable.
export function validateImage(file) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Invalid file type. Please choose a JPEG, PNG or WebP image.';
  if (file.size > MAX_IMAGE_SIZE) return 'File too large. Maximum size is 2 MB.';
  return null;
}
