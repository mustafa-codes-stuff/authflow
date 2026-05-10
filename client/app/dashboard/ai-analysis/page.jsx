'use client';

/**
 * AI Log Analysis Page
 * 
 * Provides an interface for the user to paste raw authentication logs (as JSON) 
 * and sends them to the backend to be analyzed by the Claude API.
 */

import { useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { apiFetch } from '../../../services/api';
import Link from 'next/link';
import Button from '../../../components/Button';
import Card from '../../../components/Card';
import { BrainCircuit, ArrowLeft, AlertTriangle, Lightbulb, Search } from 'lucide-react';

export default function AiAnalysis() {
  const { user, loading: authLoading } = useAuth();
  
  // Provide a default JSON string to make it easy for users to test the feature immediately
  const [logsText, setLogsText] = useState('[\n  {\n    "event_type": "LOGIN_ATTEMPT",\n    "status": "FAIL",\n    "reason": "Invalid password"\n  }\n]');
  
  // State to hold the parsed JSON response from the AI
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Protect route
  if (authLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center p-4">Loading...</div>;
  }

  /**
   * Triggers the AI analysis process.
   * 
   * Flow:
   * 1. Validates that the input is actually valid JSON.
   * 2. Validates that the input is an array (since we expect a list of logs).
   * 3. Sends the payload to the backend endpoint.
   * 4. Stores the structured AI response in state to render the UI.
   */
  const handleAnalyze = async () => {
    setError('');
    setAnalysis(null);
    setLoading(true);

    try {
      let parsedLogs;
      
      // Step 1: Pre-validation of JSON
      try {
        parsedLogs = JSON.parse(logsText);
      } catch (e) {
        throw new Error('Invalid JSON format. Please ensure logs are valid JSON array.');
      }

      // Step 2: Ensure it's an array
      if (!Array.isArray(parsedLogs)) {
        throw new Error('Logs must be a JSON array.');
      }

      // Step 3: Call our backend, which in turn calls the Anthropic API
      const data = await apiFetch('/ai/explain', {
        method: 'POST',
        body: JSON.stringify({ logs: parsedLogs }),
      });

      // Step 4: Save result
      // The backend guarantees this data will have { rootCause, explanation, suggestedFix }
      setAnalysis(data);
    } catch (err) {
      setError(err.message || 'Failed to analyze logs');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-8 max-w-5xl mx-auto">
      {/* Header Section */}
      <div className="mb-8">
        <Link href="/dashboard" className="text-gray-400 hover:text-white flex items-center gap-2 mb-4 w-fit">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <BrainCircuit className="w-8 h-8 text-purple-500" /> AI Log Analysis
        </h1>
        <p className="text-gray-400 mt-1">Paste your authentication logs below for Claude to analyze.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Input */}
        <Card className="p-6 flex flex-col h-[600px]">
          <h2 className="text-xl font-bold mb-4">Input Logs (JSON)</h2>
          <textarea
            className="flex-1 w-full bg-black text-green-400 font-mono text-sm p-4 rounded border border-gray-800 focus:outline-none focus:border-purple-500 resize-none"
            value={logsText}
            onChange={(e) => setLogsText(e.target.value)}
            spellCheck="false"
          />
          <div className="mt-4">
            <Button onClick={handleAnalyze} loading={loading} className="!bg-purple-600 !text-white !border-none hover:!bg-purple-700">
              Analyze Logs
            </Button>
          </div>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
        </Card>

        {/* Right Column: Output */}
        <Card className="p-6 flex flex-col h-[600px] overflow-y-auto">
          <h2 className="text-xl font-bold mb-6">Analysis Results</h2>
          
          {/* Empty State */}
          {!analysis && !loading && (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500 text-center">
              <BrainCircuit className="w-16 h-16 mb-4 opacity-20" />
              <p>Click "Analyze Logs" to generate an explanation.</p>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex-1 flex flex-col items-center justify-center text-purple-400">
              <svg className="animate-spin h-10 w-10 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p className="animate-pulse">Claude is analyzing the logs...</p>
            </div>
          )}

          {/* Result State */}
          {analysis && (
            <div className="space-y-6">
              <div className="bg-red-900/20 border border-red-900/50 p-4 rounded-lg">
                <h3 className="text-red-400 font-semibold flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-5 h-5" /> Root Cause
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed">{analysis.rootCause}</p>
              </div>

              <div className="bg-blue-900/20 border border-blue-900/50 p-4 rounded-lg">
                <h3 className="text-blue-400 font-semibold flex items-center gap-2 mb-2">
                  <Search className="w-5 h-5" /> Explanation
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed">{analysis.explanation}</p>
              </div>

              <div className="bg-green-900/20 border border-green-900/50 p-4 rounded-lg">
                <h3 className="text-green-400 font-semibold flex items-center gap-2 mb-2">
                  <Lightbulb className="w-5 h-5" /> Suggested Fix
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed">{analysis.suggestedFix}</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
