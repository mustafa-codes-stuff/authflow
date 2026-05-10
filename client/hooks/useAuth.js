'use client';

/**
 * Authentication Hook (useAuth)
 * 
 * A custom React Hook that manages the user's authentication state globally on the client side.
 * It handles checking for existing sessions, protecting routes by redirecting unauthenticated users,
 * and providing login/logout helper functions.
 */

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { apiFetch } from '../services/api';

/**
 * @param {boolean} requireAuth - If true, automatically redirects to /login if the user is not authenticated.
 * @returns {Object} { user, loading, login, logout }
 */
export function useAuth(requireAuth = true) {
  // State to hold the current logged-in user object
  const [user, setUser] = useState(null);
  // State to prevent UI rendering or flashes until the initial auth check is complete
  const [loading, setLoading] = useState(true);
  
  const router = useRouter();
  const pathname = usePathname();

  // Initial Auth Check Effect
  // Runs once on mount (and when dependencies change) to read the session from localStorage
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (!token && requireAuth) {
      // 1. Not authenticated, and the route requires auth.
      // Redirect to login if they aren't already on the login or register pages.
      if (pathname !== '/login' && pathname !== '/register') {
        router.push('/login');
      } else {
        setLoading(false);
      }
    } else if (token && storedUser) {
      // 2. Authenticated.
      // Load the user from local storage into React state.
      setUser(JSON.parse(storedUser));
      setLoading(false);
    } else {
      // 3. Fallback (e.g. requireAuth is false and no token)
      setLoading(false);
    }
  }, [requireAuth, router, pathname]);

  /**
   * Called by the login or MFA page after a successful backend authentication.
   * Persists the session data and redirects to the protected dashboard.
   */
  const login = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    router.push('/dashboard'); // Proceed to the protected area
  };

  /**
   * Logs the user out.
   * Makes an API call to invalidate the session in Redis/Postgres, 
   * then cleans up local state and storage.
   */
  const logout = async () => {
    try {
      // Tell the server to kill the session
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout error', e); // Proceed with local logout even if server fails
    } finally {
      // Clean up client-side state regardless of server response
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      router.push('/login');
    }
  };

  return { user, loading, login, logout };
}
