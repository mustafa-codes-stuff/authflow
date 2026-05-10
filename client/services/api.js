/**
 * Frontend API Service
 * 
 * Provides a standardized way to communicate with the backend Express API.
 * Acts as an interceptor: automatically attaches the JWT token to outgoing requests
 * and standardizes error handling.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

/**
 * Custom fetch wrapper for API calls.
 * 
 * Flow:
 * 1. Retrieves the JWT token from localStorage (if running in the browser).
 * 2. Merges default headers (like Content-Type: application/json) with custom options.
 * 3. Appends the Authorization Bearer header if a token exists.
 * 4. Executes the fetch request.
 * 5. Parses and normalizes errors so UI components can easily display them.
 * 
 * @param {string} endpoint - The API endpoint (e.g., '/auth/login')
 * @param {Object} options - Standard fetch options (method, body, headers)
 * @returns {Promise<any>} The parsed JSON response
 */
export async function apiFetch(endpoint, options = {}) {
  // Ensure we are in the browser environment before accessing localStorage
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  // Setup default headers
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Intercept and attach token
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Execute the network request
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Centralized Error Handling
  // If the server returns a 4xx or 5xx status code, throw a standard Error object
  // so the calling component can simply use a try/catch block.
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'An unexpected error occurred');
  }

  return response.json();
}
