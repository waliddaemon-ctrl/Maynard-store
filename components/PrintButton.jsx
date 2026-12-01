'use client';
export default function PrintButton() {
  return <button onClick={() => window.print()} className="bg-black text-white rounded-lg px-5 py-2 font-bold">🖨️ طباعة</button>;
}
