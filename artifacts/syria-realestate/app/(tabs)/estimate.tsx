import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";

const CITIES = [
  "دمشق", "ريف دمشق", "حلب", "حمص", "اللاذقية",
  "طرطوس", "حماة", "دير الزور", "السويداء", "درعا",
  "الحسكة", "إدلب",
];

const PROPERTY_TYPES = [
  { key: "apartment", label: "شقة" },
  { key: "villa", label: "فيلا" },
  { key: "store", label: "محل تجاري" },
  { key: "land", label: "أرض" },
  { key: "building", label: "عمارة" },
  { key: "studio", label: "استديو" },
];

const CONDITIONS = [
  { key: "new", label: "جديد", color: "#10B981" },
  { key: "excellent", label: "ممتاز", color: "#3B82F6" },
  { key: "good", label: "جيد", color: "#8B5CF6" },
  { key: "fair", label: "مقبول", color: "#F59E0B" },
  { key: "needs_renovation", label: "يحتاج ترميم", color: "#EF4444" },
];

const FEATURES = [
  { key: "parking", label: "موقف سيارة", icon: "truck" },
  { key: "elevator", label: "مصعد", icon: "arrow-up" },
  { key: "garden", label: "حديقة", icon: "sun" },
  { key: "balcony", label: "شرفة", icon: "wind" },
  { key: "ac", label: "تكييف مركزي", icon: "thermometer" },
  { key: "heating", label: "تدفئة مركزية", icon: "cloud-snow" },
  { key: "security", label: "حراسة أمنية", icon: "shield" },
  { key: "storage", label: "مستودع", icon: "box" },
];

interface EstimateResult {
  priceUSD: { min: number; max: number; average: number };
  priceSYP: { min: number; max: number; average: number };
  confidence: number;
  pricePerSqm: { usd: number; syp: number };
  factors: { label: string; impact: "positive" | "negative" | "neutral"; description: string }[];
  recommendation: string;
  marketInsight: string;
}

function formatNum(n: number, currency: string) {
  if (currency === "USD") {
    return `$${n.toLocaleString("en-US")}`;
  }
  return `${(n / 1000000).toFixed(1)} مليون ل.س`;
}

function ConfidenceBar({ value, colors }: { value: number; colors: any }) {
  const color = value >= 75 ? colors.success : value >= 50 ? colors.gold : colors.destructive;
  return (
    <View>
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 6 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular" }}>
          مستوى الدقة
        </Text>
        <Text style={{ color, fontSize: 14, fontFamily: "Inter_700Bold" }}>{value}%</Text>
      </View>
      <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden" }}>
        <View style={{ width: `${value}%`, height: "100%", backgroundColor: color, borderRadius: 3 }} />
      </View>
    </View>
  );
}

