import { useState } from 'react';

export default function Stats({ tasks }) {
  const [total] = useState(tasks.length);
  const [completed] = useState(tasks.filter((t) => t.done).length);
  return <p className="stats">{completed} of {total} tasks completed</p>;
}
