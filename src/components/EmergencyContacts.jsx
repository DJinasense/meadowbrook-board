import { ArrowLeft, Phone } from 'lucide-react';

// Placeholder. The emergency contact list is still to be written.
export default function EmergencyContacts({ onBack }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
      <div className="max-w-2xl mx-auto p-4">
        <button onClick={() => { if (onBack) onBack(); }} className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-1 flex items-center gap-2">
          <Phone className="w-5 h-5" /> Emergency Contacts
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Coming soon.</p>
      </div>
    </div>
  );
}
