/** IDs of playlists the user wants played in reverse. Persisted across sessions. */
export const reversedPlaylists = storage.defineItem<string[]>('local:reversedPlaylists', {
  fallback: [],
});

export async function setReversed(playlistId: string, reversed: boolean): Promise<void> {
  const ids = new Set(await reversedPlaylists.getValue());
  if (reversed) ids.add(playlistId);
  else ids.delete(playlistId);
  await reversedPlaylists.setValue([...ids]);
}