export default function EstimateScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [city, setCity] = useState("دمشق");
  const [neighborhood, setNeighborhood] = useState("");
  const [propertyType, setPropertyType] = useState("apartment");
  const [size, setSize] = useState("");
  const [rooms, setRooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [floor, setFloor] = useState("");
  const [condition, setCondition] = useState("good");
  const [features, setFeatures] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<EstimateResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCityPicker, setShowCityPicker] = useState(false);

  const toggleFeature = (key: string) => {
    setFeatures((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]
    );
  };

  const handleEstimate = async () => {
    if (!size || !neighborhood) {
      setError("يرجى تعبئة الحي والمساحة على الأقل");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(
        `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/ai/estimate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            city, neighborhood, propertyType,
            size: parseFloat(size),
            rooms: rooms ? parseInt(rooms) : undefined,
            bathrooms: bathrooms ? parseInt(bathrooms) : undefined,
            floor: floor ? parseInt(floor) : undefined,
            condition, features,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        setResult(data.estimate);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setError(data.error || "حدث خطأ في التقدير");
      }
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setIsLoading(false);
    }
  };

  const impactColor = (impact: string) => {
    if (impact === "positive") return colors.success;
    if (impact === "negative") return colors.destructive;
    return colors.mutedForeground;
  };

  const impactIcon = (impact: string): string => {
    if (impact === "positive") return "arrow-up-right";
    if (impact === "negative") return "arrow-down-right";
    return "minus";
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.navyDark, colors.background]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}
      >
        <View style={styles.headerContent}>
          <View style={[styles.headerIcon, { backgroundColor: colors.primary + "30", borderColor: colors.primary + "50" }]}>
            <Feather name="trending-up" size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>
              تخمين الأسعار
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.gold }]}>
              تقدير دقيق بالذكاء الاصطناعي
            </Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 100 + insets.bottom + (Platform.OS === "web" ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* City selector */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>الموقع</Text>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>المدينة</Text>
          <TouchableOpacity
            onPress={() => setShowCityPicker(!showCityPicker)}
            style={[styles.selector, { backgroundColor: colors.input, borderColor: colors.border }]}
          >
            <Feather name={showCityPicker ? "chevron-up" : "chevron-down"} size={18} color={colors.mutedForeground} />
            <Text style={[styles.selectorText, { color: colors.foreground }]}>{city}</Text>
          </TouchableOpacity>

          {showCityPicker && (
            <View style={[styles.cityGrid, { borderColor: colors.border }]}>
              {CITIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => { setCity(c); setShowCityPicker(false); }}
                  style={[
                    styles.cityChip,
                    { borderColor: city === c ? colors.primary : colors.border },
                    city === c && { backgroundColor: colors.primary + "20" },
                  ]}
                >
                  <Text style={[styles.cityChipText, { color: city === c ? colors.primary : colors.mutedForeground }]}>
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={[styles.label, { color: colors.mutedForeground, marginTop: 12 }]}>الحي / المنطقة</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
            value={neighborhood}
            onChangeText={setNeighborhood}
            placeholder="مثال: المزة، شارع الثورة..."
            placeholderTextColor={colors.mutedForeground}
            textAlign="right"
          />
        </View>

        {/* Property type */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>نوع العقار</Text>
          <View style={styles.typeGrid}>
            {PROPERTY_TYPES.map((pt) => (
              <TouchableOpacity
                key={pt.key}
                onPress={() => setPropertyType(pt.key)}
                style={[
                  styles.typeChip,
                  { borderColor: propertyType === pt.key ? colors.primary : colors.border },
                  propertyType === pt.key && { backgroundColor: colors.primary + "20" },
                ]}
              >
                <Text style={[styles.typeChipText, { color: propertyType === pt.key ? colors.primary : colors.mutedForeground }]}>
                  {pt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Size & Rooms */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>المواصفات</Text>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>المساحة (م²)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                value={size}
                onChangeText={setSize}
                placeholder="120"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                textAlign="right"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>الطابق</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                value={floor}
                onChangeText={setFloor}
                placeholder="3"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                textAlign="right"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>عدد الغرف</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                value={rooms}
                onChangeText={setRooms}
                placeholder="3"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                textAlign="right"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>الحمامات</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                value={bathrooms}
                onChangeText={setBathrooms}
                placeholder="2"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                textAlign="right"
              />
            </View>
          </View>
        </View>

        {/* Condition */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>حالة العقار</Text>
          <View style={styles.conditionGrid}>
            {CONDITIONS.map((c) => (
              <TouchableOpacity
                key={c.key}
                onPress={() => setCondition(c.key)}
                style={[
                  styles.conditionChip,
                  { borderColor: condition === c.key ? c.color : colors.border },
                  condition === c.key && { backgroundColor: c.color + "20" },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: c.color }]} />
                <Text style={[styles.conditionText, { color: condition === c.key ? c.color : colors.mutedForeground }]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Features */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>المميزات</Text>
          <View style={styles.featuresGrid}>
            {FEATURES.map((f) => {
              const active = features.includes(f.key);
              return (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => toggleFeature(f.key)}
                  style={[
                    styles.featureChip,
                    { borderColor: active ? colors.primary : colors.border },
                    active && { backgroundColor: colors.primary + "20" },
                  ]}
                >
                  <Feather name={f.icon as any} size={14} color={active ? colors.primary : colors.mutedForeground} />
                  <Text style={[styles.featureText, { color: active ? colors.primary : colors.mutedForeground }]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {error && (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + "20", borderColor: colors.destructive }]}>
            <Feather name="alert-circle" size={16} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          onPress={handleEstimate}
          disabled={isLoading}
          style={[styles.estimateButton, { backgroundColor: colors.primary, opacity: isLoading ? 0.7 : 1 }]}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <>
              <Feather name="zap" size={20} color={colors.primaryForeground} />
              <Text style={[styles.estimateButtonText, { color: colors.primaryForeground }]}>
                احسب السعر التقديري
              </Text>
            </>
          )}
        </TouchableOpacity>

        {result && (
          <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.gold }]}>
            <LinearGradient
              colors={[colors.gold + "20", "transparent"]}
              style={styles.resultGradient}
            />
            <Text style={[styles.resultTitle, { color: colors.gold }]}>نتيجة التخمين</Text>

            <Text style={[styles.priceMain, { color: colors.foreground }]}>
              ${result.priceUSD?.average?.toLocaleString("en-US")}
            </Text>
            <Text style={[styles.priceRange, { color: colors.mutedForeground }]}>
              ${result.priceUSD?.min?.toLocaleString()} – ${result.priceUSD?.max?.toLocaleString()}
            </Text>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.priceRow}>
              <Text style={[styles.priceSYP, { color: colors.goldLight }]}>
                {(result.priceSYP?.average / 1000000)?.toFixed(1)} مليون ل.س
              </Text>
              <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>السعر بالليرة السورية</Text>
            </View>

            {result.pricePerSqm && (
              <View style={styles.priceRow}>
                <Text style={[styles.priceSYP, { color: colors.foreground }]}>
                  ${result.pricePerSqm.usd?.toLocaleString()} / م²
                </Text>
                <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>سعر المتر المربع</Text>
              </View>
            )}

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <ConfidenceBar value={result.confidence} colors={colors} />

            {result.factors && result.factors.length > 0 && (
              <>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <Text style={[styles.factorsTitle, { color: colors.foreground }]}>العوامل المؤثرة</Text>
                {result.factors.map((f, i) => (
                  <View key={i} style={styles.factorRow}>
                    <Feather name={impactIcon(f.impact) as any} size={14} color={impactColor(f.impact)} style={{ marginLeft: 8 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.factorLabel, { color: colors.foreground, textAlign: "right" }]}>{f.label}</Text>
                      <Text style={[styles.factorDesc, { color: colors.mutedForeground, textAlign: "right" }]}>{f.description}</Text>
                    </View>
                  </View>
                ))}
              </>
            )}

            {result.recommendation && (
              <>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <View style={[styles.recommendBox, { backgroundColor: colors.success + "15", borderColor: colors.success + "40" }]}>
                  <Feather name="star" size={14} color={colors.success} style={{ marginBottom: 4 }} />
                  <Text style={[styles.recommendText, { color: colors.success, textAlign: "right" }]}>
                    {result.recommendation}
                  </Text>
                </View>
              </>
            )}

            {result.marketInsight && (
              <View style={[styles.insightBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Text style={[styles.insightText, { color: colors.mutedForeground, textAlign: "right" }]}>
                  {result.marketInsight}
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerContent: { flexDirection: "row-reverse", alignItems: "center", gap: 12 },
  headerIcon: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "right" },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "right" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", textAlign: "right", marginBottom: 12 },
  label: { fontSize: 13, fontFamily: "Inter_500Medium", textAlign: "right", marginBottom: 6 },
  selector: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12 },
  selectorText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  cityGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8, borderTopWidth: 1, paddingTop: 10 },
  cityChip: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  cityChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  input: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  row: { flexDirection: "row-reverse", gap: 12 },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeChip: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 8 },
  typeChipText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  conditionGrid: { flexDirection: "column", gap: 8 },
  conditionChip: { flexDirection: "row-reverse", alignItems: "center", gap: 8, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  conditionText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  featuresGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  featureChip: { flexDirection: "row-reverse", alignItems: "center", gap: 6, borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  featureText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  errorBox: { flexDirection: "row-reverse", alignItems: "center", gap: 8, borderRadius: 10, borderWidth: 1, padding: 12 },
  errorText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1, textAlign: "right" },
  estimateButton: { borderRadius: 14, paddingVertical: 16, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 10 },
  estimateButtonText: { fontSize: 17, fontFamily: "Inter_700Bold" },
  resultCard: { borderRadius: 16, borderWidth: 2, padding: 20, overflow: "hidden" },
  resultGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 100 },
  resultTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "right", marginBottom: 8 },
  priceMain: { fontSize: 36, fontFamily: "Inter_700Bold", textAlign: "right" },
  priceRange: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "right", marginBottom: 8 },
  priceRow: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginVertical: 4 },
  priceSYP: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  priceLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  divider: { height: 1, marginVertical: 14 },
  factorsTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "right", marginBottom: 10 },
  factorRow: { flexDirection: "row-reverse", alignItems: "flex-start", marginBottom: 8 },
  factorLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  factorDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  recommendBox: { borderRadius: 10, borderWidth: 1, padding: 12, marginBottom: 10 },
  recommendText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  insightBox: { borderRadius: 10, borderWidth: 1, padding: 12 },
  insightText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
});
