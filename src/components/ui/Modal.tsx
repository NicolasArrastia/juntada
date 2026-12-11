import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { IconArrowLeft, IconClose } from "../icons";
import { Button, IconButton, cx } from "./primitives";

let scrollLockCount = 0;
let previousOverflow = "";
let previousPaddingRight = "";
const modalStack: symbol[] = [];

function lockBody(): void {
  if (scrollLockCount === 0) {
    previousOverflow = document.body.style.overflow;
    previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
  }
  scrollLockCount += 1;
}

function unlockBody(): void {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.body.style.overflow = previousOverflow;
    document.body.style.paddingRight = previousPaddingRight;
  }
}

function isTopModal(id: symbol): boolean {
  return modalStack[modalStack.length - 1] === id;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusable(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) =>
      element.getClientRects().length > 0 &&
      element.getAttribute("aria-hidden") !== "true",
  );
}

interface ModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  onBack?: () => void;
  children: ReactNode;
  footer?: ReactNode;
  footerStart?: ReactNode;
  size?: "default" | "wide" | "narrow";
  className?: string;
}

export function Modal({
  title,
  description,
  onClose,
  onBack,
  children,
  footer,
  footerStart,
  size = "default",
  className,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const modalRef = useRef<HTMLDivElement>(null);
  const stackId = useRef(Symbol("modal")).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    modalStack.push(stackId);
    lockBody();

    const node = modalRef.current;
    const body = node?.querySelector<HTMLElement>(".modal__body");
    const initial =
      node?.querySelector<HTMLElement>("[data-autofocus]") ??
      getFocusable(body ?? null)[0] ??
      node;
    const timer = window.setTimeout(() => initial?.focus(), 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopModal(stackId)) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !node) return;
      const focusable = getFocusable(node);
      if (focusable.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown, true);
      const index = modalStack.lastIndexOf(stackId);
      if (index >= 0) modalStack.splice(index, 1);
      unlockBody();
      if (previousFocus && document.contains(previousFocus)) {
        window.setTimeout(() => previousFocus.focus(), 0);
      }
    };
  }, [stackId]);

  return createPortal(
    <div
      className="modal-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && isTopModal(stackId)) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className={cx(
          "modal",
          size === "wide" && "modal--wide",
          size === "narrow" && "modal--narrow",
          className,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
      >
        <div className="modal__head">
          {onBack ? (
            <IconButton
              label="Volver"
              size="sm"
              className="modal__back"
              onClick={onBack}
            >
              <IconArrowLeft size={17} />
            </IconButton>
          ) : null}
          <div className="modal__heading">
            <h2 className="modal__title" id={titleId}>
              {title}
            </h2>
            {description ? (
              <p className="modal__description" id={descriptionId}>
                {description}
              </p>
            ) : null}
          </div>
          <IconButton
            label="Cerrar"
            className="modal__close"
            onClick={onClose}
          >
            <IconClose size={18} />
          </IconButton>
        </div>
        <div className="modal__body">{children}</div>
        {footer ? (
          <div
            className={cx(
              "modal__footer",
              footerStart ? "modal__footer--spread" : false,
            )}
          >
            {footerStart}
            <div className="modal__footer-actions">{footer}</div>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

interface ConfirmDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  tone?: "danger" | "default";
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
  tone = "danger",
}: ConfirmDialogProps) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      size="narrow"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} data-autofocus>
            Cancelar
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={cx("confirm-copy")}>{description}</div>
    </Modal>
  );
}
