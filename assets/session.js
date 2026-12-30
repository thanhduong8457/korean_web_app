// One practice round over a list of words. No DOM access here, so tests can load this file directly.
function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// With repeatMissed, a missed word returns to the end of the queue until it is remembered.
function createSession(items, { repeatMissed = false } = {}) {
  const queue = shuffle([...items]);
  return { repeatMissed, total: items.length, completed: 0, missed: new Set(), current: queue.shift() ?? null, queue };
}

function recordResult(session, correct) {
  if (!correct) session.missed.add(session.current);
  if (!correct && session.repeatMissed) session.queue.push(session.current);
  else session.completed++;
}

function nextItem(session) {
  session.current = session.queue.shift() ?? null;
  return session.current;
}

// Words answered correctly the first time they appeared.
function sessionScore({ total, missed }) {
  const correct = total - missed.size;
  return { correct, percent: total ? Math.round(correct / total * 100) : 0 };
}
