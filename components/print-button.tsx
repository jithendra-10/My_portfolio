"use client";

export function PrintButton() {
  return (
    <button type="button" className="link cursor-pointer print:hidden" onClick={() => window.print()}>
      Print
    </button>
  );
}
