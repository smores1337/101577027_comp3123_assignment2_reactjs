import { useCallback, useEffect, useState } from 'react';
import { getEmployee } from '../api/employeeApi';
import { getErrorMessage } from '../utils/errors';

// Loads one employee by id. The backend returns 403 for another user's
// employee and 404 for one that does not exist; both end up in `error`.
export default function useEmployee(id) {
  const [employee, setEmployee] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState(null);

  const load = useCallback(async () => {
    setStatus('loading');
    setError('');
    setErrorCode(null);
    try {
      setEmployee(await getEmployee(id));
      setStatus('ready');
    } catch (err) {
      const code = err?.response?.status;
      if (code === 401) return;
      setErrorCode(code ?? null);
      setError(
        code === 400 || code === 404
          ? 'Employee not found. It may have been deleted, or the link is wrong.'
          : getErrorMessage(err, 'Could not load employee.')
      );
      setStatus('error');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  return { employee, status, error, errorCode, reload: load };
}
