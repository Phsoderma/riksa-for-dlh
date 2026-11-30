import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "demo" | "outline";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", isLoading, disabled, children, ...props }, ref) => {
    let variantStyles = "";

    switch (variant) {
      case "primary":
        variantStyles = "bg-[#11594f] hover:bg-[#0c423a] text-white border border-transparent";
        break;
      case "secondary":
        variantStyles = "bg-[#183a42] hover:bg-[#122c32] text-white border border-transparent";
        break;
      case "demo":
        variantStyles = "bg-[#e5f2ff] hover:bg-[#d5e9fc] text-[#11594f] border border-transparent font-bold";
        break;
      case "outline":
        variantStyles = "bg-white hover:bg-gray-50 text-[#1c313b] border border-[#c8d5d9]";
        break;
    }

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`w-full h-[42px] px-4 rounded-[5px] text-[13px] font-bold transition-colors duration-150 flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${variantStyles} ${className}`}
        {...props}
      >
        {isLoading ? (
          <span className="inline-flex items-center gap-2">
            <svg
              className="animate-spin h-4 w-4 text-current"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              ></path>
            </svg>
            <span>Memproses...</span>
          </span>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
