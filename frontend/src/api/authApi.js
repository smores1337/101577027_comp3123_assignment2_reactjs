import api from './client';

export async function signup({ username, email, password }) {
  const { data } = await api.post('/user/signup', { username, email, password });
  return data;
}

// `identifier` may be a username or an email address.
export async function login({ identifier, password }) {
  const id = identifier.trim();
  const body = id.includes('@') ? { email: id, password } : { username: id, password };
  const { data } = await api.post('/user/login', body);
  return data; // { status, message, jwt_token, user }
}
