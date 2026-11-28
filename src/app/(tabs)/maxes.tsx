import { useColors } from '@/providers/appearance';
import { usePreferences } from '@/hooks/use-preferences';
import { displayWeight } from '@/domain/account';
import { useJournal } from '@/data/journal-store';
import { exerciseRepFilter, liftsForRep, formatDate } from '@/domain/journal';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/pressable';
import { Body, Button, Icon, Label, Page, Row, SurfaceFade, Title } from '@/components/ui';
export default function MaxesPage() {
  const C = useColors();
  const { journal } = useJournal();
  const { units } = usePreferences();
  const weightUnit = units === 'metric' ? 'kg' : 'lb';
  return (
    <Page title="Lifting" eyebrow="Strength & performance">
      <View style={{ gap: 18 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ gap: 7 }}>
            <Title>Current maxes</Title>
            <Body>A record of how far you’ve come.</Body>
          </View>
          <Button quiet icon="plus" label="Add exercise" onPress={() => router.push('/lift')} />
        </Row>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          {journal.exercises.map((exercise, index) => {
            const repFilter = exerciseRepFilter(exercise);
            const records = liftsForRep(
              journal.lifts.filter((r) => r.exerciseId === exercise.id),
              repFilter,
            );
            const current = records[0];
            return (
              <Pressable
                key={exercise.id}
                accessibilityRole="button"
                accessibilityLabel={`${exercise.name}, ${current ? displayWeight(current.pounds, units) + ' ' + weightUnit : 'no max recorded'}`}
                onPress={() => router.push({ pathname: '/lift', params: { id: exercise.id } })}
                style={({ pressed }) => ({
                  minWidth: 245,
                  flexBasis: '47%',
                  flexGrow: 1,
                  backgroundColor: pressed ? C.elevated : C.surface,
                  borderWidth: 0.5,
                  borderColor: C.border,
                  borderRadius: 24,
                  overflow: 'hidden',
                  padding: 22,
                  gap: 22,
                })}
              >
                <SurfaceFade />
                <Row>
                  <View
                    style={{
                      height: 36,
                      width: 36,
                      borderRadius: 10,
                      backgroundColor: C.elevated,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name="lift" color={index % 2 ? C.purple : C.blue} size={20} />
                  </View>
                  <Text style={{ color: C.text, fontSize: 16, fontWeight: '500', flex: 1 }}>
                    {exercise.name}
                  </Text>
                  <Icon name="right" size={17} />
                </Row>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <Text
                    style={{
                      color: C.text,
                      fontSize: 32,
                      fontWeight: '400',
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {current ? displayWeight(current.pounds, units) : '—'}
                    <Text style={{ fontSize: 14, color: C.muted }}> {weightUnit}</Text>
                  </Text>
                  <Label>
                    {records.length
                      ? `${repFilter === 'all' ? 'All reps' : `${repFilter}RM`} · ${records.length} ${records.length === 1 ? 'entry' : 'entries'}`
                      : 'Add a max'}
                  </Label>
                </Row>
                <Body>{current ? formatDate(current.date) : 'Ready for your first record'}</Body>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Page>
  );
}
