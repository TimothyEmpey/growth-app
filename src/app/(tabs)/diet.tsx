import { useColors } from '@/providers/appearance';
import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { Pressable } from '@/components/pressable';
import Svg, { Circle } from 'react-native-svg';
import { router } from 'expo-router';
import { useJournal, updateJournal } from '@/data/journal-store';
import {
  formatDate,
  formatFoodLabel,
  formatServingAmount,
  newId,
  shiftDay,
  sumNutrition,
  today,
} from '@/domain/journal';
import { MEALS } from '@/domain/types';
import {
  Body,
  Button,
  Card,
  FatSecretAttribution,
  Icon,
  Label,
  Page,
  Row,
  Title,
} from '@/components/ui';
import { DateField } from '@/components/date-field';
import { SwipeToDelete } from '@/components/gestures';

export default function DietPage() {
  const C = useColors();
  const compact = useWindowDimensions().width < 600;
  const { journal } = useJournal();
  const [date, setDate] = useState(today());
  const [showCalendar, setShowCalendar] = useState(false);
  // Both daily and meal totals use saved nutrition snapshots for this calendar date.
  const entries = journal.meals.filter((e) => e.date === date);
  const totals = sumNutrition(entries.map((e) => e.nutrition));
  const goal = journal.goals.calories;
  const ratio = goal ? Math.min(1, (totals.calories ?? 0) / goal) : 0;
  return (
    <Page
      title="Diet"
      eyebrow="Fuel your everyday"
      action={
        <Button quiet icon="settings" onPress={() => router.push('/goals')}>
          Daily goals
        </Button>
      }
    >
      <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Row>
          <Button
            quiet
            icon="left"
            label="Previous day"
            onPress={() => setDate(shiftDay(date, -1))}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Select journal date"
            onPress={() => setShowCalendar(!showCalendar)}
          >
            <Row>
              <Icon name="calendar" size={19} />
              <Title size={18}>
                {date === today() ? 'Today' : formatDate(date, { month: 'short', day: 'numeric' })}
              </Title>
              <Body>
                {date === today()
                  ? formatDate(date, { weekday: 'long', month: 'short', day: 'numeric' })
                  : formatDate(date, { weekday: 'long' })}
              </Body>
            </Row>
          </Pressable>
          <Button
            quiet
            icon="right"
            label="Next day"
            disabled={date >= today()}
            onPress={() => setDate(shiftDay(date, 1))}
          />
        </Row>
        {date !== today() && (
          <Button quiet onPress={() => setDate(today())}>
            Today
          </Button>
        )}
      </Row>
      {showCalendar && (
        <DateField
          label="Journal date"
          value={date}
          onChange={(value) => {
            setDate(value);
            setShowCalendar(false);
          }}
        />
      )}
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Title size={18}>Daily nutrition</Title>
          <Label>
            {entries.length} {entries.length === 1 ? 'item' : 'items'} logged
          </Label>
        </Row>
        <Row style={{ flexWrap: 'wrap', gap: compact ? 18 : 28, alignItems: 'center' }}>
          <View
            style={{
              width: compact ? 120 : 172,
              height: compact ? 120 : 172,
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'center',
            }}
          >
            <Svg
              width={compact ? 120 : 172}
              height={compact ? 120 : 172}
              viewBox="0 0 172 172"
              style={{ position: 'absolute' }}
            >
              <Circle cx={86} cy={86} r={77} stroke={C.border} strokeWidth={7} fill="none" />
              <Circle
                cx={86}
                cy={86}
                r={77}
                stroke={C.blue}
                strokeWidth={7}
                fill="none"
                strokeDasharray={`${ratio * 484} 484`}
                strokeLinecap="round"
                transform="rotate(-90 86 86)"
              />
            </Svg>
            <Text
              style={{
                color: C.text,
                fontSize: compact ? 28 : 36,
                fontWeight: '400',
                fontVariant: ['tabular-nums'],
                letterSpacing: -1,
              }}
            >
              {Math.round(totals.calories ?? 0)}
            </Text>
            <Text style={{ color: C.muted, fontSize: 13, marginTop: 5 }}>
              {goal ? `${goal.toLocaleString()} cal` : 'No goal'}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: compact ? 115 : 210, gap: compact ? 18 : 25 }}>
            {(['protein', 'carbs', 'fat'] as const).map((key) => {
              const value = totals[key] ?? 0,
                target = journal.goals[key],
                color = key === 'protein' ? C.blue : key === 'carbs' ? C.gold : C.purple;
              return (
                <View key={key} style={{ gap: 10 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text style={{ color: C.text, fontSize: 15, textTransform: 'capitalize' }}>
                      {key}
                    </Text>
                    <Text
                      style={{
                        fontSize: 15,
                        color,
                        fontVariant: ['tabular-nums'],
                        fontWeight: '500',
                      }}
                    >
                      {Number(value.toFixed(1))}
                      <Text style={{ fontWeight: '400', color: C.muted }}>
                        {' '}
                        {target ? `/ ${target} g` : 'g'}
                      </Text>
                    </Text>
                  </Row>
                  <View style={{ height: 5, backgroundColor: C.border, borderRadius: 3 }}>
                    <View
                      style={{
                        height: 5,
                        borderRadius: 3,
                        backgroundColor: color,
                        width: `${target ? Math.min(100, (value / target) * 100) : 0}%`,
                      }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </Row>
        {!goal && <Body>Set your own daily goals whenever you’re ready.</Body>}
      </Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ gap: 5, flex: 1 }}>
          <Title size={20}>Recipes</Title>
          <Body>Save combinations you make often.</Body>
        </View>
        <Button
          quiet
          icon="plus"
          onPress={() => {
            const id = newId();
            void updateJournal((next) => {
              next.recipes.push({ id, name: '', servings: 1, ingredients: [], saved: false });
            }).then(() => router.push({ pathname: '/recipe', params: { id } }));
          }}
        >
          Create recipe
        </Button>
      </Row>
      <View style={{ gap: 14 }}>
        {MEALS.map((meal, index) => {
          const foods = entries.filter((e) => e.meal === meal);
          const nutrition = sumNutrition(foods.map((e) => e.nutrition));
          return (
            <Card key={meal} style={{ padding: 20, gap: 16 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row>
                  <View
                    style={{
                      width: 37,
                      height: 37,
                      borderRadius: 11,
                      backgroundColor: C.elevated,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Icon
                      name="food"
                      size={18}
                      color={[C.gold, C.green, C.blue, C.purple][index]}
                    />
                  </View>
                  <View style={{ gap: 4 }}>
                    <Text
                      style={{
                        color: C.text,
                        fontSize: 17,
                        fontWeight: '500',
                        textTransform: 'capitalize',
                      }}
                    >
                      {meal}
                    </Text>
                    <Text style={{ color: C.muted, fontSize: 12 }}>
                      {`${Math.round(nutrition.calories ?? 0)} cal`}
                    </Text>
                  </View>
                </Row>
                <Button
                  quiet
                  icon="plus"
                  label={`Log ${meal}`}
                  onPress={() => router.push({ pathname: '/food', params: { meal, date } })}
                >
                  Log
                </Button>
              </Row>
              {foods.length ? (
                foods.map((entry) => (
                  <SwipeToDelete
                    key={entry.id}
                    accessibilityLabel={`Swipe left to delete ${formatFoodLabel(entry.food.name)}`}
                    onDelete={() => {
                      void updateJournal((journal) => {
                        journal.meals = journal.meals.filter(
                          (mealEntry) => mealEntry.id !== entry.id,
                        );
                      });
                    }}
                  >
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: '/food', params: { id: entry.id } })}
                      style={{ paddingTop: 14, borderTopWidth: 1, borderColor: C.border }}
                    >
                      <Row>
                        <View style={{ flex: 1, gap: 5 }}>
                          <Text style={{ color: C.muted, fontSize: 14 }}>
                            {formatFoodLabel(entry.food.name)}
                          </Text>
                          <Text style={{ color: C.muted, fontSize: 12 }}>
                            {formatServingAmount(
                              entry.quantity,
                              entry.food.portions.find((p) => p.id === entry.portionId)?.label ??
                                'serving',
                            )}
                          </Text>
                        </View>
                        <Text style={{ color: C.muted, fontSize: 14 }}>
                          {Math.round(entry.nutrition.calories ?? 0)}{' '}
                          <Text style={{ fontSize: 11, color: C.muted }}>cal</Text>
                        </Text>
                        <Icon name="right" size={16} />
                      </Row>
                    </Pressable>
                  </SwipeToDelete>
                ))
              ) : (
                <Text style={{ color: '#737e8d', fontSize: 14, paddingVertical: 3 }}>
                  Nothing logged yet
                </Text>
              )}
            </Card>
          );
        })}
      </View>
      <FatSecretAttribution />
    </Page>
  );
}
