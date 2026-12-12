import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="h-14 w-14 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
        <AlertCircle className="h-7 w-7" />
      </div>
      <h1 className="text-3xl font-bold text-slate-900 mb-2">404 — Page Not Found</h1>
      <p className="text-slate-600 max-w-md mb-6">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/dashboard"
        className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition"
      >
        Go to Dashboard
      </Link>
    </div>
  );
}
