import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const authApi = {
  async register(values) {
    const { data } = await client.post('/v1/auth/register', values);
    return data.data;
  },
  async login(values) {
    const { data } = await client.post('/v1/auth/login', values);
    return data.data;
  },
  async refresh() {
    const { data } = await client.post('/v1/auth/refresh');
    return data.data;
  },
  async currentUser(accessToken) {
    const { data } = await client.get('/v1/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    return data.data;
  },
  async logout() {
    await client.post('/v1/auth/logout');
  }
};

export function getAuthErrorMessage(error) {
  return error.response?.data?.message ?? 'Unable to reach Downbot. Please try again.';
}
