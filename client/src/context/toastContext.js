import { createContext } from 'react';

// Holds { success(message), error(message) }. Provided by <ToastProvider>.
export const ToastContext = createContext(null);
