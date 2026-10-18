import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SymbolView } from 'expo-symbols';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getDeviceId } from '@/services/deviceId';
import { useDiaryStore, type DiaryEntry } from '@/store/useDiaryStore';

const DEFAULT_CALORIE_GOAL = 2000;

export default function HomeScreen() {
  const entries = useDiaryStore((state) => state.entries);
  const goals = useDiaryStore((state) => state.goals);
  const loading = useDiaryStore((state) => state.loading);
  const error = useDiaryStore((state) => state.error);
  const loadToday = useDiaryStore((state) => state.loadToday);
  const loadGoals = useDiaryStore((state) => state.loadGoals);
  const deleteEntry = useDiaryStore((state) => state.deleteEntry);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();

  const refresh = useCallback(async () => {
    const deviceId = await getDeviceId();
    await Promise.all([loadToday(deviceId), loadGoals(deviceId)]);
  }, [loadToday, loadGoals]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const calorieGoal = goals?.calorieGoal ?? DEFAULT_CALORIE_GOAL;
  const caloriesLogged = entries.reduce((sum, entry) => sum + (entry.calories ?? 0), 0);
  const remaining = Math.max(calorieGoal - caloriesLogged, 0);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: BottomTabInset + Spacing.four }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <View style={styles.wrapper}>
            <ThemedText type="title" style={styles.title}>
              Today
            </ThemedText>

            {error ? (
              <ThemedText type="small" style={styles.errorText}>
                {error}
              </ThemedText>
            ) : null}

            <ThemedView type="backgroundElement" style={styles.summaryCard}>
              <ThemedText type="small" themeColor="textSecondary">
                Calories logged
              </ThemedText>
              <ThemedText type="title" style={styles.calorieNumber}>
                {Math.round(caloriesLogged)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {remaining > 0
                  ? `${Math.round(remaining)} kcal remaining of ${Math.round(calorieGoal)} kcal goal`
                  : `Goal of ${Math.round(calorieGoal)} kcal reached`}
              </ThemedText>
            </ThemedView>

            <ThemedText type="default" style={styles.sectionTitle}>
              Logged today
            </ThemedText>

            {!loading && entries.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
                Nothing logged yet — scan a product and tap &quot;Log to diary&quot; to see it
                here.
              </ThemedText>
            ) : (
              entries.map((entry) => (
                <DiaryEntryRow
                  key={entry.id}
                  entry={entry}
                  onDelete={() => deleteEntry(entry.id)}
                  tintColor={theme.text}
                />
              ))
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function DiaryEntryRow({
  entry,
  onDelete,
  tintColor,
}: {
  entry: DiaryEntry;
  onDelete: () => void;
  tintColor: string;
}) {
  return (
    <ThemedView type="backgroundElement" style={styles.entryRow}>
      <View style={styles.entryInfo}>
        <ThemedText type="smallBold">{entry.productName}</ThemedText>
        {entry.brand ? (
          <ThemedText type="small" themeColor="textSecondary">
            {entry.brand}
          </ThemedText>
        ) : null}
      </View>
      <ThemedText type="smallBold" style={styles.entryCalories}>
        {entry.calories != null ? `${Math.round(entry.calories)} kcal` : '—'}
      </ThemedText>
      <TouchableOpacity onPress={onDelete} hitSlop={8} style={styles.deleteButton}>
        <SymbolView name="trash" size={16} tintColor={tintColor} />
      </TouchableOpacity>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  wrapper: {
    flex: 1,
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
  },
  summaryCard: {
    borderRadius: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.one,
  },
  calorieNumber: {
    fontSize: 40,
    lineHeight: 46,
  },
  sectionTitle: {
    fontWeight: '700',
    marginTop: Spacing.two,
  },
  emptyText: {
    fontStyle: 'italic',
  },
  errorText: {
    color: '#dc2626',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  entryInfo: {
    flex: 1,
    gap: Spacing.half,
  },
  entryCalories: {
    marginRight: Spacing.one,
  },
  deleteButton: {
    padding: Spacing.one,
  },
});
