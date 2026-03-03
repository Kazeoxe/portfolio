/**
 * TODO: cleanup & optimize (currently very brute-forcey)
 * Generic 2D grid navigation.
 * Given items with { col, row } positions, returns the index of the item
 * in the requested direction from the currently selected item.
 *
 * Priority (horizontal):
 *   1. Same row, strictly in direction
 *   2. Any row, strictly in direction  (sorted by col distance, then row distance)
 *   3. Wrap: jump to extreme column, sorted by row distance
 *
 * Priority (vertical):
 *   1. Same column, strictly in direction
 *   2. Any column, strictly in direction  (sorted by row distance, then col distance)
 *   3. Wrap: jump to extreme row, sorted by col distance
 */
export function navigateGrid<T extends { col: number; row: number }>(
  items: T[],
  currentIndex: number,
  dirRow: -1 | 0 | 1,
  dirCol: -1 | 0 | 1,
): number {
  if (items.length <= 1) return currentIndex;
  // If nothing is selected yet, default to first item
  if (currentIndex < 0 || currentIndex >= items.length) return 0;

  const current = items[currentIndex];
  const others = items.map((item, i) => ({ item, i })).filter(({ i }) => i !== currentIndex);

  type Candidate = { item: T; i: number };
  let candidates: Candidate[] = [];

  if (dirCol !== 0) {
    // Step 1: same row, strictly in direction
    candidates = others.filter(({ item }) =>
      item.row === current.row && Math.sign(item.col - current.col) === dirCol,
    );
    // Step 2: any row, strictly in direction
    if (!candidates.length) {
      candidates = others.filter(({ item }) => Math.sign(item.col - current.col) === dirCol);
    }
    // Step 3: wrap to extreme column
    if (!candidates.length) {
      const wrapCol = dirCol > 0
        ? Math.min(...others.map(({ item }) => item.col))
        : Math.max(...others.map(({ item }) => item.col));
      candidates = others.filter(({ item }) => item.col === wrapCol);
    }
    candidates.sort((a, b) =>
      Math.abs(a.item.col - current.col) - Math.abs(b.item.col - current.col) ||
      Math.abs(a.item.row - current.row) - Math.abs(b.item.row - current.row),
    );
  } else {
    // Step 1: same column, strictly in direction
    candidates = others.filter(({ item }) =>
      item.col === current.col && Math.sign(item.row - current.row) === dirRow,
    );
    // Step 2: any column, strictly in direction
    if (!candidates.length) {
      candidates = others.filter(({ item }) => Math.sign(item.row - current.row) === dirRow);
    }
    // Step 3: wrap to extreme row
    if (!candidates.length) {
      const wrapRow = dirRow > 0
        ? Math.min(...others.map(({ item }) => item.row))
        : Math.max(...others.map(({ item }) => item.row));
      candidates = others.filter(({ item }) => item.row === wrapRow);
    }
    candidates.sort((a, b) =>
      Math.abs(a.item.row - current.row) - Math.abs(b.item.row - current.row) ||
      Math.abs(a.item.col - current.col) - Math.abs(b.item.col - current.col),
    );
  }

  return candidates.length > 0 ? candidates[0].i : currentIndex;
}
