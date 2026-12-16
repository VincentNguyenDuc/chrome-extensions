// Example of typed, persisted state. Files in utils/ are auto-imported by WXT.
export const counter = storage.defineItem<number>('local:counter', { fallback: 0 });

export async function incrementCounter(): Promise<number> {
  const next = (await counter.getValue()) + 1;
  await counter.setValue(next);
  return next;
}
