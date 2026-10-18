import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductResultCard } from '@/components/product-result-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getDeviceId } from '@/services/deviceId';
import { useScanStore } from '@/store/useScanStore';
import { useDiaryStore } from '@/store/useDiaryStore';

export default function ScannerResultScreen() {
  const result = useScanStore((state) => state.result);
  const setResult = useScanStore((state) => state.setResult);
  const logEntry = useDiaryStore((state) => state.logEntry);
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [logging, setLogging] = useState(false);
  const [logged, setLogged] = useState(false);

  useEffect(() => {
    if (!result) {
      router.replace('/scanner');
    }
  }, [result]);

  if (!result) {
    return <ThemedView style={styles.container} />;
  }

  const scanAnother = () => {
    setResult(null);
    router.replace('/scanner/camera');
  };

  const logToDiary = async () => {
    setLogging(true);
    try {
      const deviceId = await getDeviceId();
      const { product } = result;
      await logEntry(deviceId, {
        barcode: product.barcode,
        productName: product.name,
        brand: product.brand,
        calories: product.nutriments.energyKcal100g,
        protein: product.nutriments.proteins100g,
        carbs: product.nutriments.carbs100g,
        fat: product.nutriments.fat100g,
        servingGrams: 100,
        mealType: 'snack',
      });
      setLogged(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      Alert.alert('Could not log to diary', message);
    } finally {
      setLogging(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.resultContent,
          { paddingTop: insets.top + Spacing.six, paddingBottom: BottomTabInset + Spacing.four },
        ]}>
        <ProductResultCard product={result.product} analysis={result.analysis} />
        <TouchableOpacity
          style={[styles.button, logged && styles.buttonLogged]}
          disabled={logging || logged}
          onPress={logToDiary}>
          <ThemedText type="smallBold" style={styles.buttonText}>
            {logged ? 'Logged to diary' : logging ? 'Logging…' : 'Log to diary'}
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={scanAnother}>
          <ThemedText type="smallBold" style={styles.buttonText}>
            Scan another product
          </ThemedText>
        </TouchableOpacity>
      </ScrollView>

      <TouchableOpacity
        style={[styles.backButton, { top: insets.top + Spacing.two }]}
        onPress={() => router.back()}>
        <ThemedView type="backgroundElement" style={styles.backButtonInner}>
          <SymbolView name="chevron.left" size={18} weight="bold" tintColor={theme.text} />
        </ThemedView>
      </TouchableOpacity>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  resultContent: {
    padding: Spacing.four,
  },
  button: {
    backgroundColor: '#2563eb',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.two,
    alignItems: 'center',
    marginTop: Spacing.three,
  },
  secondaryButton: {
    backgroundColor: '#475569',
  },
  buttonLogged: {
    backgroundColor: '#16a34a',
  },
  buttonText: {
    color: '#ffffff',
  },
  backButton: {
    position: 'absolute',
    left: Spacing.three,
  },
  backButtonInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
