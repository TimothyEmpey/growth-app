import * as Haptics from 'expo-haptics';
export type HapticKind = 'selection' | 'light' | 'success' | 'error';

let lastFeedback = 0;
export function hapticFeedback(kind: HapticKind = 'selection') {
  // Coalesce nested presses and rapid picker changes without delaying their actions.
  const now = Date.now();
  if (now - lastFeedback < 80) return;
  lastFeedback = now;
  const feedback =
    kind === 'selection'
      ? Haptics.selectionAsync()
      : kind === 'light'
        ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        : Haptics.notificationAsync(
            kind === 'success'
              ? Haptics.NotificationFeedbackType.Success
              : Haptics.NotificationFeedbackType.Error,
          );
  void feedback.catch(() => {});
}
