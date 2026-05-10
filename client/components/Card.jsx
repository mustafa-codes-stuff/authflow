export default function Card({ children, className = '' }) {
  return (
    <div className={`bg-gray-900 border border-gray-800 rounded-lg shadow-xl overflow-hidden ${className}`}>
      {children}
    </div>
  );
}
