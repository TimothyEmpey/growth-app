import { useState } from 'react';
import { Text, View } from 'react-native';
import { parseDate, today } from '@/domain/journal';
import { useColors } from '@/providers/appearance';
import { Body, Button, Card, Row, Title } from './ui';

export function ActivityCalendar({
  dates,
  start,
  loading,
}: {
  dates: string[];
  start: string;
  loading: boolean;
}) {
  const C = useColors();
  const [month, setMonth] = useState(today().slice(0, 7));
  const first = parseDate(`${month}-01`);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const active = new Set(dates);
  const move = (offset: number) =>
    setMonth(today(new Date(first.getFullYear(), first.getMonth() + offset, 1)).slice(0, 7));
  const markedDays = [...active].filter((date) => date.startsWith(month)).length;
  return (
    <Card style={{ gap: 20 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 5 }}>
          <Title size={20}>Activity calendar</Title>
          <Body>
            {loading
              ? 'Loading activities…'
              : `${markedDays} active ${markedDays === 1 ? 'day' : 'days'} this month`}
          </Body>
        </View>
        <Button
          quiet
          icon="left"
          label="Previous month"
          disabled={month <= start.slice(0, 7)}
          onPress={() => move(-1)}
        />
        <Button
          quiet
          icon="right"
          label="Next month"
          disabled={month >= today().slice(0, 7)}
          onPress={() => move(1)}
        />
      </Row>
      <Text style={{ color: C.text, fontSize: 16, fontWeight: '500' }}>
        {first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
          <View
            key={`heading-${index}`}
            style={{ width: '14.285714%', alignItems: 'center', paddingBottom: 8 }}
          >
            <Text style={{ color: C.muted, fontSize: 12 }}>{day}</Text>
          </View>
        ))}
        {Array.from({ length: first.getDay() + count }, (_, index) => {
          const day = index - first.getDay() + 1;
          const date = `${month}-${String(day).padStart(2, '0')}`;
          const inRange = day > 0 && date >= start && date <= today();
          const marked = inRange && active.has(date);
          return (
            <View
              key={index}
              style={{ width: '14.285714%', alignItems: 'center', paddingVertical: 3 }}
            >
              {day > 0 && (
                <View
                  accessible
                  accessibilityLabel={`${date}${!inRange ? ', outside selected period' : marked ? ', activity recorded' : ', no recorded activity'}`}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: marked ? C.blue : 'transparent',
                    borderWidth: date === today() ? 0.5 : 0,
                    borderColor: C.muted,
                    opacity: inRange ? 1 : 0.25,
                  }}
                >
                  <Text
                    style={{
                      color: marked ? C.bg : C.text,
                      fontSize: 14,
                      fontWeight: marked ? '600' : '400',
                    }}
                  >
                    {day}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
      <Row style={{ gap: 8 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.blue }} />
        <Text style={{ color: C.muted, fontSize: 12 }}>
          Recorded activity · selected type and period
        </Text>
      </Row>
    </Card>
  );
}
