import { useColors } from '@/providers/appearance';
import { usePreferences } from '@/hooks/use-preferences';
import { displayWeight } from '@/domain/account';
import { useJournal } from '@/data/journal-store';
import { exerciseRepFilter, liftsForRep, formatDate } from '@/domain/journal';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from '@/components/pressable';
import { Body, Button, Label, Page, Row } from '@/components/ui';

export default function MaxesPage() {
  const C = useColors();
  const { journal } = useJournal();
  const { units } = usePreferences();
  const unit = units === 'metric' ? 'kg' : 'lb';
  return (
    <Page title="Strength targets" eyebrow="Performance / 01">
      <View style={{ gap: 36 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: C.muted, fontSize: 13 }}>Your goals. Your next milestone.</Text>
          <Button quiet icon="plus" label="Add exercise" onPress={() => router.push('/lift')} />
        </Row>
        {journal.exercises.map((exercise) => {
          const rep = exerciseRepFilter(exercise);
          const records = liftsForRep(
            journal.lifts.filter((r) => r.exerciseId === exercise.id),
            rep,
          );
          const current = records[0];

          const goal = exercise.targets?.[rep];
          const ratio = goal && current ? current.pounds / goal : 0;
          return (
            <Pressable
              key={exercise.id}
              accessibilityRole="button"
              accessibilityLabel={`Open ${exercise.name}`}
              onPress={() => router.push({ pathname: '/lift', params: { id: exercise.id } })}
              style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.7 : 1 })}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '600', flex: 1 }}>
                  {exercise.name}
                </Text>
                <Text
                  style={{
                    color: C.text,
                    fontSize: 27,
                    fontWeight: '600',
                    letterSpacing: -0.8,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {current ? displayWeight(current.pounds, units) : '—'}{' '}
                  <Text style={{ fontSize: 11, color: C.muted, letterSpacing: 0 }}>
                    {unit.toUpperCase()}
                  </Text>
                </Text>
              </Row>
              {/* Compare only records within the selected rep range; no artificial goal is supplied. */}
              <View
                style={{
                  height: 12,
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
                    height: '100%',
                    width: `${Math.min(100, ratio * 100)}%`,
                    borderRadius: 4,
                  }}
                />
              </View>
              <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 5 }}>
                <Text style={{ color: C.blue, fontSize: 10, letterSpacing: 0.7 }}>
                  {current && goal
                    ? `${Math.round(ratio * 100)}% OF GOAL`
                    : goal
                      ? 'LOG YOUR FIRST MAX'
                      : 'SET A GOAL'}
                </Text>
                <Text style={{ color: C.muted, fontSize: 10 }}>
                  {goal
                    ? `GOAL · ${displayWeight(goal, units)} ${unit.toUpperCase()}`
                    : 'TAP TO ADD GOAL'}
                </Text>
              </Row>
              <Text style={{ color: C.muted, fontSize: 11 }}>
                {rep === 'all' ? 'All reps' : `${rep} rep max`}
                {current ? ` · ${formatDate(current.date)}` : ''}
              </Text>
            </Pressable>
          );
        })}
        {!journal.exercises.length && <Body>Add an exercise to start tracking your strength.</Body>}
        <Row
          style={{
            justifyContent: 'space-between',
            borderTopWidth: 0.5,
            borderColor: C.border,
            paddingTop: 16,
          }}
        >
          <Label>REP-SPECIFIC RECORDS</Label>
          <Text style={{ color: C.muted, fontSize: 10 }}>
            {journal.exercises.length} LIFTS TRACKED
          </Text>
        </Row>
      </View>
    </Page>
  );
}
