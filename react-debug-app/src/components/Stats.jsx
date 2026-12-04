export default function Stats({ tasks }) {
  // Derive from props on every render instead of copying them into state.
  const total = tasks.length;
  const completed = tasks.filter((t) => t.done).length;
  return <p className="stats">{completed} of {total} tasks completed</p>;
}
