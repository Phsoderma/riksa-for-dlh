import React from "react";

export function Card({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`bg-white rounded-[8px] border border-[#c8d5d9] p-6 shadow-xs ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
