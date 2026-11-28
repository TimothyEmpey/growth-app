import { usePreferences, useDefaultPeriod } from '@/hooks/use-preferences';
import { displayWeight } from '@/domain/account';
import { useColors } from '@/providers/appearance';
import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useJournal } from '@/data/journal-store';
import { formatDate, periodStart, today, type ChartWeightPoint } from '@/domain/journal';
import { Body, Button, Card, Icon, Page, PeriodControl, Row, Title } from '@/components/ui';
import { WeightChart } from '@/components/weight-chart';

export default function WeightPage() {
  const C = useColors();
  const { width } = useWindowDimensions();
  const compact = width < 600;
  const { journal } = useJournal();
  const [period, setPeriod] = useDefaultPeriod();
  const { units } = usePreferences();
  const weightUnit = units === 'metric' ? 'kg' : 'lb';
  const [heldWeight, setHeldWeight] = useState<ChartWeightPoint | null>(null);
  // The chart and change use the selected period; the headline weight uses the full history.
  const entries = journal.weights.filter((w) => w.date >= periodStart(period) && w.date <= today());
  const latest = journal.weights.at(-1);
  const change = entries.length > 1 ? entries.at(-1)!.pounds - entries[0].pounds : null;
  return (
    <Page
      title="Weight"
      eyebrow="Body composition"
      action={
        <Button icon="plus" onPress={() => router.push('/weight')}>
          Log weight
        </Button>
      }
    >
      <Card style={compact ? { padding: 16, gap: 12 } : undefined}>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Row>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: `${C.blue}12`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="chart" color={C.blue} size={18} />
            </View>
            <Title size={18}>Body weight</Title>
          </Row>
          <PeriodControl compact value={period} onChange={setPeriod} />
        </Row>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <View style={{ gap: compact ? 4 : 7 }}>
            <Text
              style={{
                color: C.text,
                fontSize: compact ? 40 : 48,
                fontWeight: '400',
                letterSpacing: -2,
                fontVariant: ['tabular-nums'],
              }}
            >
              {heldWeight
                ? displayWeight(heldWeight.pounds, units)
                : latest
                  ? displayWeight(latest.pounds, units)
                  : '—'}
              <Text style={{ color: C.muted, fontSize: compact ? 16 : 18, letterSpacing: 0 }}>
                {' '}
                {weightUnit}
              </Text>
            </Text>
            <Body>
              {heldWeight
                ? heldWeight.periodLabel
                : latest
                  ? `Last recorded ${formatDate(latest.date, { month: 'short', day: 'numeric' })}`
                  : 'No history'}
            </Body>
          </View>
          <View style={{ gap: compact ? 4 : 7, alignItems: 'flex-end' }}>
            <Text style={{ color: C.blue, fontSize: 18, fontWeight: '500' }}>
              {change === null
                ? '—'
                : `${change > 0 ? '+' : ''}${displayWeight(change, units)} ${weightUnit}`}
            </Text>
            <Body>
              {period === 'All'
                ? 'Across all history'
                : `Last ${period === 'Week' ? '7' : period === 'Month' ? '30' : '365'} days`}
            </Body>
          </View>
        </Row>
        <WeightChart entries={entries} period={period} onHoldChange={setHeldWeight} />
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button quiet onPress={() => router.push('/weight-history')}>
            History
          </Button>
        </Row>
      </Card>
    </Page>
  );
}
