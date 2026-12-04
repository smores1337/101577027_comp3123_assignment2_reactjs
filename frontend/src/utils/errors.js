// Converts any Axios error into a friendly message. Never shows raw error objects.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.code === 'ERR_CANCELED') return null;

  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    return 'Cannot reach the server. Check your connection or try again later.';
  }

  const { status, data } = error.response;
  const serverMsg = typeof data?.message === 'string' ? data.message : null;

  switch (status) {
    case 400:
      return serverMsg || 'Some of the information you entered is invalid.';
    case 401:
      return serverMsg || 'Invalid credentials.';
    case 403:
      return 'You do not have permission to access this employee.';
    case 404:
      return serverMsg || 'The requested record was not found.';
    case 409:
      return serverMsg || 'This record already exists.';
    case 429:
      return serverMsg || 'Too many requests. Please wait a few minutes and try again.';
    default:
      if (status >= 500) return 'The server ran into a problem. Please try again later.';
      return serverMsg || fallback;
  }
}

// Field-level validation errors from the backend: { field: message }
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, e) => {
    if (e.field && !acc[e.field]) acc[e.field] = e.message;
    return acc;
  }, {});
}
