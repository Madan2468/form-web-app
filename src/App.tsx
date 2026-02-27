import React, { useState, useRef, useEffect } from 'react';
import { submitForm } from './api/mockApi';

type SubmissionRecord = {
  id: string;
  email: string;
  amount: number;
  timestamp: Date;
};

type AppState = 'idle' | 'pending' | 'success' | 'error' | 'retrying';

const MAX_RETRIES = 3;

function App() {
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('');

  const [appState, setAppState] = useState<AppState>('idle');
  const [retryCount, setRetryCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const [records, setRecords] = useState<SubmissionRecord[]>([]);
  const submittedHashes = useRef<Set<string>>(new Set());

  // Wait utility for retry
  const wait = (ms: number) => new Promise(res => setTimeout(res, ms));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !amount) return;

    // Prevent duplicate submission check
    const hash = `${email.trim().toLowerCase()}|${amount}`;
    if (submittedHashes.current.has(hash)) {
      setErrorMessage('This exact email and amount combination has already been successfully submitted.');
      return;
    }

    setAppState('pending');
    setErrorMessage('');
    setRetryCount(0);

    let currentRetry = 0;
    let success = false;

    while (currentRetry <= MAX_RETRIES && !success) {
      try {
        if (currentRetry > 0) {
          setAppState('retrying');
          setRetryCount(currentRetry);
        } else {
          setAppState('pending');
        }

        await submitForm(email, parseFloat(amount));
        success = true;

      } catch (error: any) {
        if (error.status === 503) {
          console.warn(`[App] Submission failed (503). Attempt ${currentRetry + 1} of ${MAX_RETRIES + 1}`);
          if (currentRetry < MAX_RETRIES) {
            // Exponential backoff for retry: 1s, 2s, 4s...
            const delay = Math.pow(2, currentRetry) * 1000;
            await wait(delay);
            currentRetry++;
          } else {
            setAppState('error');
            setErrorMessage('Service temporarily unavailable after multiple retries. Please try again later.');
            return;
          }
        } else {
          // Unknown error
          setAppState('error');
          setErrorMessage('An unexpected error occurred.');
          return;
        }
      }
    }

    if (success) {
      // Add to records and prevent future duplicates
      submittedHashes.current.add(hash);
      setRecords(prev => [{
        id: crypto.randomUUID(),
        email: email.trim(),
        amount: parseFloat(amount),
        timestamp: new Date()
      }, ...prev]);

      setAppState('success');
      setEmail('');
      setAmount('');

      // Reset success state after a few seconds
      setTimeout(() => {
        setAppState('idle');
      }, 3000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-slate-100 font-sans">
      <div className="w-full max-w-md bg-slate-800 rounded-2xl shadow-xl overflow-hidden border border-slate-700">
        <div className="p-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Submit Payment
            </h1>
            <p className="text-slate-400 text-sm mt-2">Enter your email and amount below to proceed.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={appState === 'pending' || appState === 'retrying'}
                className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-slate-100 disabled:opacity-50"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-slate-300 mb-1">
                Amount ($)
              </label>
              <input
                type="number"
                id="amount"
                required
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={appState === 'pending' || appState === 'retrying'}
                className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-slate-100 disabled:opacity-50"
                placeholder="0.00"
              />
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <p className="text-red-400 text-sm">{errorMessage}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={appState === 'pending' || appState === 'retrying'}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg shadow-lg shadow-blue-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 relative overflow-hidden group"
            >
              <div className="relative z-10 flex items-center justify-center gap-2">
                {appState === 'idle' && <span>Submit</span>}
                {appState === 'pending' && (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Processing...</span>
                  </>
                )}
                {appState === 'retrying' && (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Retrying ({retryCount}/{MAX_RETRIES})...</span>
                  </>
                )}
                {appState === 'success' && <span>Success!</span>}
                {appState === 'error' && <span>Try Again</span>}
              </div>
            </button>
          </form>
        </div>

        {/* State Indicator Bar */}
        <div className={`h-1.5 w-full transition-colors duration-300 ${appState === 'idle' ? 'bg-slate-700' :
          appState === 'pending' ? 'bg-yellow-500 animate-pulse' :
            appState === 'retrying' ? 'bg-orange-500 animate-pulse' :
              appState === 'success' ? 'bg-green-500' :
                'bg-red-500'
          }`} />
      </div>

      {records.length > 0 && (
        <div className="w-full max-w-md mt-8 animate-fade-in">
          <h2 className="text-lg font-medium text-slate-300 mb-4 px-1">Recent Submissions</h2>
          <div className="space-y-3">
            {records.map(record => (
              <div key={record.id} className="bg-slate-800/50 border border-slate-700/50 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-slate-200 font-medium">{record.email}</p>
                  <p className="text-slate-500 text-xs mt-0.5">
                    {record.timestamp.toLocaleTimeString()}
                  </p>
                </div>
                <div className="text-green-400 font-semibold bg-green-400/10 px-3 py-1 rounded-full border border-green-400/20">
                  ${record.amount.toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
