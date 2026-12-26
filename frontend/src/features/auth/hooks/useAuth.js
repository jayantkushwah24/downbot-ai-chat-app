import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { authApi, getAuthErrorMessage } from '../api/authApi.js';
import {
  authenticated,
  authenticationFailed,
  requestStarted,
  signedOut
} from '../state/authSlice.js';

export function useAuth() {
  const dispatch = useDispatch();
  const { user, accessToken, status, error } = useSelector((state) => state.auth);

  const runAuthRequest = useCallback(async (request) => {
    dispatch(requestStarted());

    try {
      const session = await request();
      dispatch(authenticated(session));
      return true;
    } catch (requestError) {
      dispatch(authenticationFailed(getAuthErrorMessage(requestError)));
      return false;
    }
  }, [dispatch]);

  const login = useCallback(
    (values) => runAuthRequest(() => authApi.login(values)),
    [runAuthRequest]
  );

  const register = useCallback(
    (values) => runAuthRequest(() => authApi.register(values)),
    [runAuthRequest]
  );

  const initialize = useCallback(async () => {
    try {
      const session = await authApi.refresh();
      const currentUser = await authApi.currentUser(session.accessToken);
      dispatch(authenticated({
        accessToken: session.accessToken,
        user: currentUser
      }));
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        dispatch(signedOut());
      } else {
        dispatch(authenticationFailed(getAuthErrorMessage(requestError)));
      }
    }
  }, [dispatch]);

  const logout = useCallback(async () => {
    dispatch(requestStarted());

    try {
      await authApi.logout();
      dispatch(signedOut());
      return true;
    } catch (requestError) {
      dispatch(authenticationFailed(getAuthErrorMessage(requestError)));
      return false;
    }
  }, [dispatch]);

  return { user, accessToken, status, error, login, register, initialize, logout };
}
