import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({ 
  isOpen, title, message, onConfirm, onCancel, confirmText = 'Confirm' 
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/30" onClick={onCancel}>
      <div className="w-full max-w-sm bg-white rounded-lg shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-500" /> {title}
          </h3>
          <p className="text-sm text-slate-600">{message}</p>
        </div>
        <div className="flex justify-end gap-3 p-4 bg-slate-50 rounded-b-lg">
          <button onClick={onCancel} className="py-2 px-4 rounded md text-sm font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm} className="py-2 px-4 rounded md text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors">
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
