const FILTERS = ['all', 'active', 'done'];

export default function FilterBar({ filter, onChange }) {
  return (
    <div className="filters">
      {FILTERS.map((f) => (
        <button key={f} aria-pressed={filter === f} onClick={() => onChange(f)}>{f}</button>
      ))}
    </div>
  );
}
