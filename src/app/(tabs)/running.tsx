import { ActivityCalendar, CARDIO_CARD_HEIGHT } from '@/components/activity-calendar';
import { usePreferences, useDefaultPeriod } from '@/hooks/use-preferences';
import { distanceValue } from '@/domain/account';
import { useColors } from '@/providers/appearance';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { duration, pace, periodStart, today } from '@/domain/journal';
import type { ActivityFilter, Connection } from '@/domain/types';
import {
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
import { useJournal } from '@/data/journal-store';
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
  const yearStart = `${today().slice(0, 4)}-01-01`;
  const queryStart = periodStart(period) < yearStart ? periodStart(period) : yearStart;
  const stravaRuns = useQuery({
    queryKey: ['connected-runs', 'strava', period, activity],
    queryFn: ({ signal }) => getAllStravaRuns(queryStart, today(), activity, signal),
    enabled: stravaEnabled,
    refetchInterval: connection.data?.connected && !connection.data.complete ? 5000 : false,
  });
  const healthRuns = useQuery({
    queryKey: ['apple-health-runs', period],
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
          .filter((item) => item.localDate >= yearStart && item.localDate <= today())
          .map((item) => item.localDate)}
        start={yearStart}
        loading={loadingRuns}
      />
      <Row style={{ alignItems: 'stretch', gap: 14 }}>
        {[
          {
            label: units === 'metric' ? 'Total kilometers' : 'Total miles',
            value: summary ? distance.toFixed(2) : connected ? '—' : '0.00',
            unit: distanceUnit,
          },
          {
            label: 'Total active time',
            value: summary ? duration(summary.movingSeconds) : connected ? '—' : '0m',
            unit: '',
          },
        ].map((metric) => (
          <Card
            key={metric.label}
            style={{ flex: 1, minWidth: 0, gap: 20, padding: 16, height: CARDIO_CARD_HEIGHT }}
          >
            <Label>{metric.label}</Label>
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
            <View style={{ height: 3, borderRadius: 2, width: 32, backgroundColor: C.blue }} />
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
    </Page>
  );
}
