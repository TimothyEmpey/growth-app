// Goal progress is relative to the first actual measurement in the selected window.
export function weightProgress(
  start: number | undefined,
  current: number | undefined,
  target: number | undefined,
) {
  if (start === undefined || current === undefined || target === undefined) return null;
  const direction = target > start ? 1 : -1;
  const distance = Math.abs(target - start);
  const achieved = (current - start) * direction;
  const remaining = Math.max(0, (target - current) * direction);
  return {
    direction,
    achieved,
    remaining,
    progress:
      distance === 0 ? (current === target ? 1 : 0) : Math.max(0, Math.min(1, achieved / distance)),
  };
}
