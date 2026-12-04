import { useState } from 'react';
import AddTaskForm from './components/AddTaskForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import TaskList from './components/TaskList.jsx';
import Stats from './components/Stats.jsx';

const initialTasks = [
  { id: 1, title: 'Write project brief', done: true },
  { id: 2, title: 'Review pull request', done: false },
  { id: 3, title: 'Plan sprint demo', done: false },
];

export default function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState('all');

  const visibleTasks = tasks.filter((t) => {
    if (filter === 'all') return true;
    if (filter === 'active') return !t.done;
    if (filter === 'done') return t.done;
    return false;
  });

  function addTask(title) {
    setTasks((prev) => [...prev, { id: crypto.randomUUID(), title, done: false }]);
  }

  function toggleTask(id) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function deleteTask(id) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <main>
      <h1>Task Tracker</h1>
      <AddTaskForm onAdd={addTask} />
      <FilterBar filter={filter} onChange={setFilter} />
      <TaskList tasks={visibleTasks} onToggle={toggleTask} onDelete={deleteTask} />
      <Stats tasks={tasks} />
    </main>
  );
}
