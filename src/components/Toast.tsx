import { Check } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export default function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div className="toast-container">
      <div className="toast">
        <Check size={13} /> {message}
      </div>
    </div>
  );
}
