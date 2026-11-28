// Count local calendar days via UTC ordinals to avoid daylight-saving hour changes.
export function weeklyGoalScale(start: string, end: string) {
  const ordinal = (date: string) => {
    const [year, month, day] = date.split('-').map(Number);
    return Date.UTC(year, month - 1, day) / 86400000;
  };
  return Math.max(1, ordinal(end) - ordinal(start) + 1) / 7;
}
