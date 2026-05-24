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
  "طرطوس", "حماة", "دير الزور", "السويداء", "درعا", "الحسكة", "إدلب",
];

const PROPERTY_TYPES = [
  { key: "apartment", label: "شقة", icon: "home" },
  { key: "villa", label: "فيلا", icon: "sun" },
  { key: "store", label: "محل", icon: "shopping-bag" },
  { key: "land", label: "أرض", icon: "map" },
  { key: "building", label: "عمارة", icon: "layers" },
  { key: "studio", label: "استديو", icon: "square" },
];

const CONDITIONS = [
  { key: "new", label: "جديد", color: "#10B981" },
  { key: "excellent", label: "ممتاز", color: "#3B82F6" },
  { key: "good", label: "جيد", color: "#8B5CF6" },
  { key: "fair", label: "مقبول", color: "#F59E0B" },
  { key: "needs_renovation", label: "يحتاج ترميم", color: "#EF4444" },
];

const FEATURES = [
  { key: "parking", label: "موقف", icon: "truck" },
  { key: "elevator", label: "مصعد", icon: "arrow-up" },
  { key: "garden", label: "حديقة", icon: "feather" },
  { key: "balcony", label: "شرفة", icon: "wind" },
  { key: "ac", label: "تكييف", icon: "thermometer" },
  { key: "heating", label: "تدفئة", icon: "cloud-snow" },
  { key: "security", label: "حراسة", icon: "shield" },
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

function NumberInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.numInputWrapper}>
        <TextInput
          style={styles.numInput}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="rgba(122,148,188,0.5)"
          keyboardType="numeric"
          textAlign="right"
        />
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

  const toggleFeature = (key: string) =>
    setFeatures((prev) => (prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]));

  const handleEstimate = async () => {
    if (!size || !neighborhood) {
      setError("يرجى إدخال الحي والمساحة على الأقل");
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
        setError(data.error || "حدث خطأ");
      }
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setIsLoading(false);
    }
  };

  const impactColor = (impact: string) =>
    impact === "positive" ? "#10B981" : impact === "negative" ? "#EF4444" : "#7A94BC";
  const impactIcon = (impact: string) =>
    impact === "positive" ? "arrow-up-right" : impact === "negative" ? "arrow-down-right" : "minus";

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPad = 80 + insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#04090F", "#060E1E", "#0A1628"]} style={StyleSheet.absoluteFill} />
      <View style={[styles.orb, { top: topPad, left: -80 }]} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.headerInner}>
          <View>
            <Text style={styles.headerTitle}>تخمين الأسعار</Text>
            <Text style={styles.headerSubtitle}>تقدير دقيق بالذكاء الاصطناعي</Text>
          </View>
          <LinearGradient colors={["#1B3A6B", "#142845"]} style={styles.headerIconBg}>
            <Feather name="trending-up" size={20} color="#C9A84C" />
          </LinearGradient>
        </View>
        <View style={styles.headerLine} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: bottomPad, gap: 14 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Location card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardDot} />
            <Text style={styles.cardTitle}>الموقع</Text>
          </View>

          <Text style={styles.inputLabel}>المدينة</Text>
          <TouchableOpacity onPress={() => setShowCityPicker(!showCityPicker)} style={styles.selector} activeOpacity={0.8}>
            <Feather name={showCityPicker ? "chevron-up" : "chevron-down"} size={16} color="rgba(122,148,188,0.7)" />
            <Text style={styles.selectorText}>{city}</Text>
          </TouchableOpacity>

          {showCityPicker && (
            <View style={styles.cityGrid}>
              {CITIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => { setCity(c); setShowCityPicker(false); }}
                  activeOpacity={0.8}
                  style={[
                    styles.cityChip,
                    city === c && { borderColor: "#C9A84C", backgroundColor: "rgba(201,168,76,0.12)" },
                  ]}
                >
                  <Text style={[styles.cityChipText, city === c && { color: "#C9A84C" }]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={[styles.inputLabel, { marginTop: 12 }]}>الحي / المنطقة</Text>
          <View style={styles.textInputWrapper}>
            <TextInput
              style={styles.cardTextInput}
              value={neighborhood}
              onChangeText={setNeighborhood}
              placeholder="مثال: المزة، العزيزية..."
              placeholderTextColor="rgba(122,148,188,0.5)"
              textAlign="right"
            />
          </View>
        </View>

        {/* Property type */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardDot} />
            <Text style={styles.cardTitle}>نوع العقار</Text>
          </View>
          <View style={styles.typeGrid}>
            {PROPERTY_TYPES.map((pt) => {
              const active = propertyType === pt.key;
              return (
                <TouchableOpacity
                  key={pt.key}
                  onPress={() => setPropertyType(pt.key)}
                  activeOpacity={0.8}
                  style={[styles.typeCard, active && { borderColor: "#C9A84C" }]}
                >
                  {active && (
                    <LinearGradient
                      colors={["rgba(201,168,76,0.2)", "rgba(201,168,76,0.05)"]}
                      style={StyleSheet.absoluteFill}
                      borderRadius={12}
                    />
                  )}
                  <Feather name={pt.icon as any} size={20} color={active ? "#C9A84C" : "#7A94BC"} />
                  <Text style={[styles.typeCardLabel, active && { color: "#C9A84C" }]}>{pt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Specs */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardDot} />
            <Text style={styles.cardTitle}>المواصفات</Text>
          </View>
          <View style={{ flexDirection: "row-reverse", gap: 10 }}>
            <NumberInput label="المساحة (م²)" value={size} onChange={setSize} placeholder="120" />
            <NumberInput label="الطابق" value={floor} onChange={setFloor} placeholder="3" />
          </View>
          <View style={{ flexDirection: "row-reverse", gap: 10, marginTop: 10 }}>
            <NumberInput label="الغرف" value={rooms} onChange={setRooms} placeholder="3" />
            <NumberInput label="الحمامات" value={bathrooms} onChange={setBathrooms} placeholder="2" />
          </View>
        </View>

        {/* Condition */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardDot} />
            <Text style={styles.cardTitle}>حالة العقار</Text>
          </View>
          <View style={{ gap: 8 }}>
            {CONDITIONS.map((c) => {
              const active = condition === c.key;
              return (
                <TouchableOpacity
                  key={c.key}
                  onPress={() => setCondition(c.key)}
                  activeOpacity={0.8}
                  style={[
                    styles.conditionRow,
                    active && { borderColor: c.color, backgroundColor: `${c.color}18` },
                  ]}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    {active && <Feather name="check" size={14} color={c.color} />}
                  </View>
                  <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 10, flex: 1 }}>
                    <View style={[styles.conditionDot, { backgroundColor: c.color }]} />
                    <Text style={[styles.conditionLabel, active && { color: c.color }]}>{c.label}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Features */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardDot} />
            <Text style={styles.cardTitle}>المميزات</Text>
          </View>
          <View style={styles.featuresGrid}>
            {FEATURES.map((f) => {
              const active = features.includes(f.key);
              return (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => toggleFeature(f.key)}
                  activeOpacity={0.8}
                  style={[
                    styles.featureChip,
                    active && { borderColor: "#C9A84C", backgroundColor: "rgba(201,168,76,0.12)" },
                  ]}
                >
                  <Feather name={f.icon as any} size={14} color={active ? "#C9A84C" : "#7A94BC"} />
                  <Text style={[styles.featureLabel, active && { color: "#C9A84C" }]}>{f.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Feather name="alert-circle" size={15} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Estimate button */}
        <TouchableOpacity onPress={handleEstimate} disabled={isLoading} activeOpacity={0.85}>
          <LinearGradient
            colors={isLoading ? ["#1A3360", "#1A3360"] : ["#C9A84C", "#E8D080", "#C9A84C"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.estimateBtn}
          >
            {isLoading ? (
              <>
                <ActivityIndicator color="rgba(255,255,255,0.6)" size="small" />
                <Text style={[styles.estimateBtnText, { color: "rgba(255,255,255,0.5)" }]}>
                  جاري الحساب...
                </Text>
              </>
            ) : (
              <>
                <Feather name="zap" size={20} color="#060E1E" />
                <Text style={styles.estimateBtnText}>احسب السعر التقديري</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Result */}
        {result && (
          <View style={styles.resultCard}>
            <LinearGradient
              colors={["rgba(201,168,76,0.1)", "rgba(201,168,76,0.02)", "transparent"]}
              style={StyleSheet.absoluteFill}
              borderRadius={20}
            />
            <View style={styles.resultGoldLine} />

            <Text style={styles.resultLabel}>السعر التقديري</Text>
            <Text style={styles.resultPriceMain}>
              ${result.priceUSD?.average?.toLocaleString("en-US")}
            </Text>
            <Text style={styles.resultRange}>
              ${result.priceUSD?.min?.toLocaleString()} — ${result.priceUSD?.max?.toLocaleString()}
            </Text>

            <View style={styles.resultRow}>
              <Text style={styles.resultSYP}>
                {(result.priceSYP?.average / 1_000_000)?.toFixed(1)} مليون ل.س
              </Text>
              <Text style={styles.resultSYPLabel}>بالليرة السورية</Text>
            </View>

            {result.pricePerSqm?.usd && (
              <View style={[styles.resultRow, { marginTop: 2 }]}>
                <Text style={[styles.resultSYP, { color: "#fff", fontSize: 15 }]}>
                  ${result.pricePerSqm.usd?.toLocaleString()} / م²
                </Text>
                <Text style={styles.resultSYPLabel}>سعر المتر</Text>
              </View>
            )}

            <View style={styles.divider} />

            {/* Confidence */}
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={styles.smallLabel}>دقة التقدير</Text>
              <Text style={[styles.smallLabel, { color: result.confidence >= 75 ? "#10B981" : "#F59E0B" }]}>
                {result.confidence}%
              </Text>
            </View>
            <View style={styles.confBar}>
              <LinearGradient
                colors={result.confidence >= 75 ? ["#10B981", "#34D399"] : ["#F59E0B", "#FCD34D"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.confFill, { width: `${result.confidence}%` as any }]}
              />
            </View>

            {result.factors && result.factors.length > 0 && (
              <>
                <View style={styles.divider} />
                <Text style={styles.factorTitle}>العوامل المؤثرة</Text>
                {result.factors.map((f, i) => (
                  <View key={i} style={styles.factorRow}>
                    <Feather name={impactIcon(f.impact) as any} size={13} color={impactColor(f.impact)} style={{ marginLeft: 8, marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.factorLabel, { color: impactColor(f.impact) }]}>{f.label}</Text>
                      <Text style={styles.factorDesc}>{f.description}</Text>
                    </View>
                  </View>
                ))}
              </>
            )}

            {result.recommendation && (
              <>
                <View style={styles.divider} />
                <View style={styles.recommendBox}>
                  <Feather name="star" size={13} color="#10B981" style={{ marginBottom: 4 }} />
                  <Text style={styles.recommendText}>{result.recommendation}</Text>
                </View>
              </>
            )}

            {result.marketInsight && (
              <View style={styles.insightBox}>
                <Text style={styles.insightText}>{result.marketInsight}</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060E1E" },
  orb: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(27,58,107,0.2)",
  },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerInner: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  headerIconBg: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFFFFF", textAlign: "right", letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#C9A84C", marginTop: 2, textAlign: "right" },
  headerLine: { height: 1, marginTop: 14, backgroundColor: "rgba(201,168,76,0.15)" },
  card: {
    backgroundColor: "rgba(13,30,56,0.6)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    padding: 18,
    overflow: "hidden",
  },
  cardHeader: { flexDirection: "row-reverse", alignItems: "center", gap: 8, marginBottom: 14 },
  cardDot: { width: 4, height: 18, borderRadius: 2, backgroundColor: "#C9A84C" },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  inputLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#7A94BC", textAlign: "right", marginBottom: 8, letterSpacing: 0.2 },
  selector: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(6,14,30,0.8)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  selectorText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#FFFFFF" },
  cityGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(26,51,96,0.5)",
  },
  cityChip: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  cityChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#7A94BC" },
  textInputWrapper: {
    backgroundColor: "rgba(6,14,30,0.8)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
  },
  cardTextInput: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#FFFFFF",
  },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  typeCard: {
    width: "30%",
    aspectRatio: 1.1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    backgroundColor: "rgba(6,14,30,0.6)",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    overflow: "hidden",
  },
  typeCardLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#7A94BC" },
  numInputWrapper: {
    backgroundColor: "rgba(6,14,30,0.8)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
  },
  numInput: { paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular", color: "#FFFFFF" },
  conditionRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.6)",
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  conditionDot: { width: 9, height: 9, borderRadius: 5 },
  conditionLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: "#7A94BC" },
  featuresGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  featureChip: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    paddingHorizontal: 13,
    paddingVertical: 8,
    backgroundColor: "rgba(6,14,30,0.5)",
  },
  featureLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#7A94BC" },
  errorBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.4)",
    backgroundColor: "rgba(239,68,68,0.1)",
    padding: 12,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#EF4444", flex: 1, textAlign: "right" },
  estimateBtn: {
    borderRadius: 16,
    paddingVertical: 17,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: "#C9A84C",
    shadowOpacity: 0.4,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 6 },
  },
  estimateBtnText: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#060E1E", letterSpacing: -0.2 },
  resultCard: {
    backgroundColor: "rgba(13,30,56,0.7)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(201,168,76,0.35)",
    padding: 22,
    overflow: "hidden",
  },
  resultGoldLine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: "#C9A84C",
    opacity: 0.7,
  },
  resultLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#C9A84C", textAlign: "right", letterSpacing: 0.5, marginBottom: 6 },
  resultPriceMain: { fontSize: 42, fontFamily: "Inter_700Bold", color: "#FFFFFF", textAlign: "right", letterSpacing: -1 },
  resultRange: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#7A94BC", textAlign: "right", marginBottom: 12 },
  resultRow: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  resultSYP: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#C9A84C" },
  resultSYPLabel: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#7A94BC" },
  divider: { height: 1, backgroundColor: "rgba(26,51,96,0.8)", marginVertical: 16 },
  smallLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#7A94BC" },
  confBar: { height: 6, borderRadius: 3, backgroundColor: "rgba(26,51,96,0.8)", overflow: "hidden" },
  confFill: { height: "100%", borderRadius: 3 },
  factorTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", textAlign: "right", marginBottom: 10 },
  factorRow: { flexDirection: "row-reverse", alignItems: "flex-start", marginBottom: 8 },
  factorLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", textAlign: "right" },
  factorDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#7A94BC", textAlign: "right", marginTop: 2 },
  recommendBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(16,185,129,0.3)",
    backgroundColor: "rgba(16,185,129,0.08)",
    padding: 14,
    marginBottom: 10,
    alignItems: "flex-end",
  },
  recommendText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#10B981", lineHeight: 22, textAlign: "right" },
  insightBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.6)",
    backgroundColor: "rgba(6,14,30,0.5)",
    padding: 14,
  },
  insightText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#7A94BC", lineHeight: 22, textAlign: "right" },
});
