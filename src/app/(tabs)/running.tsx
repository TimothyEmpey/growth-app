import { weeklyGoalScale } from '@/domain/cardio-goals';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from '@/components/pressable';
import { ActivityCalendar, CARDIO_CARD_HEIGHT } from '@/components/activity-calendar';
import { usePreferences, useDefaultPeriod } from '@/hooks/use-preferences';
import { distanceValue } from '@/domain/account';
import { useColors } from '@/providers/appearance';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { duration, pace, periodStart, today } from '@/domain/journal';
import type { ActivityFilter, Connection } from '@/domain/types';
import {
  NumericField,
  useAction,
  Body,
  Button,
  Card,
  Empty,
  Label,
  Notice,
  Page,
  PeriodControl,
  Row,
  Title,
} from '@/components/ui';
import { RunHistoryRow } from '@/components/run-history-row';
import { Dropdown } from '@/components/dropdown';
import { useJournal, updateJournal } from '@/data/journal-store';
import { getAppleHealthRuns } from '@/services/apple-health';
import { getAllStravaRuns } from '@/services/connected-runs';
import { activityLabel, filterActivities, mergeConnectedRuns, summarizeRuns } from '@/domain/runs';

const activityOptions: { value: ActivityFilter; label: string }[] = [
  { value: 'all', label: 'All activities' },
  { value: 'run', label: 'Running' },
  { value: 'walk', label: 'Walking' },
  { value: 'hike', label: 'Hiking' },
  { value: 'ride', label: 'Cycling' },
  { value: 'swim', label: 'Swimming' },
  { value: 'strength', label: 'Strength' },
  { value: 'other', label: 'Other' },
];

