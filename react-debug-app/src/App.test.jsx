import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

const items = () => screen.queryAllByRole('listitem').map((li) => li.querySelector('span').textContent);

test('Bug 1 – shows all tasks on first load (filter state starts as "all")', () => {
  render(<App />);
  expect(items()).toEqual(['Write project brief', 'Review pull request', 'Plan sprint demo']);
  expect(screen.getByRole('button', { name: 'all' })).toHaveAttribute('aria-pressed', 'true');
});

test('Bugs 2 & 3 – ticking a checkbox toggles the task and re-renders', async () => {
  render(<App />);
  const box = screen.getByLabelText('Toggle Review pull request');
  await userEvent.click(box);
  expect(box).toBeChecked();
  expect(box.closest('li')).toHaveClass('done');
  await userEvent.click(box);
  expect(box).not.toBeChecked();
});

test('Bug 4 – stats follow the task list', async () => {
  render(<App />);
  expect(screen.getByText('1 of 3 tasks completed')).toBeInTheDocument();
  await userEvent.click(screen.getByLabelText('Toggle Plan sprint demo'));
  expect(screen.getByText('2 of 3 tasks completed')).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('New task'), 'Book venue{enter}');
  expect(screen.getByText('2 of 4 tasks completed')).toBeInTheDocument();
});

test('Bug 5 – tasks added after a delete get unique ids and delete independently', async () => {
  const errors = vi.spyOn(console, 'error');
  render(<App />);
  await userEvent.click(screen.getByLabelText('Delete Write project brief'));
  await userEvent.type(screen.getByLabelText('New task'), 'Book venue{enter}');
  await userEvent.type(screen.getByLabelText('New task'), 'Send invites{enter}');
  await userEvent.click(screen.getByLabelText('Delete Book venue'));
  expect(items()).toEqual(['Review pull request', 'Plan sprint demo', 'Send invites']);
  expect(errors).not.toHaveBeenCalled();
});

test('active and done filters', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'active' }));
  expect(items()).toEqual(['Review pull request', 'Plan sprint demo']);
  await userEvent.click(screen.getByRole('button', { name: 'done' }));
  expect(items()).toEqual(['Write project brief']);
});
