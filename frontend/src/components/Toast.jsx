import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-[400px] pointer-events-none">
      <div
        className={`flex items-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg shadow-lg border ${
          isError
            ? 'bg-light-error-container text-light-on-error-container border-light-error/30'
            : 'bg-light-primary text-light-on-primary border-light-primary'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-5 h-5 shrink-0" />
        ) : (
          <CheckCircle2 className="w-5 h-5 shrink-0" />
        )}
        <span className="font-body text-body-md leading-snug">{toast.message}</span>
      </div>
    </div>
  );
}
