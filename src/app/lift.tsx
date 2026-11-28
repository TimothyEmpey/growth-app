import { usePreferences } from '@/hooks/use-preferences';
import { displayWeight, weightToPounds } from '@/domain/account';
import { useColors } from '@/providers/appearance';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Pressable } from '@/components/pressable';
import { useLocalSearchParams } from 'expo-router';
import { useJournal, updateJournal } from '@/data/journal-store';
import {
  exerciseRepFilter,
  formatDate,
  liftReps,
  liftsForRep,
  newId,
  positiveAtMost,
  REP_COUNTS,
  sortLifts,
  today,
  validDate,
} from '@/domain/journal';
import { INPUT_LIMITS } from '@/domain/input';
import {
  dismissSheet,
  Body,
  Button,
  Card,
  Field,
  Icon,
  JournalReady,
  Label,
  Notice,
  NumericField,
  Row,
  Sheet,
  Title,
  useAction,
} from '@/components/ui';
import { DateField } from '@/components/date-field';
import { SwipeToDelete } from '@/components/gestures';
import { Dropdown } from '@/components/dropdown';
import type { RepCount, RepFilter } from '@/domain/types';

const repFilterOptions: { value: RepFilter; label: string }[] = [
  ...REP_COUNTS.map((reps) => ({ value: reps, label: `${reps} rep max` })),
  { value: 'all', label: 'All rep maxes' },
];
const repOptions = REP_COUNTS.map((reps) => ({ value: reps, label: `${reps} reps` }));

