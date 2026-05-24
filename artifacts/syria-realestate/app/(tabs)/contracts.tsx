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
  Share,
  Alert,
  Clipboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";

const CONTRACT_TYPES = [
  { key: "sale", label: "عقد بيع", subtitle: "نقل ملكية عقار بين طرفين", icon: "home", color: "#3B82F6" },
  { key: "rent", label: "عقد إيجار", subtitle: "إيجار عقار بشروط محددة", icon: "key", color: "#8B5CF6" },
  { key: "preliminary", label: "بيع ابتدائي", subtitle: "اتفاقية قبل التوثيق النهائي", icon: "file-plus", color: "#10B981" },
];

const PROPERTY_TYPES_AR = ["شقة سكنية", "فيلا", "محل تجاري", "أرض", "عمارة", "استديو", "مستودع", "مكتب"];
const CURRENCIES_CODE = ["USD", "SYP", "EUR"];
const CURRENCIES_LABELS = ["دولار $", "ليرة ل.س", "يورو €"];
const RENT_DURATIONS = ["سنة", "سنتان", "3 سنوات", "شهر لشهر", "6 أشهر"];

export default function ContractsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [contractType, setContractType] = useState("sale");
  const [isLoading, setIsLoading] = useState(false);
  const [contract, setContract] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [sellerName, setSellerName] = useState("");
  const [sellerIdNo, setSellerIdNo] = useState("");
  const [sellerAddress, setSellerAddress] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [buyerIdNo, setBuyerIdNo] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [propertyArea, setPropertyArea] = useState("");
  const [propertyType, setPropertyType] = useState("شقة سكنية");
  const [propertyRegNo, setPropertyRegNo] = useState("");
  const [price, setPrice] = useState("");
  const [currencyIdx, setCurrencyIdx] = useState(0);
  const [paymentTerms, setPaymentTerms] = useState("");
  const [rentDuration, setRentDuration] = useState("سنة");
  const [rentStartDate, setRentStartDate] = useState("");
  const [additionalClauses, setAdditionalClauses] = useState("");
  const [showPropertyTypes, setShowPropertyTypes] = useState(false);
  const [showRentDurations, setShowRentDurations] = useState(false);
  const [contractDate] = useState(
    new Date().toLocaleDateString("ar-SY", { day: "numeric", month: "long", year: "numeric" })
  );

  const party1Label = contractType === "rent" ? "المؤجر" : "البائع";
  const party2Label = contractType === "rent" ? "المستأجر" : "المشتري";

  const handleGenerate = async () => {
    if (!sellerName || !buyerName || !propertyAddress || !price) {
      setError("يرجى تعبئة الحقول الأساسية: اسم الطرفين، عنوان العقار، والمبلغ");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    setError(null);
    setContract(null);
    try {
      const response = await fetch(
        `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/ai/contract`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contractType, sellerName, sellerIdNo, sellerAddress,
            buyerName, buyerIdNo, buyerAddress,
            propertyAddress, propertyArea, propertyType, propertyRegNo,
            price, currency: CURRENCIES_CODE[currencyIdx], paymentTerms,
            rentDuration: contractType === "rent" ? rentDuration : undefined,
            rentStartDate: contractType === "rent" ? rentStartDate : undefined,
            additionalClauses, contractDate,
          }),
        }
      );
      const data = await response.json();
      if (data.success) {
        setContract(data.contract);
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

  const handleCopy = () => {
    if (contract) {
      Clipboard.setString(contract);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("تم النسخ", "تم نسخ نص العقد إلى الحافظة");
    }
  };

  const handleShare = async () => {
    if (contract) {
      await Share.share({ message: contract, title: CONTRACT_TYPES.find((t) => t.key === contractType)?.label });
    }
  };

  const F = ({
    label, value, onChangeText, placeholder, keyboardType = "default", multiline = false,
  }: {
    label: string; value: string; onChangeText: (v: string) => void;
    placeholder: string; keyboardType?: any; multiline?: boolean;
  }) => (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={[styles.textInputWrapper, multiline && { height: 80 }]}>
        <TextInput
          style={[styles.cardTextInput, multiline && { height: 80, textAlignVertical: "top", paddingTop: 12 }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(122,148,188,0.5)"
          keyboardType={keyboardType}
          textAlign="right"
          multiline={multiline}
        />
      </View>
    </View>
  );

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPad = 80 + insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#04090F", "#060E1E", "#0A1628"]} style={StyleSheet.absoluteFill} />
      <View style={[styles.orb, { top: topPad + 100, right: -60 }]} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.headerInner}>
          <View>
            <Text style={styles.headerTitle}>العقود القانونية</Text>
            <Text style={styles.headerSubtitle}>صياغة وفق القانون السوري</Text>
          </View>
          <LinearGradient colors={["#1B3A6B", "#142845"]} style={styles.headerIconBg}>
            <Feather name="file-text" size={20} color="#C9A84C" />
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
        {/* Contract type */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardDot} />
            <Text style={styles.cardTitle}>نوع العقد</Text>
          </View>
          <View style={{ gap: 10 }}>
            {CONTRACT_TYPES.map((ct) => {
              const active = contractType === ct.key;
              return (
                <TouchableOpacity
                  key={ct.key}
                  onPress={() => setContractType(ct.key)}
                  activeOpacity={0.8}
                  style={[styles.contractTypeRow, active && { borderColor: ct.color }]}
                >
                  {active && (
                    <LinearGradient
                      colors={[`${ct.color}18`, `${ct.color}05`]}
                      style={StyleSheet.absoluteFill}
                      borderRadius={14}
                    />
                  )}
                  <View style={{ alignItems: "flex-end", flex: 1 }}>
                    <Text style={[styles.ctLabel, active && { color: ct.color }]}>{ct.label}</Text>
                    <Text style={styles.ctSubtitle}>{ct.subtitle}</Text>
                  </View>
                  <View style={[styles.ctIcon, { backgroundColor: active ? `${ct.color}25` : "rgba(26,51,96,0.5)" }]}>
                    <Feather name={ct.icon as any} size={18} color={active ? ct.color : "#7A94BC"} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Party 1 */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardDot, { backgroundColor: "#3B82F6" }]} />
            <Text style={styles.cardTitle}>{party1Label} — الطرف الأول</Text>
          </View>
          <F label="الاسم الكامل *" value={sellerName} onChangeText={setSellerName} placeholder="محمد أحمد الخطيب" />
          <F label="رقم الهوية" value={sellerIdNo} onChangeText={setSellerIdNo} placeholder="1234567890" keyboardType="numeric" />
          <F label="العنوان" value={sellerAddress} onChangeText={setSellerAddress} placeholder="دمشق، المزة..." />
        </View>

        {/* Party 2 */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardDot, { backgroundColor: "#C9A84C" }]} />
            <Text style={styles.cardTitle}>{party2Label} — الطرف الثاني</Text>
          </View>
          <F label="الاسم الكامل *" value={buyerName} onChangeText={setBuyerName} placeholder="خالد عمر السيد" />
          <F label="رقم الهوية" value={buyerIdNo} onChangeText={setBuyerIdNo} placeholder="0987654321" keyboardType="numeric" />
          <F label="العنوان" value={buyerAddress} onChangeText={setBuyerAddress} placeholder="حلب، شارع النيل..." />
        </View>

        {/* Property */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardDot, { backgroundColor: "#8B5CF6" }]} />
            <Text style={styles.cardTitle}>بيانات العقار</Text>
          </View>

          <Text style={styles.inputLabel}>نوع العقار</Text>
          <TouchableOpacity
            onPress={() => setShowPropertyTypes(!showPropertyTypes)}
            style={styles.selector}
            activeOpacity={0.8}
          >
            <Feather name={showPropertyTypes ? "chevron-up" : "chevron-down"} size={16} color="rgba(122,148,188,0.7)" />
            <Text style={styles.selectorText}>{propertyType}</Text>
          </TouchableOpacity>
          {showPropertyTypes && (
            <View style={styles.chipGrid}>
              {PROPERTY_TYPES_AR.map((pt) => (
                <TouchableOpacity
                  key={pt}
                  onPress={() => { setPropertyType(pt); setShowPropertyTypes(false); }}
                  activeOpacity={0.8}
                  style={[styles.chip, propertyType === pt && { borderColor: "#C9A84C", backgroundColor: "rgba(201,168,76,0.12)" }]}
                >
                  <Text style={[styles.chipText, propertyType === pt && { color: "#C9A84C" }]}>{pt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <F label="عنوان العقار *" value={propertyAddress} onChangeText={setPropertyAddress} placeholder="دمشق، حي الميدان، بناء رقم 5..." />
          <View style={{ flexDirection: "row-reverse", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <F label="المساحة (م²)" value={propertyArea} onChangeText={setPropertyArea} placeholder="120" keyboardType="numeric" />
            </View>
            <View style={{ flex: 1 }}>
              <F label="رقم السجل" value={propertyRegNo} onChangeText={setPropertyRegNo} placeholder="12345" keyboardType="numeric" />
            </View>
          </View>
        </View>

        {/* Financial */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardDot, { backgroundColor: "#10B981" }]} />
            <Text style={styles.cardTitle}>الشروط المالية</Text>
          </View>

          <Text style={styles.inputLabel}>العملة</Text>
          <View style={{ flexDirection: "row-reverse", gap: 8, marginBottom: 12 }}>
            {CURRENCIES_LABELS.map((c, idx) => (
              <TouchableOpacity
                key={c}
                onPress={() => setCurrencyIdx(idx)}
                activeOpacity={0.8}
                style={[
                  styles.currencyChip,
                  currencyIdx === idx && { borderColor: "#C9A84C", backgroundColor: "rgba(201,168,76,0.12)" },
                ]}
              >
                <Text style={[styles.currencyText, currencyIdx === idx && { color: "#C9A84C" }]}>
                  {CURRENCIES_LABELS[idx]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <F
            label={contractType === "rent" ? "مبلغ الإيجار الشهري *" : "ثمن البيع *"}
            value={price}
            onChangeText={setPrice}
            placeholder="50,000"
            keyboardType="numeric"
          />
          <F
            label="شروط الدفع"
            value={paymentTerms}
            onChangeText={setPaymentTerms}
            placeholder={contractType === "rent" ? "دفع شهري مسبق" : "دفعة أولى 30% والباقي خلال 6 أشهر"}
            multiline
          />

          {contractType === "rent" && (
            <>
              <Text style={styles.inputLabel}>مدة الإيجار</Text>
              <TouchableOpacity onPress={() => setShowRentDurations(!showRentDurations)} style={styles.selector} activeOpacity={0.8}>
                <Feather name={showRentDurations ? "chevron-up" : "chevron-down"} size={16} color="rgba(122,148,188,0.7)" />
                <Text style={styles.selectorText}>{rentDuration}</Text>
              </TouchableOpacity>
              {showRentDurations && (
                <View style={styles.chipGrid}>
                  {RENT_DURATIONS.map((rd) => (
                    <TouchableOpacity
                      key={rd}
                      onPress={() => { setRentDuration(rd); setShowRentDurations(false); }}
                      activeOpacity={0.8}
                      style={[styles.chip, rentDuration === rd && { borderColor: "#C9A84C", backgroundColor: "rgba(201,168,76,0.12)" }]}
                    >
                      <Text style={[styles.chipText, rentDuration === rd && { color: "#C9A84C" }]}>{rd}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              <F label="تاريخ بدء الإيجار" value={rentStartDate} onChangeText={setRentStartDate} placeholder="1 يناير 2025" />
            </>
          )}
        </View>

        {/* Additional */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardDot} />
            <Text style={styles.cardTitle}>شروط إضافية</Text>
          </View>
          <View style={[styles.textInputWrapper, { height: 100 }]}>
            <TextInput
              style={[styles.cardTextInput, { height: 100, textAlignVertical: "top", paddingTop: 12 }]}
              value={additionalClauses}
              onChangeText={setAdditionalClauses}
              placeholder="أضف أي شروط خاصة... (اختياري)"
              placeholderTextColor="rgba(122,148,188,0.5)"
              textAlign="right"
              multiline
            />
          </View>
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Feather name="alert-circle" size={15} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Generate button */}
        <TouchableOpacity onPress={handleGenerate} disabled={isLoading} activeOpacity={0.85}>
          <LinearGradient
            colors={isLoading ? ["#1A3360", "#1A3360"] : ["#C9A84C", "#E8D080", "#C9A84C"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.generateBtn}
          >
            {isLoading ? (
              <>
                <ActivityIndicator color="rgba(255,255,255,0.5)" size="small" />
                <Text style={[styles.generateBtnText, { color: "rgba(255,255,255,0.5)" }]}>
                  جاري صياغة العقد...
                </Text>
              </>
            ) : (
              <>
                <Feather name="zap" size={20} color="#060E1E" />
                <Text style={styles.generateBtnText}>صياغة العقد بالذكاء الاصطناعي</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Contract result */}
        {contract && (
          <View style={styles.contractResult}>
            <LinearGradient
              colors={["rgba(201,168,76,0.08)", "transparent"]}
              style={StyleSheet.absoluteFill}
              borderRadius={20}
            />
            <View style={styles.resultGoldBar} />

            <View style={styles.resultHeader}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity onPress={handleCopy} style={styles.actionBtn} activeOpacity={0.8}>
                  <LinearGradient colors={["#1B3A6B", "#142845"]} style={StyleSheet.absoluteFill} borderRadius={10} />
                  <Feather name="copy" size={15} color="#FFFFFF" />
                  <Text style={styles.actionBtnText}>نسخ</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleShare} activeOpacity={0.8} style={styles.actionBtn}>
                  <LinearGradient colors={["rgba(201,168,76,0.25)", "rgba(201,168,76,0.1)"]} style={StyleSheet.absoluteFill} borderRadius={10} />
                  <Feather name="share-2" size={15} color="#C9A84C" />
                  <Text style={[styles.actionBtnText, { color: "#C9A84C" }]}>مشاركة</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.resultTitle}>
                {CONTRACT_TYPES.find((t) => t.key === contractType)?.label}
              </Text>
            </View>

            <View style={styles.divider} />

            <Text style={styles.contractText} selectable>
              {contract}
            </Text>

            <View style={styles.legalNote}>
              <Feather name="alert-circle" size={12} color="#7A94BC" />
              <Text style={styles.legalNoteText}>
                هذا العقد للاسترشاد. يُنصح بمراجعة محامٍ مختص قبل التوقيع النهائي.
              </Text>
            </View>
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
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(139,92,246,0.08)",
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
  cardHeader: { flexDirection: "row-reverse", alignItems: "center", gap: 8, marginBottom: 16 },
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
    marginBottom: 8,
  },
  selectorText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#FFFFFF" },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: "rgba(6,14,30,0.5)",
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#7A94BC" },
  textInputWrapper: {
    backgroundColor: "rgba(6,14,30,0.8)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
  },
  cardTextInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#FFFFFF",
  },
  contractTypeRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    padding: 14,
    overflow: "hidden",
  },
  ctIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  ctLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", marginBottom: 2 },
  ctSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#7A94BC" },
  currencyChip: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "rgba(6,14,30,0.5)",
  },
  currencyText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#7A94BC" },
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
  generateBtn: {
    borderRadius: 16,
    paddingVertical: 17,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: "#C9A84C",
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  generateBtnText: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#060E1E", letterSpacing: -0.2 },
  contractResult: {
    backgroundColor: "rgba(13,30,56,0.7)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(201,168,76,0.35)",
    padding: 20,
    overflow: "hidden",
  },
  resultGoldBar: { position: "absolute", top: 0, left: 0, right: 0, height: 3, backgroundColor: "#C9A84C", opacity: 0.7 },
  resultHeader: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  resultTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#C9A84C" },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    overflow: "hidden",
  },
  actionBtnText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#FFFFFF" },
  divider: { height: 1, backgroundColor: "rgba(26,51,96,0.8)", marginVertical: 14 },
  contractText: {
    fontSize: 14,
    lineHeight: 26,
    fontFamily: "Inter_400Regular",
    color: "#E8EDF5",
    textAlign: "right",
    writingDirection: "rtl",
  },
  legalNote: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.5)",
    backgroundColor: "rgba(6,14,30,0.5)",
    padding: 12,
    marginTop: 14,
  },
  legalNoteText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: "#7A94BC", textAlign: "right", lineHeight: 18 },
});
