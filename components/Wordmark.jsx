// اسم العلامة بخط ملكي لاتيني (Cinzel) مطابق لروح الشعار
export default function Wordmark({ name = "MAYNARD'S STORE", className = '' }) {
  const [first, ...rest] = String(name).split(' ');
  return (
    <span dir="ltr" className={`font-cinzel font-bold tracking-[.16em] leading-none ${className}`}>
      <span className="gold-text">{first}</span>
      {rest.length > 0 && <span className="text-gold-300/80 text-[.68em] tracking-[.3em] ms-2">{rest.join(' ')}</span>}
    </span>
  );
}
