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
  { key: "sale", label: "عقد بيع", icon: "home", desc: "نقل ملكية عقار بين طرفين" },
  { key: "rent", label: "عقد إيجار", icon: "key", desc: "إيجار عقار بشروط محددة" },
  { key: "preliminary", label: "بيع ابتدائي", icon: "file-plus", desc: "اتفاقية بيع قبل التوثيق النهائي" },
];

const CURRENCIES = ["دولار أمريكي ($)", "ليرة سورية (ل.س)", "يورو (€)"];
const CURRENCIES_CODE = ["USD", "SYP", "EUR"];

const PROPERTY_TYPES_AR = [
  "شقة سكنية", "فيلا", "محل تجاري", "أرض", "عمارة", "استديو", "مستودع", "مكتب",
];

const RENT_DURATIONS = [
  "سنة واحدة", "سنتان", "3 سنوات", "شهر لشهر", "6 أشهر",
];

export default function ContractsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [contractType, setContractType] = useState("sale");
  const [step, setStep] = useState(0);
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
  const [rentDuration, setRentDuration] = useState("سنة واحدة");
  const [rentStartDate, setRentStartDate] = useState("");
  const [additionalClauses, setAdditionalClauses] = useState("");
  const [showPropertyTypes, setShowPropertyTypes] = useState(false);
  const [showRentDurations, setShowRentDurations] = useState(false);
  const [contractDate] = useState(
    new Date().toLocaleDateString("ar-SY", { day: "numeric", month: "long", year: "numeric" })
  );

  const isSeller = contractType === "sale" || contractType === "preliminary";
  const party1Label = contractType === "rent" ? "المؤجر" : "البائع";
  const party2Label = contractType === "rent" ? "المستأجر" : "المشتري";

  const handleGenerate = async () => {
    if (!sellerName || !buyerName || !propertyAddress || !price) {
      setError("يرجى تعبئة جميع الحقول الأساسية");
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
            contractType,
            sellerName, sellerIdNo, sellerAddress,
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
        setError(data.error || "حدث خطأ في إنشاء العقد");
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
      await Share.share({ message: contract, title: `${CONTRACT_TYPES.find(t => t.key === contractType)?.label}` });
    }
  };

  const InputField = ({
    label, value, onChangeText, placeholder, keyboardType = "default", multiline = false,
  }: {
    label: string; value: string; onChangeText: (v: string) => void;
    placeholder: string; keyboardType?: any; multiline?: boolean;
  }) => (
    <View style={{ marginBottom: 12 }}>
      <Text style={[styles.label, { color: colors.mutedForeground }]}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border },
          multiline && { height: 80, textAlignVertical: "top", paddingTop: 12 },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        keyboardType={keyboardType}
        textAlign="right"
        multiline={multiline}
      />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.navyDark, colors.background]}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}
      >
        <View style={styles.headerContent}>
          <View style={[styles.headerIcon, { backgroundColor: colors.primary + "30", borderColor: colors.primary + "50" }]}>
            <Feather name="file-text" size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>العقود القانونية</Text>
            <Text style={[styles.headerSubtitle, { color: colors.gold }]}>
              صياغة وفق القانون السوري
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
        {/* Contract type */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>نوع العقد</Text>
          {CONTRACT_TYPES.map((ct) => (
            <TouchableOpacity
              key={ct.key}
              onPress={() => setContractType(ct.key)}
              style={[
                styles.contractTypeRow,
                { borderColor: contractType === ct.key ? colors.primary : colors.border },
                contractType === ct.key && { backgroundColor: colors.primary + "15" },
              ]}
            >
              <View style={{ alignItems: "flex-end" }}>
                <Text style={[styles.contractTypeLabel, { color: contractType === ct.key ? colors.primary : colors.foreground }]}>
                  {ct.label}
                </Text>
                <Text style={[styles.contractTypeDesc, { color: colors.mutedForeground }]}>
                  {ct.desc}
                </Text>
              </View>
              <View style={[
                styles.contractTypeIcon,
                { backgroundColor: contractType === ct.key ? colors.primary + "20" : colors.muted }
              ]}>
                <Feather name={ct.icon as any} size={18} color={contractType === ct.key ? colors.primary : colors.mutedForeground} />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Party 1 (Seller/Landlord) */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.partyHeader}>
            <View style={[styles.partyBadge, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.partyBadgeText, { color: colors.foreground }]}>الطرف الأول</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>
              {party1Label}
            </Text>
          </View>
          <InputField label="الاسم الكامل *" value={sellerName} onChangeText={setSellerName} placeholder="محمد أحمد الخطيب" />
          <InputField label="رقم الهوية / الإقامة" value={sellerIdNo} onChangeText={setSellerIdNo} placeholder="1234567890" keyboardType="numeric" />
          <InputField label="العنوان" value={sellerAddress} onChangeText={setSellerAddress} placeholder="دمشق، حي المزة..." />
        </View>

        {/* Party 2 (Buyer/Tenant) */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.partyHeader}>
            <View style={[styles.partyBadge, { backgroundColor: colors.gold + "30" }]}>
              <Text style={[styles.partyBadgeText, { color: colors.gold }]}>الطرف الثاني</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>
              {party2Label}
            </Text>
          </View>
          <InputField label="الاسم الكامل *" value={buyerName} onChangeText={setBuyerName} placeholder="خالد عمر السيد" />
          <InputField label="رقم الهوية / الإقامة" value={buyerIdNo} onChangeText={setBuyerIdNo} placeholder="0987654321" keyboardType="numeric" />
          <InputField label="العنوان" value={buyerAddress} onChangeText={setBuyerAddress} placeholder="حلب، شارع النيل..." />
        </View>

        {/* Property info */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>بيانات العقار</Text>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>نوع العقار</Text>
          <TouchableOpacity
            onPress={() => setShowPropertyTypes(!showPropertyTypes)}
            style={[styles.selector, { backgroundColor: colors.input, borderColor: colors.border }]}
          >
            <Feather name={showPropertyTypes ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
            <Text style={[styles.selectorText, { color: colors.foreground }]}>{propertyType}</Text>
          </TouchableOpacity>
          {showPropertyTypes && (
            <View style={styles.dropdownGrid}>
              {PROPERTY_TYPES_AR.map((pt) => (
                <TouchableOpacity
                  key={pt}
                  onPress={() => { setPropertyType(pt); setShowPropertyTypes(false); }}
                  style={[
                    styles.dropdownChip,
                    { borderColor: propertyType === pt ? colors.primary : colors.border },
                    propertyType === pt && { backgroundColor: colors.primary + "15" },
                  ]}
                >
                  <Text style={[styles.dropdownChipText, { color: propertyType === pt ? colors.primary : colors.mutedForeground }]}>
                    {pt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <InputField label="عنوان العقار *" value={propertyAddress} onChangeText={setPropertyAddress} placeholder="دمشق، حي الميدان، بناء 5..." />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField label="المساحة (م²)" value={propertyArea} onChangeText={setPropertyArea} placeholder="120" keyboardType="numeric" />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="رقم السجل العقاري" value={propertyRegNo} onChangeText={setPropertyRegNo} placeholder="12345" keyboardType="numeric" />
            </View>
          </View>
        </View>

        {/* Financial terms */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>الشروط المالية</Text>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>العملة</Text>
          <View style={styles.currencyRow}>
            {CURRENCIES.map((c, idx) => (
              <TouchableOpacity
                key={c}
                onPress={() => setCurrencyIdx(idx)}
                style={[
                  styles.currencyChip,
                  { borderColor: currencyIdx === idx ? colors.primary : colors.border },
                  currencyIdx === idx && { backgroundColor: colors.primary + "15" },
                ]}
              >
                <Text style={[styles.currencyText, { color: currencyIdx === idx ? colors.primary : colors.mutedForeground }]}>
                  {CURRENCIES_CODE[idx]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <InputField
            label={contractType === "rent" ? "مبلغ الإيجار الشهري *" : "ثمن البيع *"}
            value={price}
            onChangeText={setPrice}
            placeholder="50,000"
            keyboardType="numeric"
          />
          <InputField
            label="شروط وطريقة الدفع"
            value={paymentTerms}
            onChangeText={setPaymentTerms}
            placeholder={contractType === "rent" ? "دفع شهري مسبق" : "دفعة أولى 30% والباقي خلال 6 أشهر"}
            multiline
          />

          {contractType === "rent" && (
            <>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>مدة الإيجار</Text>
              <TouchableOpacity
                onPress={() => setShowRentDurations(!showRentDurations)}
                style={[styles.selector, { backgroundColor: colors.input, borderColor: colors.border }]}
              >
                <Feather name={showRentDurations ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
                <Text style={[styles.selectorText, { color: colors.foreground }]}>{rentDuration}</Text>
              </TouchableOpacity>
              {showRentDurations && (
                <View style={styles.dropdownGrid}>
                  {RENT_DURATIONS.map((rd) => (
                    <TouchableOpacity
                      key={rd}
                      onPress={() => { setRentDuration(rd); setShowRentDurations(false); }}
                      style={[
                        styles.dropdownChip,
                        { borderColor: rentDuration === rd ? colors.primary : colors.border },
                        rentDuration === rd && { backgroundColor: colors.primary + "15" },
                      ]}
                    >
                      <Text style={[styles.dropdownChipText, { color: rentDuration === rd ? colors.primary : colors.mutedForeground }]}>
                        {rd}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              <InputField label="تاريخ بدء الإيجار" value={rentStartDate} onChangeText={setRentStartDate} placeholder="1 يناير 2025" />
            </>
          )}
        </View>

        {/* Additional clauses */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>شروط إضافية</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.input, color: colors.foreground,
                borderColor: colors.border, height: 100, textAlignVertical: "top", paddingTop: 12
              }
            ]}
            value={additionalClauses}
            onChangeText={setAdditionalClauses}
            placeholder="أضف أي شروط خاصة... (اختياري)"
            placeholderTextColor={colors.mutedForeground}
            textAlign="right"
            multiline
          />
        </View>

        {error && (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + "20", borderColor: colors.destructive }]}>
            <Feather name="alert-circle" size={16} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          onPress={handleGenerate}
          disabled={isLoading}
          style={[styles.generateButton, { backgroundColor: colors.primary, opacity: isLoading ? 0.7 : 1 }]}
        >
          {isLoading ? (
            <>
              <ActivityIndicator color={colors.primaryForeground} />
              <Text style={[styles.generateButtonText, { color: colors.primaryForeground }]}>
                جاري صياغة العقد...
              </Text>
            </>
          ) : (
            <>
              <Feather name="zap" size={20} color={colors.primaryForeground} />
              <Text style={[styles.generateButtonText, { color: colors.primaryForeground }]}>
                صياغة العقد بالذكاء الاصطناعي
              </Text>
            </>
          )}
        </TouchableOpacity>

        {contract && (
          <View style={[styles.contractResult, { backgroundColor: colors.card, borderColor: colors.gold }]}>
            <View style={styles.contractResultHeader}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  onPress={handleCopy}
                  style={[styles.actionBtn, { backgroundColor: colors.secondary }]}
                >
                  <Feather name="copy" size={16} color={colors.foreground} />
                  <Text style={[styles.actionBtnText, { color: colors.foreground }]}>نسخ</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleShare}
                  style={[styles.actionBtn, { backgroundColor: colors.primary + "30" }]}
                >
                  <Feather name="share-2" size={16} color={colors.primary} />
                  <Text style={[styles.actionBtnText, { color: colors.primary }]}>مشاركة</Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.contractResultTitle, { color: colors.gold }]}>
                {CONTRACT_TYPES.find((t) => t.key === contractType)?.label}
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Text
              style={[styles.contractText, { color: colors.foreground }]}
              selectable
            >
              {contract}
            </Text>

            <View style={[styles.legalNote, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Feather name="info" size={13} color={colors.mutedForeground} />
              <Text style={[styles.legalNoteText, { color: colors.mutedForeground }]}>
                هذا العقد للاسترشاد فقط. يُنصح بمراجعة محامٍ مختص قبل التوقيع.
              </Text>
            </View>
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
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", textAlign: "right", marginBottom: 14 },
  label: { fontSize: 13, fontFamily: "Inter_500Medium", textAlign: "right", marginBottom: 6 },
  input: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  row: { flexDirection: "row-reverse", gap: 12 },
  contractTypeRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 8 },
  contractTypeIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  contractTypeLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  contractTypeDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  partyHeader: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  partyBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  partyBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  selector: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 8 },
  selectorText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  dropdownGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  dropdownChip: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  dropdownChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  currencyRow: { flexDirection: "row-reverse", gap: 8, marginBottom: 12 },
  currencyChip: { flex: 1, borderRadius: 10, borderWidth: 1, paddingVertical: 10, alignItems: "center" },
  currencyText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  errorBox: { flexDirection: "row-reverse", alignItems: "center", gap: 8, borderRadius: 10, borderWidth: 1, padding: 12 },
  errorText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1, textAlign: "right" },
  generateButton: { borderRadius: 14, paddingVertical: 16, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 10 },
  generateButtonText: { fontSize: 17, fontFamily: "Inter_700Bold" },
  contractResult: { borderRadius: 16, borderWidth: 2, padding: 20 },
  contractResultHeader: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  contractResultTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  actionBtnText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  divider: { height: 1, marginVertical: 14 },
  contractText: { fontSize: 14, lineHeight: 26, fontFamily: "Inter_400Regular", textAlign: "right", writingDirection: "rtl" },
  legalNote: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 8, borderRadius: 10, borderWidth: 1, padding: 12, marginTop: 14 },
  legalNoteText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right", lineHeight: 18 },
});
