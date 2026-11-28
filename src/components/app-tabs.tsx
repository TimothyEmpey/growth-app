import { useAppearance, useColors } from '@/providers/appearance';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import { hapticFeedback } from '@/services/haptics';

export default function AppTabs() {
  const C = useColors();
  const { preference, scheme } = useAppearance();
  const path = usePathname();
  const lastTab = useRef(path);
  useEffect(() => {
    if (!['/', '/maxes', '/running', '/diet', '/account'].includes(path)) return;
    if (lastTab.current !== path) hapticFeedback();
    lastTab.current = path;
  }, [path]);
  return (
    <NativeTabs
      key={`${preference}-${scheme}`}
      backgroundColor={`${C.surface}E6`}
      blurEffect={scheme === 'dark' ? 'systemMaterialDark' : 'systemMaterialLight'}
      disableTransparentOnScrollEdge
      tintColor={C.blue}
      iconColor={{ default: C.muted, selected: C.blue }}
      labelStyle={{ color: C.muted, selected: { color: C.blue } }}
      shadowColor={C.border}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Weight</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="scalemass" md="monitor_weight" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="maxes">
        <NativeTabs.Trigger.Label>Lifting</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="dumbbell.fill" md="fitness_center" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="running">
        <NativeTabs.Trigger.Label>Activity</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="figure.run" md="directions_run" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="diet">
        <NativeTabs.Trigger.Label>Diet</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Label>Account</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape.fill" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
