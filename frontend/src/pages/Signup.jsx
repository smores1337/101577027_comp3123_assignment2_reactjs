import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signup } from '../api/authApi';
import { useToast } from '../context/ToastContext';
import { Alert } from '../components/Feedback';
import { validateSignup } from '../utils/validation';
import { getErrorMessage, getFieldErrors } from '../utils/errors';

const FIELDS = [
  { name: 'username', label: 'Username', autoComplete: 'username', hint: '3-30 characters: letters, numbers, "_" or "."' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters, with a letter and a number' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export default function Signup() {
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const v = validateSignup(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setSubmitting(true);
    try {
      await signup({ username: form.username.trim(), email: form.email.trim(), password: form.password });
      toast.success('Account created. Please log in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Create an account</h1>
        <p className="muted">Sign up to start managing employees.</p>

        <Alert>{serverError}</Alert>

        {FIELDS.map((f, i) => {
          const err = errors[f.name];
          const ids = [f.hint && `${f.name}-hint`, err && `${f.name}-error`].filter(Boolean).join(' ') || undefined;
          return (
            <div key={f.name} className={`field ${err ? 'has-error' : ''}`}>
              <label htmlFor={f.name}>{f.label}</label>
              <input
                id={f.name}
                name={f.name}
                type={f.type || 'text'}
                value={form[f.name]}
                onChange={onChange}
                autoComplete={f.autoComplete}
                autoFocus={i === 0}
                aria-invalid={!!err}
                aria-describedby={ids}
                disabled={submitting}
              />
              {f.hint && !err && <p className="field-hint" id={`${f.name}-hint`}>{f.hint}</p>}
              {err && <p className="field-error" id={`${f.name}-error`}>{err}</p>}
            </div>
          );
        })}

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