export default function RunningPage() {
  const C = useColors();
  const [period, setPeriod] = useDefaultPeriod();
  const [activity, setActivity] = useState<ActivityFilter>('all');
  const { units } = usePreferences();
  const distanceUnit = units === 'metric' ? 'km' : 'mi';
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [distanceGoal, setDistanceGoal] = useState('');
  const [timeGoal, setTimeGoal] = useState('');
  const goalAction = useAction();
  const client = useQueryClient();
  const { journal } = useJournal();
  const params = useLocalSearchParams<{ strava?: string; error?: string }>();
  const connection = useQuery({
    queryKey: ['strava'],
    queryFn: ({ signal }) => api<Connection>('/api/strava/status', { signal }),
    retry: false,
    refetchInterval: (q) => (q.state.data?.connected && !q.state.data?.complete ? 4000 : false),
  });
  useEffect(() => {
    if (params.strava === 'connected') {
      void client.invalidateQueries({ queryKey: ['strava'] });
      void client.invalidateQueries({ queryKey: ['runs'] });
      void client.invalidateQueries({ queryKey: ['connected-runs'] });
      void client.invalidateQueries({ queryKey: ['run-days'] });
    }
  }, [params.strava, client]);
  const stravaEnabled = !!connection.data?.connected;
  const healthEnabled = Platform.OS === 'ios' && journal.preferences.appleHealthConnected;
  const now = new Date();
  const calendarStart = today(new Date(now.getFullYear(), now.getMonth() - 5, 1));
  const queryStart = periodStart(period) < calendarStart ? periodStart(period) : calendarStart;
  const stravaRuns = useQuery({
    queryKey: ['connected-runs', 'strava', period, activity, queryStart],
    queryFn: ({ signal }) => getAllStravaRuns(queryStart, today(), activity, signal),
    enabled: stravaEnabled,
    refetchInterval: connection.data?.connected && !connection.data.complete ? 5000 : false,
  });
  const healthRuns = useQuery({
    queryKey: ['apple-health-runs', period, queryStart],
    queryFn: () => getAppleHealthRuns(queryStart, today()),
    enabled: healthEnabled,
  });
  const connected = !!connection.data?.connected || journal.preferences.appleHealthConnected;
  const allItems = filterActivities(
    mergeConnectedRuns(stravaRuns.data ?? [], healthRuns.data ?? []),
    activity,
  );
  const items = allItems.filter(
    (item) => item.localDate >= periodStart(period) && item.localDate <= today(),
  );
  const loadingRuns =
    (stravaEnabled && stravaRuns.isPending) || (healthEnabled && healthRuns.isPending);
  const summary = connected && !loadingRuns ? summarizeRuns(items) : undefined;
  const averagePace = summary ? pace(summary.movingSeconds, summary.distanceMeters, units) : '—';
  const activityNoun = activityLabel(activity, true).toLowerCase();
  const distance = summary ? distanceValue(summary.distanceMeters, units) : 0;
  const hours = summary ? summary.movingSeconds / 3600 : 0;
  const averageSpeed = hours > 0 && distance > 0 ? (distance / hours).toFixed(1) : '—';
  const averageDuration = summary?.count
    ? duration(Math.round(summary.movingSeconds / summary.count))
    : '—';
  const weeklyGoals = journal.preferences.cardioGoals;
  const earliest = allItems.reduce(
    (first, item) => (item.localDate < first ? item.localDate : first),
    today(),
  );
  const goalScale = weeklyGoalScale(period === 'All' ? earliest : periodStart(period), today());
  const openGoals = () => {
    setDistanceGoal(
      weeklyGoals?.distanceMeters
        ? String(Number(distanceValue(weeklyGoals.distanceMeters, units).toFixed(2)))
        : '',
    );
    setTimeGoal(weeklyGoals?.activeSeconds ? String(weeklyGoals.activeSeconds / 60) : '');
    setGoalsOpen(true);
  };
  const distanceFocused = ['run', 'walk', 'hike'].includes(activity);
  const speedFocused = ['ride', 'swim'].includes(activity);
  return (
    <Page title="Cardio" eyebrow="Cardio / Endurance">
      <Row
        style={{
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}
      >
        <Title size={18}>Your {activity === 'all' ? 'activity' : activityNoun} overview</Title>
        <Row style={{ alignItems: 'flex-start', flexWrap: 'wrap', maxWidth: '100%' }}>
          <Dropdown
            label="Activity type"
            value={activity}
            options={activityOptions}
            onChange={setActivity}
          />
          <PeriodControl value={period} onChange={setPeriod} />
        </Row>
      </Row>
      <ActivityCalendar
        dates={allItems
          .filter((item) => item.localDate >= calendarStart && item.localDate <= today())
          .map((item) => item.localDate)}
        start={calendarStart}
        loading={loadingRuns}
      />
      <Row style={{ alignItems: 'stretch', gap: 14 }}>
        {[
          {
            label: units === 'metric' ? 'Total kilometers' : 'Total miles',
            value: summary ? distance.toFixed(2) : connected ? '—' : '0.00',
            unit: distanceUnit,
            target: weeklyGoals?.distanceMeters
              ? distanceValue(weeklyGoals.distanceMeters, units) * goalScale
              : undefined,
            actual: summary ? distance : undefined,
          },
          {
            target: weeklyGoals?.activeSeconds ? weeklyGoals.activeSeconds * goalScale : undefined,
            actual: summary?.movingSeconds,
            label: 'Total active time',
            value: summary ? duration(summary.movingSeconds) : connected ? '—' : '0m',
            unit: '',
          },
        ].map((metric) => (
          <Card
            key={metric.label}
            style={{ flex: 1, minWidth: 0, gap: 12, padding: 16, height: CARDIO_CARD_HEIGHT }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Set ${metric.label.toLowerCase()} goal`}
              onPress={openGoals}
            >
              <Label>{metric.label}</Label>
            </Pressable>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                color: C.text,
                fontSize: 32,
                fontWeight: '400',
                fontVariant: ['tabular-nums'],
                letterSpacing: -1,
              }}
            >
              {metric.value}
              <Text style={{ fontSize: 13, color: C.muted, letterSpacing: 0 }}> {metric.unit}</Text>
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit weekly cardio goals"
              onPress={openGoals}
              style={{ gap: 7 }}
            >
              <View
                style={{
                  height: 10,
                  borderRadius: 4,
                  backgroundColor: C.elevated,
                  overflow: 'hidden',
                }}
              >
                <LinearGradient
                  colors={[`${C.blue}55`, C.blue]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    height: 10,
                    borderRadius: 4,
                    width: `${metric.target && metric.actual !== undefined ? Math.max(0, Math.min(100, (metric.actual / metric.target) * 100)) : 0}%`,
                  }}
                />
              </View>
              <Row style={{ justifyContent: 'space-between', gap: 4 }}>
                <Text style={{ color: C.blue, fontSize: 9 }}>
                  {metric.target
                    ? metric.actual === undefined
                      ? '—'
                      : `${Math.round((metric.actual / metric.target) * 100)}% OF GOAL`
                    : 'SET WEEKLY GOAL'}
                </Text>
                <Text numberOfLines={1} style={{ color: C.muted, fontSize: 9, flexShrink: 1 }}>
                  {metric.target
                    ? `GOAL · ${metric.unit ? `${Number(metric.target.toFixed(1))} ${metric.unit}` : duration(Math.round(metric.target))}`
                    : 'EDIT'}
                </Text>
              </Row>
            </Pressable>
          </Card>
        ))}
      </Row>
      {(distanceFocused || speedFocused || activity !== 'all') && (
        <Row style={{ justifyContent: 'space-between' }}>
          <Body>
            {distanceFocused
              ? `Average ${units === 'metric' ? 'kilometer' : 'mile'} pace`
              : speedFocused
                ? 'Average speed'
                : 'Average duration'}
          </Body>
          <Text style={{ color: C.text, fontSize: 16 }}>
            {distanceFocused
              ? `${averagePace} / ${distanceUnit}`
              : speedFocused
                ? `${averageSpeed} ${distanceUnit}/h`
                : averageDuration}
          </Text>
        </Row>
      )}
      {connection.data?.connected && !connection.data.complete && (
        <Card>
          <Row>
            <ActivityIndicator color={C.blue} />
            <Body>
              Importing your history · {connection.data?.importedCount ?? 0} activities found.
              Totals are incomplete until import finishes.
            </Body>
          </Row>
        </Card>
      )}
      {connection.data?.error && <Notice message={connection.data.error} />}
      {params.error && (
        <Notice
          message={
            params.error === 'access_denied'
              ? 'Strava connection cancelled. You can try again whenever you’re ready.'
              : 'Strava could not be connected. Open Account → Connections to try again.'
          }
        />
      )}
      <Card>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Title size={20}>{activityLabel(activity)} history</Title>
          <Label>{connected ? 'From your connections' : 'Your miles, in one place'}</Label>
        </Row>
        {!connected ? (
          <Empty
            icon={activity === 'hike' ? 'hike' : 'run'}
            title={`Bring your ${activityNoun} into Growth`}
            action={
              <Button icon="link" onPress={() => router.push('/account/connections')}>
                Manage connections
              </Button>
            }
          >
            Connect a supported service to see your {activityNoun}, distance, and pace together.
          </Empty>
        ) : loadingRuns ? (
          <ActivityIndicator color={C.blue} />
        ) : stravaRuns.error || healthRuns.error ? (
          <>
            <Notice
              message={(stravaRuns.error ?? healthRuns.error)?.message ?? 'Activities unavailable.'}
            />
            <Button
              quiet
              onPress={() => void Promise.all([stravaRuns.refetch(), healthRuns.refetch()])}
            >
              Try again
            </Button>
          </>
        ) : items.length === 0 ? (
          <Empty
            icon={activity === 'hike' ? 'hike' : 'run'}
            title={`No ${activityNoun} in this period`}
          >
            Your next {activityLabel(activity).toLowerCase()} will appear here after it syncs from a
            connection.
          </Empty>
        ) : (
          <View>
            {items.slice(0, 5).map((run) => (
              <RunHistoryRow key={run.id} run={run} units={units} />
            ))}
          </View>
        )}
        {items.length > 0 && (
          <Row style={{ justifyContent: 'flex-end' }}>
            <Button
              quiet
              onPress={() =>
                router.push({
                  pathname: '/run-history',
                  params: { period, activity },
                })
              }
            >
              History
            </Button>
          </Row>
        )}
        {connection.data?.connected && connection.data.lastSync && (
          <Body>Last synced {new Date(connection.data.lastSync).toLocaleString()}</Body>
        )}
      </Card>
      <Modal
        visible={goalsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setGoalsOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#000b', justifyContent: 'center', padding: 24 }}>
          <Card style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Title>Weekly cardio goals</Title>
              <Button quiet icon="close" label="Close goals" onPress={() => setGoalsOpen(false)} />
            </Row>
            <Body>
              Targets scale to the selected period. Leave a field blank to remove its goal. All uses
              the span from your first activity to today.
            </Body>
            <NumericField
              label={`Distance per week (${distanceUnit})`}
              value={distanceGoal}
              onChangeText={setDistanceGoal}
              max={6000}
              decimals={2}
            />
            <NumericField
              label="Active minutes per week"
              value={timeGoal}
              onChangeText={setTimeGoal}
              max={10080}
            />
            {goalAction.error && <Notice message={goalAction.error} />}
            <Button
              loading={goalAction.busy}
              onPress={() =>
                void goalAction.run(async () => {
                  const meters = distanceGoal.trim()
                    ? Number(distanceGoal) * (units === 'metric' ? 1000 : 1609.344)
                    : undefined;
                  const seconds = timeGoal.trim() ? Number(timeGoal) * 60 : undefined;
                  if (
                    (meters !== undefined &&
                      (!Number.isFinite(meters) || meters <= 0 || meters > 10000000)) ||
                    (seconds !== undefined &&
                      (!Number.isFinite(seconds) || seconds <= 0 || seconds > 604800))
                  )
                    throw new Error('Enter a positive weekly goal or leave the field blank.');
                  await updateJournal((j) => {
                    j.preferences.cardioGoals = { distanceMeters: meters, activeSeconds: seconds };
                  });
                  setGoalsOpen(false);
                })
              }
            >
              Save goals
            </Button>
          </Card>
        </View>
      </Modal>
    </Page>
  );
}
