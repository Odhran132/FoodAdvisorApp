import { create } from 'zustand';

import type { Product } from '@/services/openFoodFacts';
import type { WatchdogResult } from '@/services/ingredientWatchdog';

export type ScanResult = { product: Product; analysis: WatchdogResult };

type ScanStore = {
  result: ScanResult | null;
  setResult: (result: ScanResult | null) => void;
};

export const useScanStore = create<ScanStore>((set) => ({
  result: null,
  setResult: (result) => set({ result }),
}));
