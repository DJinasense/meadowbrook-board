import React, { useEffect, useState } from 'react';
import { HandHeart, X } from 'lucide-react';
import { replaceRoute, wasThanksArrival } from '../lib/router';

// Shown once after a donor comes back from the Chip-In payment page at /thanks.
// It stays until dismissed; the URL is cleared to / straight away so a refresh
// doesn't show it again.
export default function ThanksBanner() {
  const [open, setOpen] = useState(() => wasThanksArrival());

  useEffect(() => {
    if (wasThanksArrival()) replaceRoute('landing');
  }, []);

  if (!open) return null;

  return (
    <div
      role="status"
      className="mx-4 mt-4 max-w-3xl md:mx-auto flex items-start gap-3 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200 px-4 py-3 shadow-sm"
    >
      <HandHeart className="w-5 h-5 mt-0.5 shrink-0" strokeWidth={1.5} />
      <p className="flex-1 text-sm leading-relaxed">
        Thank you for chipping in. Your gift goes toward Building 7's hosting and upkeep, and it keeps this board running for all of us.
      </p>
      <button
        onClick={() => setOpen(false)}
        aria-label="Dismiss thank you message"
        className="shrink-0 rounded-md p-1 text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900/50"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
