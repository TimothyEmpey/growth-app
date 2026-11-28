import { forwardRef } from 'react';
import { Pressable as NativePressable, type PressableProps, type View } from 'react-native';
import { hapticFeedback, type HapticKind } from '@/services/haptics';

// Keep native press, accessibility, ref, and gesture semantics in one shared control.
export const Pressable = forwardRef<View, PressableProps & { haptic?: HapticKind | false }>(
  function Pressable({ onPress, onLongPress, haptic = 'selection', ...props }, ref) {
    return (
      <NativePressable
        {...props}
        ref={ref}
        onPress={
          onPress
            ? (event) => {
                if (haptic && !props.disabled) hapticFeedback(haptic);
                onPress(event);
              }
            : undefined
        }
        onLongPress={
          onLongPress
            ? (event) => {
                if (haptic && !props.disabled) hapticFeedback('light');
                onLongPress(event);
              }
            : undefined
        }
      />
    );
  },
);
