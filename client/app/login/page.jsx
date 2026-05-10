'use client';

/**
 * Login Page Component
 * 
 * Renders the login form and handles the initial authentication request to the backend.
 * Uses Next.js App Router conventions ('use client' directive for client-side interactivity).
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../hooks/useAuth';
import { apiFetch } from '../../services/api';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Card from '../../components/Card';

export default function Login() {
  const router = useRouter();
  // We pass 'false' here because we don't want to requireAuth on the login page itself.
  const { login } = useAuth(false);
  
  // Component State
  const [email, setEmail] = useState('alice@demo.com'); // Seeded data defaults for easy testing
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  /**
   * Handles the login form submission.
   * 
   * Flow:
   * 1. Prevents default form submission.
   * 2. Sets UI to loading state.
   * 3. Makes POST request to backend API with email and password.
   * 4. Checks response:
   *    - If MFA is required, redirect to the verify-mfa page, passing the userId in the URL.
   *    - If no MFA, call the global `login` hook to save the token and redirect to dashboard.
   * 5. Handles and displays any errors (e.g., rate limits, invalid credentials).
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (data.requiresMfa) {
        // Step 1 of MFA flow completed. 
        // We pass the userId via query param to the next screen so it knows who to verify.
        router.push(`/verify-mfa?userId=${data.userId}`);
      } else if (data.token) {
        // Standard login completed.
        login(data.token, data.user);
      }
    } catch (err) {
      // The apiFetch wrapper throws standard Error objects
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight">AuthFlow</h1>
          <p className="text-gray-400 mt-2">Sign in to your account</p>
        </div>

        {/* Error Message Display */}
        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-200 p-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <Input
            label="Email Address"
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          
          <Input
            label="Password"
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="mt-6">
            <Button type="submit" loading={loading}>
              Sign in
            </Button>
          </div>
        </form>

        <div className="mt-6 text-center text-sm text-gray-400">
          Don't have an account?{' '}
          <Link href="/register" className="text-white hover:underline">
            Register
          </Link>
        </div>
      </Card>
    </div>
  );
}
