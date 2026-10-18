import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { requireSupabase } from '@/services/supabase';
import type { Product } from '@/services/openFoodFacts';
import type { Flag, Severity, WatchdogResult } from '@/services/ingredientWatchdog';

const SEVERITY_COLORS: Record<Severity, string> = {
  high: '#dc2626',
  medium: '#f59e0b',
  low: '#65a30d',
};

const SCORE_INFO = {
  clean: { label: 'Looks clean', color: '#16a34a' },
  caution: { label: 'Some concerns', color: '#f59e0b' },
  concern: { label: 'Significant concerns', color: '#dc2626' },
} as const;

type Props = {
  product: Product;
  analysis: WatchdogResult;
};

export function ProductResultCard({ product, analysis }: Props) {
  const scoreInfo = SCORE_INFO[analysis.score];

  return (
    <View>
      {product.imageUrl && (
        <Image source={{ uri: product.imageUrl }} style={styles.image} />
      )}

      <ThemedText type="subtitle">{product.name}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.brand}>
        {product.brand}
      </ThemedText>

      <View style={[styles.scoreBadge, { backgroundColor: scoreInfo.color }]}>
        <ThemedText type="smallBold" style={styles.scoreText}>
          {scoreInfo.label}
        </ThemedText>
      </View>

      <Section title="Nutrition (per 100g)">
        <NutrientRow label="Energy" value={product.nutriments.energyKcal100g} unit="kcal" />
        <NutrientRow label="Protein" value={product.nutriments.proteins100g} unit="g" />
        <NutrientRow label="Carbs" value={product.nutriments.carbs100g} unit="g" />
        <NutrientRow label="Sugars" value={product.nutriments.sugars100g} unit="g" />
        <NutrientRow label="Fat" value={product.nutriments.fat100g} unit="g" />
        <NutrientRow label="Saturated fat" value={product.nutriments.saturatedFat100g} unit="g" />
        <NutrientRow label="Fiber" value={product.nutriments.fiber100g} unit="g" />
        <NutrientRow label="Salt" value={product.nutriments.salt100g} unit="g" />
      </Section>

      <Section title="Ingredient Watchdog">
        {analysis.flags.length === 0 ? (
          <ThemedText type="small" style={{ color: '#16a34a', fontStyle: 'italic' }}>
            No flagged additives detected in this product's ingredient list.
          </ThemedText>
        ) : (
          analysis.flags.map((flag) => <FlagCard key={flag.code} flag={flag} />)
        )}
      </Section>

      {product.ingredientsText ? (
        <Section title="Full Ingredient List">
          <ThemedText type="small" themeColor="textSecondary">
            {product.ingredientsText}
          </ThemedText>
        </Section>
      ) : null}

      {product.ingredientsText ? (
        <DeeperAnalysisSection productName={product.name} ingredientsText={product.ingredientsText} />
      ) : null}
    </View>
  );
}

function DeeperAnalysisSection({
  productName,
  ingredientsText,
}: {
  productName: string;
  ingredientsText: string;
}) {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getAnalysis = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: invokeError } = await requireSupabase().functions.invoke(
        'analyze-ingredients',
        { body: { productName, ingredientsText } }
      );
      if (invokeError) throw invokeError;
      setAnalysis(data?.analysis ?? 'No analysis returned.');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Section title="Deeper Analysis">
      {analysis ? (
        <ThemedText type="small" themeColor="textSecondary">
          {analysis}
        </ThemedText>
      ) : (
        <TouchableOpacity style={styles.analysisButton} onPress={getAnalysis} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <ThemedText type="smallBold" style={styles.analysisButtonText}>
              Get deeper analysis
            </ThemedText>
          )}
        </TouchableOpacity>
      )}
      {error ? (
        <ThemedText type="small" style={styles.analysisError}>
          {error}
        </ThemedText>
      ) : null}
    </Section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="default" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

function NutrientRow({
  label,
  value,
  unit,
}: {
  label: string;
  value: number | null;
  unit: string;
}) {
  return (
    <View style={styles.nutrientRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value != null ? `${value} ${unit}` : '—'}</ThemedText>
    </View>
  );
}

function FlagCard({ flag }: { flag: Flag }) {
  return (
    <ThemedView type="backgroundElement" style={styles.flagCard}>
      <View style={styles.flagHeader}>
        <View style={[styles.severityDot, { backgroundColor: SEVERITY_COLORS[flag.severity] }]} />
        <ThemedText type="smallBold">{flag.name}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {flag.explanation}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: 200,
    borderRadius: Spacing.three,
    marginBottom: Spacing.three,
    resizeMode: 'contain',
  },
  brand: {
    marginBottom: Spacing.three,
  },
  scoreBadge: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.four,
    marginBottom: Spacing.four,
  },
  scoreText: {
    color: '#ffffff',
  },
  section: {
    marginBottom: Spacing.four,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  nutrientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two,
  },
  flagCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    gap: Spacing.half,
  },
  flagHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  severityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  analysisButton: {
    backgroundColor: '#2563eb',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.two,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  analysisButtonText: {
    color: '#ffffff',
  },
  analysisError: {
    color: '#dc2626',
    marginTop: Spacing.two,
  },
});
