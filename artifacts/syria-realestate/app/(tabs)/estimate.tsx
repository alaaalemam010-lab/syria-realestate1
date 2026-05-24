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

function NumInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.lbl}>{label}</Text>
      <View style={s.inputBox}>
        <TextInput
          style={s.inp}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="rgba(107,132,160,0.45)"
          keyboardType="numeric"
          textAlign="right"
        />
      </View>
    </View>
  );
}

export default function EstimateScreen() {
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
    if (!size || !neighborhood) { setError("يرجى إدخال الحي والمساحة"); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true); setError(null); setResult(null);
    try {
      const res = await fetch(`https://${process.env.EXPO_PUBLIC_DOMAIN}/api/ai/estimate`, {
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
      });
      const data = await res.json();
      if (data.success) { setResult(data.estimate); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }
      else setError(data.error || "حدث خطأ");
    } catch { setError("تعذر الاتصال بالخادم"); }
    finally { setIsLoading(false); }
  };

  const ic = (impact: string) => impact === "positive" ? "#10B981" : impact === "negative" ? "#EF4444" : "#6B84A0";
  const ii = (impact: string) => impact === "positive" ? "arrow-up-right" : impact === "negative" ? "arrow-down-right" : "minus";

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPad = 80 + insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={s.container}>
      <LinearGradient colors={["#02050A", "#040A15", "#060E1A"]} style={StyleSheet.absoluteFill} />
      <View style={[s.orbA, { top: topPad }]} />
      <View style={[s.orbB, { top: topPad + 180 }]} />

      {/* Header */}
      <View style={[s.header, { paddingTop: topPad + 16 }]}>
        <View style={s.headerRow}>
          <View>
            <Text style={s.headerTitle}>تخمين الأسعار</Text>
            <Text style={s.headerSub}>تقدير دقيق بالذكاء الاصطناعي</Text>
          </View>
          <View style={s.headerIcon}>
            <LinearGradient
              colors={["rgba(196,208,220,0.2)", "rgba(196,208,220,0.06)"]}
              style={StyleSheet.absoluteFill}
              borderRadius={24}
            />
            <View style={s.headerIconRing} />
            <Feather name="trending-up" size={20} color="#C4D0DC" />
          </View>
        </View>
        <View style={s.headerLine} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: bottomPad, gap: 14 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Location */}
        <View style={s.card}>
          <CardHeader label="الموقع" color="#C4D0DC" icon="map-pin" />
          <Text style={s.lbl}>المدينة</Text>
          <TouchableOpacity onPress={() => setShowCityPicker(!showCityPicker)} style={s.selector} activeOpacity={0.8}>
            <Feather name={showCityPicker ? "chevron-up" : "chevron-down"} size={15} color="#6B84A0" />
            <Text style={s.selectorText}>{city}</Text>
          </TouchableOpacity>
          {showCityPicker && (
            <View style={s.chipGrid}>
              {CITIES.map((c) => (
                <TouchableOpacity key={c} onPress={() => { setCity(c); setShowCityPicker(false); }} style={[s.chip, city === c && s.chipActive]}>
                  <Text style={[s.chipText, city === c && s.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <Text style={[s.lbl, { marginTop: 12 }]}>الحي / المنطقة</Text>
          <View style={s.inputBox}>
            <TextInput style={s.inp} value={neighborhood} onChangeText={setNeighborhood} placeholder="مثال: المزة، العزيزية..." placeholderTextColor="rgba(107,132,160,0.45)" textAlign="right" />
          </View>
        </View>

        {/* Type */}
        <View style={s.card}>
          <CardHeader label="نوع العقار" color="#8A9BB0" icon="home" />
          <View style={s.typeGrid}>
            {PROPERTY_TYPES.map((pt) => {
              const active = propertyType === pt.key;
              return (
                <TouchableOpacity key={pt.key} onPress={() => setPropertyType(pt.key)} style={[s.typeCard, active && s.typeCardActive]} activeOpacity={0.8}>
                  {active && <LinearGradient colors={["rgba(196,208,220,0.14)", "rgba(196,208,220,0.04)"]} style={StyleSheet.absoluteFill} borderRadius={14} />}
                  <Feather name={pt.icon as any} size={20} color={active ? "#E8EEF5" : "#3A5070"} />
                  <Text style={[s.typeCardLabel, active && { color: "#E8EEF5" }]}>{pt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Specs */}
        <View style={s.card}>
          <CardHeader label="المواصفات" color="#8A9BB0" icon="sliders" />
          <View style={{ flexDirection: "row-reverse", gap: 10 }}>
            <NumInput label="المساحة (م²)" value={size} onChange={setSize} placeholder="120" />
            <NumInput label="الطابق" value={floor} onChange={setFloor} placeholder="3" />
          </View>
          <View style={{ flexDirection: "row-reverse", gap: 10, marginTop: 10 }}>
            <NumInput label="الغرف" value={rooms} onChange={setRooms} placeholder="3" />
            <NumInput label="الحمامات" value={bathrooms} onChange={setBathrooms} placeholder="2" />
          </View>
        </View>

        {/* Condition */}
        <View style={s.card}>
          <CardHeader label="حالة العقار" color="#8A9BB0" icon="activity" />
          <View style={{ gap: 8 }}>
            {CONDITIONS.map((c) => {
              const active = condition === c.key;
              return (
                <TouchableOpacity key={c.key} onPress={() => setCondition(c.key)} style={[s.condRow, active && { borderColor: c.color, backgroundColor: `${c.color}14` }]} activeOpacity={0.8}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    {active && <Feather name="check" size={13} color={c.color} />}
                  </View>
                  <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 10, flex: 1 }}>
                    <View style={[s.condDot, { backgroundColor: c.color }]} />
                    <Text style={[s.condLabel, active && { color: c.color }]}>{c.label}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Features */}
        <View style={s.card}>
          <CardHeader label="المميزات" color="#8A9BB0" icon="star" />
          <View style={s.chipGrid}>
            {FEATURES.map((f) => {
              const active = features.includes(f.key);
              return (
                <TouchableOpacity key={f.key} onPress={() => toggleFeature(f.key)} style={[s.featureChip, active && s.featureChipActive]} activeOpacity={0.8}>
                  <Feather name={f.icon as any} size={13} color={active ? "#E8EEF5" : "#3A5070"} />
                  <Text style={[s.chipText, active && { color: "#E8EEF5" }]}>{f.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {error && (
          <View style={s.errBox}>
            <Feather name="alert-circle" size={14} color="#EF4444" />
            <Text style={s.errText}>{error}</Text>
          </View>
        )}

        {/* Button */}
        <TouchableOpacity onPress={handleEstimate} disabled={isLoading} activeOpacity={0.85}>
          <LinearGradient
            colors={isLoading ? ["rgba(21,38,64,0.8)", "rgba(15,30,53,0.8)"] : ["#6B84A0", "#94A8BE", "#C4D0DC"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={s.actionBtn}
          >
            {isLoading ? (
              <><ActivityIndicator color="rgba(255,255,255,0.4)" size="small" /><Text style={[s.actionBtnText, { color: "rgba(255,255,255,0.4)" }]}>جاري الحساب...</Text></>
            ) : (
              <><Feather name="zap" size={19} color="#02050A" /><Text style={s.actionBtnText}>احسب السعر التقديري</Text></>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Result */}
        {result && (
          <View style={s.resultCard}>
            <LinearGradient colors={["rgba(196,208,220,0.08)", "rgba(196,208,220,0.02)", "transparent"]} style={StyleSheet.absoluteFill} borderRadius={20} />
            <View style={s.resultTopBar} />

            <Text style={s.resultLbl}>السعر التقديري</Text>
            <Text style={s.resultPrice}>${result.priceUSD?.average?.toLocaleString("en-US")}</Text>
            <Text style={s.resultRange}>${result.priceUSD?.min?.toLocaleString()} — ${result.priceUSD?.max?.toLocaleString()}</Text>

            <View style={s.resultRow}>
              <Text style={s.resultSYP}>{(result.priceSYP?.average / 1_000_000)?.toFixed(1)} مليون ل.س</Text>
              <Text style={s.resultSYPLbl}>بالليرة السورية</Text>
            </View>
            {result.pricePerSqm?.usd && (
              <View style={[s.resultRow, { marginTop: 2 }]}>
                <Text style={[s.resultSYP, { color: "#E8EEF5", fontSize: 15 }]}>${result.pricePerSqm.usd?.toLocaleString()} / م²</Text>
                <Text style={s.resultSYPLbl}>سعر المتر</Text>
              </View>
            )}

            <View style={s.divider} />

            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={s.smallLbl}>دقة التقدير</Text>
              <Text style={[s.smallLbl, { color: result.confidence >= 75 ? "#10B981" : "#F59E0B" }]}>{result.confidence}%</Text>
            </View>
            <View style={s.confBar}>
              <LinearGradient
                colors={result.confidence >= 75 ? ["#6B84A0", "#C4D0DC"] : ["#F59E0B", "#FCD34D"]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[s.confFill, { width: `${result.confidence}%` as any }]}
              />
            </View>

            {result.factors?.length > 0 && (
              <>
                <View style={s.divider} />
                <Text style={s.factorTitle}>العوامل المؤثرة</Text>
                {result.factors.map((f, i) => (
                  <View key={i} style={s.factorRow}>
                    <Feather name={ii(f.impact) as any} size={13} color={ic(f.impact)} style={{ marginLeft: 8, marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.factorLbl, { color: ic(f.impact) }]}>{f.label}</Text>
                      <Text style={s.factorDesc}>{f.description}</Text>
                    </View>
                  </View>
                ))}
              </>
            )}

            {result.recommendation && (
              <>
                <View style={s.divider} />
                <View style={s.recBox}>
                  <Feather name="check-circle" size={13} color="#10B981" style={{ marginBottom: 4 }} />
                  <Text style={s.recText}>{result.recommendation}</Text>
                </View>
              </>
            )}
            {result.marketInsight && (
              <View style={s.insightBox}>
                <Text style={s.insightText}>{result.marketInsight}</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function CardHeader({ label, color, icon }: { label: string; color: string; icon: string }) {
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 10, marginBottom: 16 }}>
      <View style={{ width: 3, height: 20, borderRadius: 2, backgroundColor: color }} />
      <Feather name={icon as any} size={15} color={color} />
      <Text style={s.cardTitle}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#02050A" },
  orbA: { position: "absolute", right: -80, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(36,62,90,0.25)" },
  orbB: { position: "absolute", left: -60, width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(20,38,64,0.2)" },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  headerIcon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  headerIconRing: { position: "absolute", width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: "rgba(196,208,220,0.2)" },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFFFFF", textAlign: "right", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#6B84A0", marginTop: 3, textAlign: "right" },
  headerLine: { height: 1, marginTop: 14, backgroundColor: "rgba(196,208,220,0.1)" },
  card: { backgroundColor: "rgba(11,24,40,0.7)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", padding: 18, overflow: "hidden" },
  cardTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#E8EEF5" },
  lbl: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#6B84A0", textAlign: "right", marginBottom: 7, letterSpacing: 0.2 },
  inputBox: { backgroundColor: "rgba(4,8,15,0.85)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)" },
  inp: { paddingHorizontal: 15, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular", color: "#E8EEF5" },
  selector: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(4,8,15,0.85)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", paddingHorizontal: 16, paddingVertical: 13 },
  selectorText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#E8EEF5" },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: { borderRadius: 20, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", paddingHorizontal: 12, paddingVertical: 7, backgroundColor: "rgba(4,8,15,0.5)" },
  chipActive: { borderColor: "rgba(196,208,220,0.45)", backgroundColor: "rgba(196,208,220,0.1)" },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#3A5070" },
  chipTextActive: { color: "#C4D0DC" },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  typeCard: { width: "30%", aspectRatio: 1.1, borderRadius: 14, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", backgroundColor: "rgba(4,8,15,0.6)", alignItems: "center", justifyContent: "center", gap: 6, overflow: "hidden" },
  typeCardActive: { borderColor: "rgba(196,208,220,0.35)" },
  typeCardLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#3A5070" },
  condRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", borderRadius: 12, borderWidth: 1, borderColor: "rgba(21,38,64,0.7)", paddingHorizontal: 14, paddingVertical: 11 },
  condDot: { width: 9, height: 9, borderRadius: 5 },
  condLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: "#6B84A0" },
  featureChip: { flexDirection: "row-reverse", alignItems: "center", gap: 6, borderRadius: 20, borderWidth: 1, borderColor: "rgba(21,38,64,0.8)", paddingHorizontal: 13, paddingVertical: 8, backgroundColor: "rgba(4,8,15,0.5)" },
  featureChipActive: { borderColor: "rgba(196,208,220,0.4)", backgroundColor: "rgba(196,208,220,0.1)" },
  errBox: { flexDirection: "row-reverse", alignItems: "center", gap: 8, borderRadius: 12, borderWidth: 1, borderColor: "rgba(239,68,68,0.35)", backgroundColor: "rgba(239,68,68,0.08)", padding: 12 },
  errText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#EF4444", flex: 1, textAlign: "right" },
  actionBtn: { borderRadius: 16, paddingVertical: 17, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 10, shadowColor: "#C4D0DC", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  actionBtnText: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#02050A", letterSpacing: -0.2 },
  resultCard: { backgroundColor: "rgba(11,24,40,0.75)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(196,208,220,0.25)", padding: 22, overflow: "hidden" },
  resultTopBar: { position: "absolute", top: 0, left: 0, right: 0, height: 2, backgroundColor: "rgba(196,208,220,0.6)" },
  resultLbl: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#8A9BB0", textAlign: "right", letterSpacing: 1, marginBottom: 6, textTransform: "uppercase" },
  resultPrice: { fontSize: 44, fontFamily: "Inter_700Bold", color: "#FFFFFF", textAlign: "right", letterSpacing: -1.5 },
  resultRange: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#6B84A0", textAlign: "right", marginBottom: 12 },
  resultRow: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  resultSYP: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#C4D0DC" },
  resultSYPLbl: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#6B84A0" },
  divider: { height: 1, backgroundColor: "rgba(21,38,64,0.9)", marginVertical: 16 },
  smallLbl: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#6B84A0" },
  confBar: { height: 5, borderRadius: 3, backgroundColor: "rgba(21,38,64,0.9)", overflow: "hidden" },
  confFill: { height: "100%", borderRadius: 3 },
  factorTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#E8EEF5", textAlign: "right", marginBottom: 10 },
  factorRow: { flexDirection: "row-reverse", alignItems: "flex-start", marginBottom: 8 },
  factorLbl: { fontSize: 13, fontFamily: "Inter_600SemiBold", textAlign: "right" },
  factorDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#6B84A0", textAlign: "right", marginTop: 2 },
  recBox: { borderRadius: 12, borderWidth: 1, borderColor: "rgba(16,185,129,0.25)", backgroundColor: "rgba(16,185,129,0.07)", padding: 14, marginBottom: 10, alignItems: "flex-end" },
  recText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#10B981", lineHeight: 22, textAlign: "right" },
  insightBox: { borderRadius: 12, borderWidth: 1, borderColor: "rgba(21,38,64,0.8)", backgroundColor: "rgba(4,8,15,0.5)", padding: 14 },
  insightText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#6B84A0", lineHeight: 22, textAlign: "right" },
});
