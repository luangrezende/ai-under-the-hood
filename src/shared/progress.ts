// Which chapters the reader walked to the end, kept only in this browser. Without storage it just remembers nothing.

const KEY = "aiuth.finished";

export function finished(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

/** Marks the chapter in the address bar (#/see) as finished. */
export function markFinished(): void {
  const id = location.hash.replace(/^#\/?/, "");
  if (!id) return;
  try {
    const done = finished();
    done.add(id);
    localStorage.setItem(KEY, JSON.stringify([...done]));
  } catch {
    // Private mode or blocked storage: progress is a convenience, not needed.
  }
}
