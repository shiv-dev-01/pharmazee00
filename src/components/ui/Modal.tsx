import React from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
}

const Modal: React.FC<ModalProps> = ({ open, onClose, children, title }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-2 sm:p-4">
      <div
        className="bg-white rounded-lg shadow-lg w-full relative animate-fade-in flex flex-col"
        style={{
          maxWidth: "min(95vw, 1400px)",
          maxHeight: "min(95vh, 900px)",
          minHeight: "0",
        }}
      >
        <div className="flex-shrink-0 border-b border-gray-200">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold focus:outline-none z-10 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            &times;
          </button>
          {title && (
            <div className="px-6 py-4 text-xl sm:text-2xl font-semibold text-gray-900 pr-16">
              {title}
            </div>
          )}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
