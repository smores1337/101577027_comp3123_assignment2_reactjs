import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import { Alert } from './Feedback';
import { validateEmployee, validateImage } from '../utils/validation';
import { getErrorMessage, getFieldErrors } from '../utils/errors';

const EMPTY = {
  first_name: '',
  last_name: '',
  email: '',
  position: '',
  department: '',
  salary: '',
  date_of_joining: '',
};

function Field({ id, label, error, children }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Shared Add/Edit form. Controlled inputs, client validation, picture preview.
 * onSubmit(values, file, removePicture) must return a promise; errors it throws
 * (Axios errors) are shown inline.
 */
export default function EmployeeForm({ initialValues, currentPicture, submitLabel, busyLabel, onSubmit, cancelTo }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [removePicture, setRemovePicture] = useState(false);
  const fileInput = useRef(null);

  // Object URL for the local preview; revoked when replaced or unmounted.
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onFileChange = (e) => {
    const chosen = e.target.files?.[0] || null;
    const err = validateImage(chosen);
    if (err) {
      setErrors((er) => ({ ...er, profile_picture: err }));
      setFile(null);
      e.target.value = '';
      return;
    }
    setErrors((er) => ({ ...er, profile_picture: undefined }));
    setFile(chosen);
    setRemovePicture(false);
  };

  const clearFile = () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const clientErrors = validateEmployee(values);
    if (errors.profile_picture) clientErrors.profile_picture = errors.profile_picture;
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) {
      setFormError('Please fix the highlighted fields.');
      const first = Object.keys(clientErrors)[0];
      document.getElementById(first === 'profile_picture' ? 'profile_picture' : first)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values, file, removePicture);
    } catch (err) {
      if (err?.response?.status === 401) return; // handled globally (redirect to login)
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      const msg = getErrorMessage(err);
      // Upload rejections from the backend belong next to the file input.
      if (/file/i.test(msg) && err?.response?.status === 400 && !Object.keys(fieldErrors).length) {
        setErrors({ profile_picture: msg });
      }
      setFormError(msg);
      setSubmitting(false);
    }
  };

  const describedBy = (f) => (errors[f] ? `${f}-error` : undefined);
  const inputProps = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange,
    'aria-invalid': !!errors[name],
    'aria-describedby': describedBy(name),
    disabled: submitting,
  });

  const fullName = `${values.first_name} ${values.last_name}`.trim();
  const showingCurrent = !file && !removePicture && currentPicture;

  return (
    <form className="card form-card" onSubmit={handleSubmit} noValidate>
      <Alert>{formError}</Alert>

      <div className="photo-row">
        {file ? (
          <Avatar src={preview} name={fullName} size={96} preview />
        ) : (
          <Avatar src={showingCurrent ? currentPicture : null} name={fullName} size={96} />
        )}
        <div className={`field photo-field ${errors.profile_picture ? 'has-error' : ''}`}>
          <label htmlFor="profile_picture">Profile picture <span className="muted">(optional · JPEG, PNG or WebP · max 2 MB)</span></label>
          <input
            ref={fileInput}
            id="profile_picture"
            name="profile_picture"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onFileChange}
            disabled={submitting}
            aria-invalid={!!errors.profile_picture}
            aria-describedby={describedBy('profile_picture')}
          />
          {errors.profile_picture && (
            <p className="field-error" id="profile_picture-error">{errors.profile_picture}</p>
          )}
          <div className="photo-actions">
            {file && (
              <button type="button" className="btn btn-link" onClick={clearFile} disabled={submitting}>
                Clear selected image
              </button>
            )}
            {currentPicture && !file && (
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={removePicture}
                  onChange={(e) => setRemovePicture(e.target.checked)}
                  disabled={submitting}
                />
                Remove current picture
              </label>
            )}
          </div>
        </div>
      </div>

      <div className="form-grid">
        <Field id="first_name" label="First name" error={errors.first_name}>
          <input {...inputProps('first_name')} autoComplete="off" maxLength={50} />
        </Field>
        <Field id="last_name" label="Last name" error={errors.last_name}>
          <input {...inputProps('last_name')} autoComplete="off" maxLength={50} />
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          <input {...inputProps('email')} type="email" autoComplete="off" maxLength={100} />
        </Field>
        <Field id="position" label="Position" error={errors.position}>
          <input {...inputProps('position')} maxLength={100} placeholder="e.g. Software Developer" />
        </Field>
        <Field id="department" label="Department" error={errors.department}>
          <input {...inputProps('department')} maxLength={100} placeholder="e.g. Engineering" />
        </Field>
        <Field id="salary" label="Salary (CAD)" error={errors.salary}>
          <input {...inputProps('salary')} type="number" min="0.01" step="0.01" inputMode="decimal" />
        </Field>
        <Field id="date_of_joining" label="Date of joining" error={errors.date_of_joining}>
          <input {...inputProps('date_of_joining')} type="date" />
        </Field>
      </div>

      <div className="form-actions">
        <Link to={cancelTo} className="btn btn-outline">Cancel</Link>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? busyLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
