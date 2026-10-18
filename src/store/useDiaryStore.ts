import { create } from 'zustand';

import { requireSupabase } from '@/services/supabase';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type DiaryEntry = {
  id: string;
  barcode: string | null;
  productName: string;
  brand: string | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  servingGrams: number;
  mealType: MealType;
  loggedAt: string;
};

export type NewDiaryEntry = Omit<DiaryEntry, 'id' | 'loggedAt'>;

export type DailyGoals = {
  calorieGoal: number;
  proteinGoal: number | null;
  carbsGoal: number | null;
  fatGoal: number | null;
};

type DiaryRow = {
  id: string;
  barcode: string | null;
  product_name: string;
  brand: string | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  serving_grams: number;
  meal_type: MealType;
  logged_at: string;
};

type GoalsRow = {
  calorie_goal: number;
  protein_goal: number | null;
  carbs_goal: number | null;
  fat_goal: number | null;
};

function rowToEntry(row: DiaryRow): DiaryEntry {
  return {
    id: row.id,
    barcode: row.barcode,
    productName: row.product_name,
    brand: row.brand,
    calories: row.calories,
    protein: row.protein,
    carbs: row.carbs,
    fat: row.fat,
    servingGrams: row.serving_grams,
    mealType: row.meal_type,
    loggedAt: row.logged_at,
  };
}

function rowToGoals(row: GoalsRow): DailyGoals {
  return {
    calorieGoal: row.calorie_goal,
    proteinGoal: row.protein_goal,
    carbsGoal: row.carbs_goal,
    fatGoal: row.fat_goal,
  };
}

function startOfTodayIso(): string {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now.toISOString();
}

type DiaryState = {
  entries: DiaryEntry[];
  goals: DailyGoals | null;
  loading: boolean;
  error: string | null;
  loadToday: (deviceId: string) => Promise<void>;
  logEntry: (deviceId: string, entry: NewDiaryEntry) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  loadGoals: (deviceId: string) => Promise<void>;
  saveGoals: (deviceId: string, goals: DailyGoals) => Promise<void>;
};

export const useDiaryStore = create<DiaryState>((set) => ({
  entries: [],
  goals: null,
  loading: false,
  error: null,

  loadToday: async (deviceId) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await requireSupabase()
        .from('diary_entries')
        .select('id, barcode, product_name, brand, calories, protein, carbs, fat, serving_grams, meal_type, logged_at')
        .eq('device_id', deviceId)
        .gte('logged_at', startOfTodayIso())
        .order('logged_at', { ascending: false });

      if (error) throw error;
      set({ entries: (data as DiaryRow[]).map(rowToEntry), loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      set({ loading: false, error: message });
    }
  },

  logEntry: async (deviceId, entry) => {
    set({ error: null });
    try {
      const { data, error } = await requireSupabase()
        .from('diary_entries')
        .insert({
          device_id: deviceId,
          barcode: entry.barcode,
          product_name: entry.productName,
          brand: entry.brand,
          calories: entry.calories,
          protein: entry.protein,
          carbs: entry.carbs,
          fat: entry.fat,
          serving_grams: entry.servingGrams,
          meal_type: entry.mealType,
        })
        .select('id, barcode, product_name, brand, calories, protein, carbs, fat, serving_grams, meal_type, logged_at')
        .single();

      if (error) throw error;
      set((state) => ({ entries: [rowToEntry(data as DiaryRow), ...state.entries] }));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      set({ error: message });
      throw err;
    }
  },

  deleteEntry: async (id) => {
    set({ error: null });
    try {
      const { error } = await requireSupabase().from('diary_entries').delete().eq('id', id);
      if (error) throw error;
      set((state) => ({ entries: state.entries.filter((entry) => entry.id !== id) }));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      set({ error: message });
      throw err;
    }
  },

  loadGoals: async (deviceId) => {
    try {
      const { data, error } = await requireSupabase()
        .from('daily_goals')
        .select('calorie_goal, protein_goal, carbs_goal, fat_goal')
        .eq('device_id', deviceId)
        .maybeSingle();

      if (error) throw error;
      set({ goals: data ? rowToGoals(data as GoalsRow) : null });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      set({ error: message });
    }
  },

  saveGoals: async (deviceId, goals) => {
    set({ error: null });
    try {
      const { error } = await requireSupabase()
        .from('daily_goals')
        .upsert({
          device_id: deviceId,
          calorie_goal: goals.calorieGoal,
          protein_goal: goals.proteinGoal,
          carbs_goal: goals.carbsGoal,
          fat_goal: goals.fatGoal,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;
      set({ goals });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      set({ error: message });
      throw err;
    }
  },
}));
