import { useEffect } from "react";
import { IconAlert, IconCheck, IconInfo } from "../icons";

export type ToastTone = "success" | "error" | "info";

export interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastRegionProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastRegion({ toast, onDismiss }: ToastRegionProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4600);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  const Icon =
    toast?.tone === "error"
      ? IconAlert
      : toast?.tone === "info"
        ? IconInfo
        : IconCheck;

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      {toast ? (
        <div
          key={toast.id}
          className={`toast${toast.tone === "error" ? " toast--error" : ""}`}
          role="status"
        >
          <Icon size={17} />
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
