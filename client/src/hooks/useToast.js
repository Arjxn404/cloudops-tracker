import { useContext } from 'react';
import { ToastContext } from '../context/toastContext.js';

// Usage: const toast = useToast(); toast.success('Task created');
export default function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}
