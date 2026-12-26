import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: null,
  accessToken: null,
  status: 'loading',
  error: null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    requestStarted(state) {
      state.status = 'loading';
      state.error = null;
    },
    authenticated(state, action) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.status = 'ready';
      state.error = null;
    },
    authenticationFailed(state, action) {
      state.status = 'ready';
      state.error = action.payload;
    },
    signedOut(state) {
      state.user = null;
      state.accessToken = null;
      state.status = 'ready';
      state.error = null;
    },
    clearError(state) {
      state.error = null;
    }
  }
});

export const {
  requestStarted,
  authenticated,
  authenticationFailed,
  signedOut,
  clearError
} = authSlice.actions;

export default authSlice.reducer;
