import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", label, error, id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[13px] font-bold text-[#405760] tracking-tight"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full h-[43px] px-3.5 bg-white border ${
            error ? "border-red-500 focus:ring-red-200" : "border-[#c8d5d9] focus:border-[#11594f]"
          } rounded-[5px] text-[14px] text-[#1c313b] placeholder:text-[#8d9fa6] outline-none transition-all duration-150 ${className}`}
          {...props}
        />
        {error && <p className="text-[12px] text-red-600 mt-0.5">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
