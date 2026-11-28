import { weightProgress } from '@/domain/weight-progress';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { Pressable } from '@/components/pressable';
import { usePreferences, useDefaultPeriod } from '@/hooks/use-preferences';
import { displayWeight, weightToPounds } from '@/domain/account';
import { useColors } from '@/providers/appearance';
import { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useJournal, updateJournal } from '@/data/journal-store';
import { formatDate, parseDate, periodStart, today, type ChartWeightPoint } from '@/domain/journal';
import {
  Body,
  Button,
  Card,
  Label,
  Page,
  PeriodControl,
  Row,
  Title,
  NumericField,
  Notice,
  useAction,
} from '@/components/ui';
import { WeightChart } from '@/components/weight-chart';

export default function WeightPage() {
  const C = useColors();
  const { journal } = useJournal();
  const [period, setPeriod] = useDefaultPeriod();
  const { units } = usePreferences();
  const unit = units === 'metric' ? 'kg' : 'lb';
  const [held, setHeld] = useState<ChartWeightPoint | null>(null);
  const weights = journal.weights.filter((w) => w.date <= today());
  const entries = weights.filter((w) => w.date >= periodStart(period));
  const latest = weights.at(-1);
  const goal = journal.preferences.weightGoal;
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState('');
  const action = useAction();
  const first = entries[0];
  const windowProgress = weightProgress(first?.pounds, entries.at(-1)?.pounds, goal?.pounds);
  const progress = windowProgress?.progress ?? 0;
  const direction = windowProgress?.direction ?? -1;
  const achieved = windowProgress?.achieved ?? 0;
  const remaining = windowProgress?.remaining ?? null;

  const change = first && entries.length > 1 ? latest!.pounds - first.pounds : null;
  const difference = (days: number) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const logs = weights.filter((w) => w.date >= today(cutoff));
    return logs.length > 1 ? logs.at(-1)!.pounds - logs[0].pounds : null;
  };
  const delta = (n: number | null) =>
    n === null ? '—' : `${n > 0 ? '+' : ''}${displayWeight(n, units)} ${unit}`;
  const span =
    entries.length > 1
      ? (parseDate(entries.at(-1)!.date).getTime() - parseDate(first.date).getTime()) / 86400000
      : 0;
  const weekly = change !== null && span >= 7 ? (change / span) * 7 : null;
  return (
    <Page
      title="Weight Tracker"
      eyebrow="Body composition"
      action={
        <Button icon="plus" onPress={() => router.push('/weight')}>
          Log weight
        </Button>
      }
    >
      <PeriodControl value={period} onChange={setPeriod} />
      <Card style={{ gap: 20 }}>
        <Row style={{ alignItems: 'stretch', gap: 18 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={{ color: C.muted, fontSize: 14, fontWeight: '600' }}>Current Weight</Text>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{
                color: C.text,
                fontSize: 28,
                fontWeight: '500',
                letterSpacing: -1,
                fontVariant: ['tabular-nums'],
              }}
            >
              {held
                ? displayWeight(held.pounds, units)
                : latest
                  ? displayWeight(latest.pounds, units)
                  : '—'}
              <Text style={{ fontSize: 14, letterSpacing: 0 }}> {unit}</Text>
            </Text>
            <Text style={{ color: C.blue, fontSize: 16, fontWeight: '500' }}>{delta(change)}</Text>
          </View>
          <View style={{ width: 0.5, backgroundColor: C.border }} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit target weight"
            onPress={() => {
              setGoalInput(goal ? String(displayWeight(goal.pounds, units)) : '');
              setGoalOpen(true);
            }}
            style={{ flex: 1, gap: 8, justifyContent: 'center' }}
          >
            <Text style={{ color: C.muted, fontSize: 14, fontWeight: '600' }}>Target Weight</Text>
            <Text style={{ color: C.text, fontSize: 28, fontWeight: '500', letterSpacing: -1 }}>
              {goal ? displayWeight(goal.pounds, units) : '—'}
              <Text style={{ fontSize: 14 }}> {unit}</Text>
            </Text>
            <Text style={{ color: C.muted, fontSize: 11 }}>
              {goal
                ? windowProgress
                  ? `${Math.round(progress * 100)}% of goal`
                  : 'No data in this period'
                : 'Tap to set a goal'}
            </Text>
            <View
              style={{
                height: 9,
                borderRadius: 8,
                backgroundColor: C.elevated,
                overflow: 'hidden',
              }}
            >
              <LinearGradient
                colors={[`${C.blue}55`, C.blue]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ width: `${progress * 100}%`, height: 9, borderRadius: 8 }}
              />
            </View>
          </Pressable>
        </Row>
        <Text style={{ color: C.muted, fontSize: 12 }}>
          {held
            ? held.periodLabel
            : latest
              ? `Last recorded ${formatDate(latest.date)}`
              : 'Log your first weigh-in to begin.'}
        </Text>
      </Card>
      <Card style={{ padding: 16, gap: 15 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: C.text, fontSize: 14, fontWeight: '500' }}>Weight over time</Text>
          <Label>{period === 'All' ? 'ALL HISTORY' : period.toUpperCase()}</Label>
        </Row>
        <WeightChart entries={entries} period={period} onHoldChange={setHeld} />
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button quiet onPress={() => router.push('/weight-history')}>
            History
          </Button>
        </Row>
      </Card>
      <Card>
        <Row style={{ gap: 22 }}>
          <View style={{ width: 100, height: 100, alignItems: 'center', justifyContent: 'center' }}>
            <Svg
              width={100}
              height={100}
              style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
            >
              <Defs>
                <SvgGradient id="goal-ring-hue" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={C.blue} stopOpacity={0.33} />
                  <Stop offset="0.55" stopColor={C.blue} stopOpacity={0.7} />
                  <Stop offset="1" stopColor={C.blue} stopOpacity={1} />
                </SvgGradient>
              </Defs>
              <Circle cx={50} cy={50} r={42} stroke={C.elevated} strokeWidth={9} fill="none" />
              <Circle
                cx={50}
                cy={50}
                r={42}
                stroke="url(#goal-ring-hue)"
                strokeWidth={9}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={264}
                strokeDashoffset={264 * (1 - progress)}
              />
            </Svg>
            <Text style={{ color: C.text, fontSize: 27, fontWeight: '600' }}>
              {windowProgress ? `${Math.round(progress * 100)}%` : '—'}
            </Text>
          </View>
          <View style={{ width: 0.5, height: 84, backgroundColor: C.border }} />
          <View style={{ flex: 1, gap: 12 }}>
            <Title size={17}>Progress to Goal</Title>
            <Text style={{ color: C.text, fontSize: 18 }}>
              {windowProgress
                ? `${displayWeight(Math.max(0, achieved), units)} ${unit} ${direction < 0 ? 'lost' : 'gained'}`
                : 'Set your target'}
            </Text>
            <Text style={{ color: C.muted, fontSize: 15 }}>
              {remaining === null
                ? 'Your progress starts here'
                : `${displayWeight(remaining, units)} ${unit} remaining`}
            </Text>
          </View>
        </Row>
      </Card>
      <Card style={{ gap: 18 }}>
        <Title size={18}>Change</Title>
        <Row style={{ alignItems: 'stretch', gap: 12 }}>
          {[7, 30, 84].map((days, index) => (
            <View
              key={days}
              style={{
                flex: 1,
                gap: 9,
                borderLeftWidth: index ? 0.5 : 0,
                borderColor: C.border,
                paddingLeft: index ? 12 : 0,
              }}
            >
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={{ color: C.text, fontSize: 20, fontWeight: '500', letterSpacing: -0.7 }}
              >
                {delta(difference(days))}
              </Text>
              <Text style={{ color: C.muted, fontSize: 11 }}>
                Last {days === 84 ? '12 weeks' : `${days} days`}
              </Text>
            </View>
          ))}
        </Row>
      </Card>
      <Card style={{ gap: 10 }}>
        <Title size={18}>Trend</Title>
        <Row style={{ alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={{ color: C.text, fontSize: 27, fontWeight: '600', letterSpacing: -1 }}>
              {change === null
                ? 'No trend yet'
                : change < 0
                  ? 'Downward'
                  : change > 0
                    ? 'Upward'
                    : 'Steady'}
            </Text>
            <Body>{weekly === null ? 'More history needed' : `${delta(weekly)} / week (avg)`}</Body>
          </View>
          {entries.length > 1 && (
            <Svg width="42%" height={90} viewBox="0 0 160 90">
              <Path
                d={entries
                  .map(
                    (w, i) =>
                      `${i ? 'L' : 'M'}${(i / (entries.length - 1)) * 156 + 2},${75 - ((w.pounds - Math.min(...entries.map((x) => x.pounds))) / Math.max(1, Math.max(...entries.map((x) => x.pounds)) - Math.min(...entries.map((x) => x.pounds)))) * 55}`,
                  )
                  .join(' ')}
                stroke={C.blue}
                strokeWidth={2}
                fill="none"
                strokeLinejoin="round"
              />
            </Svg>
          )}
        </Row>
      </Card>
      <Modal
        visible={goalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setGoalOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#000b', justifyContent: 'center', padding: 24 }}>
          <Card style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Title>Target weight</Title>
              <Button quiet icon="close" label="Close goal" onPress={() => setGoalOpen(false)} />
            </Row>
            <NumericField
              label={`Target (${unit})`}
              value={goalInput}
              onChangeText={setGoalInput}
              max={units === 'metric' ? 650 : 1433}
            />
            {action.error && <Notice message={action.error} />}
            <Button
              loading={action.busy}
              onPress={() =>
                void action.run(async () => {
                  const pounds = weightToPounds(Number(goalInput), units);
                  if (!Number.isFinite(pounds) || pounds <= 0 || pounds > 1433)
                    throw new Error('Enter a valid target weight.');
                  if (!latest) throw new Error('Log a starting weight first.');
                  await updateJournal((j) => {
                    j.preferences.weightGoal = { pounds, startPounds: latest.pounds };
                  });
                  setGoalOpen(false);
                })
              }
            >
              Save target
            </Button>
            {goal && (
              <Button
                quiet
                onPress={() =>
                  void action.run(async () => {
                    await updateJournal((j) => {
                      delete j.preferences.weightGoal;
                    });
                    setGoalOpen(false);
                  })
                }
              >
                Remove target
              </Button>
            )}
          </Card>
        </View>
      </Modal>
    </Page>
  );
}
