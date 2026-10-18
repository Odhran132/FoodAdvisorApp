import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useScanStore } from '@/store/useScanStore';
import { fetchProductByBarcode } from '@/services/openFoodFacts';
import { analyzeIngredients } from '@/services/ingredientWatchdog';

export default function ScannerCameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const setResult = useScanStore((state) => state.setResult);
  const lockRef = useRef(false); // prevents double-fires from rapid frames

  const resetScanner = useCallback(() => {
    lockRef.current = false;
    setScanned(false);
  }, []);

  const handleBarcodeScanned = useCallback(async ({ data }: BarcodeScanningResult) => {
    if (lockRef.current) return;
    lockRef.current = true;
    setScanned(true);
    setLoading(true);

    try {
      const product = await fetchProductByBarcode(data);

      if (!product) {
        Alert.alert('Product not found', `No entry for barcode ${data} in Open Food Facts.`, [
          { text: 'Scan again', onPress: resetScanner },
        ]);
        return;
      }

      const analysis = analyzeIngredients(product.ingredientsText, product.additivesTags);
      setResult({ product, analysis });
      router.replace('/scanner/result');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      Alert.alert('Error looking up product', message, [
        { text: 'Try again', onPress: resetScanner },
      ]);
    } finally {
      setLoading(false);
    }
  }, [resetScanner, setResult]);

  if (!permission) {
    return <ThemedView style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.permissionContainer}>
          <ThemedText type="default" style={styles.permissionMessage}>
            FoodAdvisor needs camera access to scan barcodes.
          </ThemedText>
          <TouchableOpacity style={styles.button} onPress={requestPermission}>
            <ThemedText type="smallBold" style={styles.buttonText}>
              Grant permission
            </ThemedText>
          </TouchableOpacity>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
        }}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
      />

      <View style={styles.overlay}>
        <View style={styles.scanBox} />
        <Text style={[styles.hint, styles.overlayText]}>Point the camera at a barcode</Text>
      </View>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={[styles.loadingText, styles.overlayText]}>Looking up product…</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  permissionMessage: {
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#2563eb',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.two,
    alignItems: 'center',
    marginTop: Spacing.three,
  },
  buttonText: {
    color: '#ffffff',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBox: {
    width: 260,
    height: 160,
    borderWidth: 2,
    borderColor: '#22c55e',
    borderRadius: Spacing.three,
    backgroundColor: 'transparent',
  },
  hint: {
    marginTop: Spacing.three,
  },
  overlayText: {
    color: '#ffffff',
    fontSize: 14,
  },
  loadingOverlay: {
    position: 'absolute',
    bottom: 80,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: Spacing.two,
  },
});
