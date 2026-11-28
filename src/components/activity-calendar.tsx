import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { parseDate, today } from '@/domain/journal';
import { useColors } from '@/providers/appearance';
import { Card, Row } from './ui';
import { Pressable } from './pressable';

export const CARDIO_CARD_HEIGHT = 164;

// Sunday-first week columns, using calendar arithmetic so DST never shifts a square.
export function activityWeeks(start: string, end: string) {
  const cursor = parseDate(start);
  cursor.setDate(cursor.getDate() - cursor.getDay());
  const weeks: { date: string; inRange: boolean }[][] = [];
  while (today(cursor) <= end) {
    const week = [];
    for (let day = 0; day < 7; day++) {
      const date = today(cursor);
      week.push({ date, inRange: date >= start && date <= end });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
}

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
  const [selected, setSelected] = useState<string | null>(null);
  const end = `${start.slice(0, 4)}-12-31`;
  const weeks = activityWeeks(start, end);
  const counts = new Map<string, number>();
  dates.forEach((date) => counts.set(date, (counts.get(date) ?? 0) + 1));
  const shades = [C.elevated, `${C.blue}45`, `${C.blue}80`, `${C.blue}bb`, C.blue];
  const [width, setWidth] = useState(280);
  const size = Math.max(8, Math.min(8, (width - 27) / weeks.length - 3));
  const pitch = size + 3;
  const selectedCount = selected ? (counts.get(selected) ?? 0) : 0;
  return (
    <Card style={{ height: CARDIO_CARD_HEIGHT, padding: 14, gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ color: C.text, fontSize: 13, fontWeight: '500' }}>
          Activity · {start.slice(0, 4)}
        </Text>
        <Text numberOfLines={1} style={{ color: C.muted, fontSize: 10, flexShrink: 1 }}>
          {loading
            ? 'Loading…'
            : selected
              ? `${selected} · ${selectedCount} ${selectedCount === 1 ? 'activity' : 'activities'}`
              : `${counts.size} active days`}
        </Text>
      </Row>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ flex: 1, flexDirection: 'row', gap: 6 }}
      >
        <View style={{ width: 21, paddingTop: 14, gap: 0 }}>
          {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((day, index) => (
            <Text
              key={index}
              style={{ height: pitch, color: C.muted, fontSize: 8, lineHeight: pitch }}
            >
              {day}
            </Text>
          ))}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 2 }}
        >
          {weeks.map((week, index) => {
            const date = parseDate(
              week.find((day) => day.inRange && day.date.endsWith('-01'))?.date ?? week[0].date,
            );
            const monthLabel = index === 0 || week.some((d) => d.inRange && d.date.endsWith('-01'));
            return (
              <View key={week[0].date} style={{ width: pitch }}>
                <Text style={{ height: 14, width: 36, color: C.muted, fontSize: 8 }}>
                  {monthLabel ? date.toLocaleDateString(undefined, { month: 'short' }) : ''}
                </Text>
                {week.map((day) => {
                  const count = counts.get(day.date) ?? 0;
                  return (
                    <Pressable
                      key={day.date}
                      disabled={!day.inRange || day.date > today() || loading}
                      accessibilityRole="button"
                      accessibilityLabel={`${day.date}: ${count} activities`}
                      onPress={() => setSelected(day.date)}
                      style={{
                        width: size,
                        height: size,
                        marginBottom: 3,
                        borderRadius: 2,
                        backgroundColor: day.inRange ? shades[Math.min(4, count)] : 'transparent',
                        opacity: day.date > today() ? 0.35 : 1,
                        borderWidth: selected === day.date ? 1 : 0,
                        borderColor: C.text,
                      }}
                    />
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ color: C.muted, fontSize: 9 }}>Activities per day</Text>
        <Row style={{ gap: 4 }}>
          <Text style={{ color: C.muted, fontSize: 9 }}>Less</Text>
          {shades.map((color) => (
            <View
              key={color}
              style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: color }}
            />
          ))}
          <Text style={{ color: C.muted, fontSize: 9 }}>More</Text>
        </Row>
      </Row>
    </Card>
  );
}
