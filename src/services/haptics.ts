export type HapticKind = 'selection' | 'light' | 'success' | 'error';

// Web stays silent; native devices use the platform's tactile feedback.
export function hapticFeedback(_kind: HapticKind = 'selection') {}
