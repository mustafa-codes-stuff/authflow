'use client';

/**
 * Main Dashboard Page
 * 
 * A protected route that displays the user's authentication logs and overall statistics.
 * If an unauthenticated user attempts to view this page, the `useAuth` hook will redirect them.
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { apiFetch } from '../../services/api';
import Link from 'next/link';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Table from '../../components/Table';
import { Shield, AlertCircle, Clock, Activity, BrainCircuit, LogOut } from 'lucide-react';

export default function Dashboard() {
  // Initialize the auth hook. By default, requireAuth is true, so it protects this route.
  const { user, loading: authLoading, logout } = useAuth();
  
  // Local state for the logs table
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch the audit logs as soon as we confirm we have a valid logged-in user.
  useEffect(() => {
    if (user) {
      fetchLogs();
    }
  }, [user]);

  /**
   * Fetches the authentication logs from the backend.
   * The `apiFetch` wrapper automatically includes the user's JWT token.
   */
  const fetchLogs = async () => {
    try {
      setLogsLoading(true);
      const data = await apiFetch('/logs');
      setLogs(data);
    } catch (err) {
      setError('Failed to fetch logs');
    } finally {
      setLogsLoading(false);
    }
  };

  // Prevent UI flashing by showing a loading state while useAuth checks localStorage
  if (authLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center p-4">Loading...</div>;
  }

  // Calculate statistics from the fetched logs for the top cards
  const totalEvents = logs.length;
  const totalFailures = logs.filter((l) => l.status === 'FAIL').length;
  const successLogins = logs.filter((l) => l.status === 'SUCCESS' && l.event_type === 'LOGIN_ATTEMPT');
  const lastLogin = successLogins.length > 0 ? new Date(successLogins[0].created_at).toLocaleString() : 'N/A';

  return (
    <div className="min-h-screen p-8 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="w-8 h-8 text-blue-500" /> AuthFlow Dashboard
          </h1>
          <p className="text-gray-400 mt-1">Welcome back, {user.email}</p>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/dashboard/ai-analysis">
            <Button className="!w-auto flex items-center gap-2 !bg-blue-600 !text-white !border-none hover:!bg-blue-700">
              <BrainCircuit className="w-4 h-4" /> AI Analysis
            </Button>
          </Link>
          <Button onClick={logout} className="!w-auto flex items-center gap-2 !bg-gray-800 !text-white !border-gray-700 hover:!bg-gray-700">
            <LogOut className="w-4 h-4" /> Logout
          </Button>
        </div>
      </div>

      {/* KPI Cards Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 flex items-center gap-4">
          <div className="p-3 bg-blue-900/50 rounded-lg text-blue-400">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-400">Total Auth Events</p>
            <p className="text-2xl font-bold">{totalEvents}</p>
          </div>
        </Card>
        <Card className="p-6 flex items-center gap-4">
          <div className="p-3 bg-red-900/50 rounded-lg text-red-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-400">Total Failures</p>
            <p className="text-2xl font-bold">{totalFailures}</p>
          </div>
        </Card>
        <Card className="p-6 flex items-center gap-4">
          <div className="p-3 bg-green-900/50 rounded-lg text-green-400">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-400">Last Successful Login</p>
            <p className="text-lg font-bold truncate">{lastLogin}</p>
          </div>
        </Card>
      </div>

      {/* Data Table Section */}
      <Card className="p-6">
        <h2 className="text-xl font-bold mb-4">Recent Authentication Logs</h2>
        {error ? (
          <p className="text-red-500">{error}</p>
        ) : logsLoading ? (
          <p>Loading logs...</p>
        ) : (
          <Table headers={['Time', 'Event Type', 'Status', 'Reason', 'IP Address', 'Device']}>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {new Date(log.created_at).toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {/* Color coding for different event types */}
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    log.event_type === 'LOGIN_ATTEMPT' ? 'bg-blue-900/50 text-blue-300' :
                    log.event_type === 'LOGOUT' ? 'bg-gray-800 text-gray-300' :
                    'bg-purple-900/50 text-purple-300'
                  }`}>
                    {log.event_type}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    log.status === 'SUCCESS' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'
                  }`}>
                    {log.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {log.reason}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400 font-mono">
                  {log.ip}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                  {log.metadata?.userAgent || 'Unknown'}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                  No logs found.
                </td>
              </tr>
            )}
          </Table>
        )}
      </Card>
    </div>
  );
}