export default function LiftSheet() {
  return (
    <JournalReady>
      <LiftForm />
    </JournalReady>
  );
}
function LiftForm() {
  const { units } = usePreferences();
  const unit = units === 'metric' ? 'kg' : 'lb';
  const C = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { journal } = useJournal();
  const exercise = journal.exercises.find((e) => e.id === id);
  const allRecords = sortLifts(journal.lifts.filter((r) => r.exerciseId === id));
  const persistedRepFilter = exerciseRepFilter(exercise);
  const [repFilter, setRepFilter] = useState<RepFilter>(persistedRepFilter);
  const records = liftsForRep(allRecords, repFilter);
  const [name, setName] = useState(exercise?.name ?? '');
  const [renaming, setRenaming] = useState(!id);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(today());
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState<RepCount>(repFilter === 'all' ? 1 : repFilter);
  const [target, setTarget] = useState('');
  const [editingTarget, setEditingTarget] = useState(false);
  const action = useAction();
  const deleteExercise = () =>
    void action.run(async () => {
      await updateJournal((j) => {
        j.exercises = j.exercises.filter((item) => item.id !== id);
        j.lifts = j.lifts.filter((record) => record.exerciseId !== id);
      });
      dismissSheet('/maxes');
    });
  const confirmExerciseDeletion = () => {
    const message = 'This removes the exercise and all of its saved max history.';
    if (process.env.EXPO_OS === 'web') {
      if (globalThis.confirm(`${message}\n\nDelete ${exercise?.name ?? 'exercise'}?`))
        deleteExercise();
      return;
    }
    Alert.alert(`Delete ${exercise?.name ?? 'exercise'}?`, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete exercise', style: 'destructive', onPress: deleteExercise },
    ]);
  };
  return (
    <Sheet
      title={exercise?.name ?? 'Add an exercise'}
      subtitle={
        exercise
          ? 'Your latest max and every milestone before it.'
          : 'Choose a lift you want to track.'
      }
    >
      {renaming ? (
        <View style={{ gap: 16 }}>
          <Field
            label="Exercise name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Incline bench press"
            autoFocus
            maxLength={80}
          />
          <Button
            loading={action.busy}
            onPress={() =>
              void action.run(async () => {
                if (!name.trim()) throw new Error('Enter an exercise name.');
                await updateJournal((j) => {
                  if (
                    j.exercises.some(
                      (e) => e.id !== id && e.name.toLowerCase() === name.trim().toLowerCase(),
                    )
                  )
                    throw new Error('You already track an exercise with this name.');
                  if (id)
                    j.exercises = j.exercises.map((e) =>
                      e.id === id ? { ...e, name: name.trim() } : e,
                    );
                  else j.exercises.push({ id: newId(), name: name.trim(), repFilter: 1 });
                });
                if (id) setRenaming(false);
                else dismissSheet('/maxes');
              })
            }
          >
            {id ? 'Save name' : 'Add exercise'}
          </Button>
        </View>
      ) : (
        <>
          <Card style={{ backgroundColor: C.bg }}>
            <Row
              style={{
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
              }}
            >
              <Label>Current max</Label>
              <Dropdown
                label="Rep range"
                value={repFilter}
                options={repFilterOptions}
                onChange={(next) => {
                  setRepFilter(next);
                  if (next !== 'all') setReps(next);
                  void updateJournal((j) => {
                    j.exercises = j.exercises.map((item) =>
                      item.id === id ? { ...item, repFilter: next } : item,
                    );
                  });
                }}
              />
            </Row>
            <Text style={{ color: C.text, fontSize: 44, fontWeight: '500' }}>
              {records[0] ? displayWeight(records[0].pounds, units) : '—'}
              <Text style={{ color: C.muted, fontSize: 18 }}> {unit}</Text>
            </Text>
            <Body>{records[0] ? formatDate(records[0].date) : 'No max logged yet'}</Body>
            <Row>
              <Button
                icon="plus"
                onPress={() => {
                  setAdding(true);
                  setEditing(null);
                  setDate(today());
                  setWeight('');
                  setReps(repFilter === 'all' ? 1 : repFilter);
                }}
              >
                Add max
              </Button>
              <Button quiet onPress={() => setRenaming(true)}>
                Rename
              </Button>
            </Row>
            <Button
              quiet
              onPress={() => {
                setTarget(
                  exercise?.targets?.[repFilter]
                    ? String(displayWeight(exercise.targets[repFilter]!, units))
                    : '',
                );
                setEditingTarget(!editingTarget);
              }}
            >
              {exercise?.targets?.[repFilter] ? 'Edit max goal' : 'Set max goal'}
            </Button>
            {editingTarget && (
              <View style={{ gap: 12 }}>
                <NumericField
                  label={`Goal for ${repFilter === 'all' ? 'all reps' : `${repFilter} rep max`} (${unit})`}
                  value={target}
                  onChangeText={setTarget}
                  max={units === 'metric' ? INPUT_LIMITS.liftKg : INPUT_LIMITS.liftLb}
                />
                <Row>
                  <Button
                    loading={action.busy}
                    onPress={() =>
                      void action.run(async () => {
                        const pounds = weightToPounds(Number(target), units);
                        if (!positiveAtMost(pounds, INPUT_LIMITS.liftLb))
                          throw new Error('Enter a valid goal weight.');
                        await updateJournal((j) => {
                          const item = j.exercises.find((e) => e.id === id);
                          if (item) item.targets = { ...item.targets, [repFilter]: pounds };
                        });
                        setEditingTarget(false);
                      })
                    }
                  >
                    Save goal
                  </Button>
                  <Button
                    quiet
                    onPress={() =>
                      void action.run(async () => {
                        await updateJournal((j) => {
                          const item = j.exercises.find((e) => e.id === id);
                          if (item?.targets) delete item.targets[repFilter];
                        });
                        setEditingTarget(false);
                      })
                    }
                  >
                    Remove goal
                  </Button>
                </Row>
              </View>
            )}
            <Button
              quiet
              danger
              icon="trash"
              loading={action.busy}
              onPress={confirmExerciseDeletion}
            >
              Delete exercise
            </Button>
          </Card>
          {adding && (
            <View style={{ gap: 16 }}>
              <Title size={18}>{editing ? 'Edit record' : 'New max'}</Title>
              <NumericField
                label={`Weight (${unit})`}
                value={weight}
                onChangeText={setWeight}
                max={units === 'metric' ? INPUT_LIMITS.liftKg : INPUT_LIMITS.liftLb}
                placeholder="0"
              />
              <View style={{ gap: 7 }}>
                <Label>Rep count</Label>
                <Dropdown label="Rep count" value={reps} options={repOptions} onChange={setReps} />
              </View>
              <DateField value={date} onChange={setDate} />
              <Button
                loading={action.busy}
                onPress={() =>
                  void action.run(async () => {
                    const source = records.find((record) => record.id === editing);
                    const pounds =
                      source && weight === String(displayWeight(source.pounds, units))
                        ? source.pounds
                        : weightToPounds(
                            positiveAtMost(
                              weight,
                              units === 'metric' ? INPUT_LIMITS.liftKg : INPUT_LIMITS.liftLb,
                              'weight',
                            ),
                            units,
                          );
                    if (!validDate(date)) throw new Error('Choose a valid date, today or earlier.');
                    await updateJournal((j) => {
                      if (!j.exercises.some((e) => e.id === id))
                        throw new Error('Exercise not found.');
                      const old = j.lifts.find((r) => r.id === editing);
                      j.lifts = j.lifts.filter((r) => r.id !== editing);
                      j.lifts.push({
                        id: editing ?? newId(),
                        exerciseId: id!,
                        pounds,
                        date,
                        createdAt: old?.createdAt ?? Date.now(),
                        reps,
                      });
                    });
                    setAdding(false);
                  })
                }
              >
                Save record
              </Button>
              {editing && (
                <Button
                  quiet
                  danger
                  icon="trash"
                  loading={action.busy}
                  onPress={() =>
                    void action.run(async () => {
                      await updateJournal((j) => {
                        j.lifts = j.lifts.filter((r) => r.id !== editing);
                      });
                      setAdding(false);
                    })
                  }
                >
                  Delete record
                </Button>
              )}
            </View>
          )}
          <View style={{ gap: 14 }}>
            <Title size={18}>History</Title>
            {records.length === 0 ? (
              <Body>
                {repFilter === 'all'
                  ? 'Your lifting milestones will appear here.'
                  : `Your ${repFilter} rep max history will appear here.`}
              </Body>
            ) : (
              records.map((record, index) => (
                <SwipeToDelete
                  key={record.id}
                  accessibilityLabel={`Swipe left to delete ${displayWeight(record.pounds, units)} ${unit}`}
                  onDelete={() => {
                    void updateJournal((journal) => {
                      journal.lifts = journal.lifts.filter((entry) => entry.id !== record.id);
                    });
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${displayWeight(record.pounds, units)} ${unit} on ${record.date}`}
                    onPress={() => {
                      setEditing(record.id);
                      setAdding(true);
                      setWeight(String(displayWeight(record.pounds, units)));
                      setDate(record.date);
                      setReps(liftReps(record));
                    }}
                    style={{ paddingVertical: 16, borderBottomWidth: 0.5, borderColor: C.border }}
                  >
                    <Row>
                      <View style={{ flex: 1, gap: 6 }}>
                        <Text style={{ color: C.text, fontSize: 18, fontWeight: '500' }}>
                          {displayWeight(record.pounds, units)} {unit}{' '}
                          <Text style={{ fontSize: 12, color: C.blue }}>
                            {index === 0 ? 'CURRENT' : ''}
                          </Text>
                        </Text>
                        <Body>
                          {liftReps(record)} {liftReps(record) === 1 ? 'rep' : 'reps'} ·{' '}
                          {formatDate(record.date)}
                        </Body>
                      </View>
                      <Icon name="right" size={18} />
                    </Row>
                  </Pressable>
                </SwipeToDelete>
              ))
            )}
          </View>
        </>
      )}
      {action.error && <Notice message={action.error} />}
    </Sheet>
  );
}
