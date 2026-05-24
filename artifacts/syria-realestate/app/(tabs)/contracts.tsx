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

const CONTRACT_TYPES = [
  { key: "sale", label: "عقد بيع", subtitle: "نقل ملكية عقار بين طرفين", icon: "home", color: "#7AA3C4" },
  { key: "rent", label: "عقد إيجار", subtitle: "إيجار عقار بشروط محددة", icon: "key", color: "#9AB0C8" },
  { key: "preliminary", label: "بيع ابتدائي", subtitle: "اتفاقية قبل التوثيق النهائي", icon: "file-plus", color: "#B0C4D4" },
];

const PROPERTY_TYPES_AR = ["شقة سكنية", "فيلا", "محل تجاري", "أرض", "عمارة", "استديو", "مستودع", "مكتب"];
const CURRENCIES_CODE = ["USD", "SYP", "EUR"];
const CURRENCIES_LABELS = ["دولار $", "ليرة ل.س", "يورو €"];
const RENT_DURATIONS = ["سنة", "سنتان", "3 سنوات", "شهر لشهر", "6 أشهر"];

export default function ContractsScreen() {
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
  const [contractDate] = useState(new Date().toLocaleDateString("ar-SY", { day: "numeric", month: "long", year: "numeric" }));

  const party1Label = contractType === "rent" ? "المؤجر" : "البائع";
  const party2Label = contractType === "rent" ? "المستأجر" : "المشتري";

  const handleGenerate = async () => {
    if (!sellerName || !buyerName || !propertyAddress || !price) {
      setError("يرجى تعبئة: اسم الطرفين، عنوان العقار، والمبلغ"); return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true); setError(null); setContract(null);
    try {
      const res = await fetch(`https://${process.env.EXPO_PUBLIC_DOMAIN}/api/ai/contract`, {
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
      });
      const data = await res.json();
      if (data.success) { setContract(data.contract); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }
      else setError(data.error || "حدث خطأ");
    } catch { setError("تعذر الاتصال بالخادم"); }
    finally { setIsLoading(false); }
  };

  const handleCopy = () => {
    if (contract) { Clipboard.setString(contract); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); Alert.alert("تم النسخ", "تم نسخ نص العقد إلى الحافظة"); }
  };
  const handleShare = async () => {
    if (contract) await Share.share({ message: contract, title: CONTRACT_TYPES.find((t) => t.key === contractType)?.label });
  };

  const F = ({ label, value, onChangeText, placeholder, keyboardType = "default", multiline = false }: any) => (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.lbl}>{label}</Text>
      <View style={[s.inputBox, multiline && { height: 80 }]}>
        <TextInput
          style={[s.inp, multiline && { height: 80, textAlignVertical: "top", paddingTop: 12 }]}
          value={value} onChangeText={onChangeText} placeholder={placeholder}
          placeholderTextColor="rgba(107,132,160,0.45)"
          keyboardType={keyboardType} textAlign="right" multiline={multiline}
        />
      </View>
    </View>
  );

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPad = 80 + insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={s.container}>
      <LinearGradient colors={["#02050A", "#040A15", "#060E1A"]} style={StyleSheet.absoluteFill} />
      <View style={[s.orbA, { top: topPad + 60 }]} />

      {/* Header */}
      <View style={[s.header, { paddingTop: topPad + 16 }]}>
        <View style={s.headerRow}>
          <View>
            <Text style={s.headerTitle}>العقود القانونية</Text>
            <Text style={s.headerSub}>صياغة وفق القانون السوري</Text>
          </View>
          <View style={s.headerIcon}>
            <LinearGradient colors={["rgba(196,208,220,0.18)", "rgba(196,208,220,0.04)"]} style={StyleSheet.absoluteFill} borderRadius={24} />
            <View style={s.headerIconRing} />
            <Feather name="file-text" size={20} color="#C4D0DC" />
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
        {/* Contract type */}
        <View style={s.card}>
          <SectionHeader label="نوع العقد" icon="layers" />
          <View style={{ gap: 10 }}>
            {CONTRACT_TYPES.map((ct) => {
              const active = contractType === ct.key;
              return (
                <TouchableOpacity key={ct.key} onPress={() => setContractType(ct.key)} style={[s.ctRow, active && { borderColor: ct.color }]} activeOpacity={0.8}>
                  {active && <LinearGradient colors={[`${ct.color}16`, `${ct.color}05`]} style={StyleSheet.absoluteFill} borderRadius={14} />}
                  <View style={{ alignItems: "flex-end", flex: 1 }}>
                    <Text style={[s.ctLabel, active && { color: ct.color }]}>{ct.label}</Text>
                    <Text style={s.ctSub}>{ct.subtitle}</Text>
                  </View>
                  <View style={[s.ctIcon, { backgroundColor: active ? `${ct.color}20` : "rgba(21,38,64,0.6)" }]}>
                    <Feather name={ct.icon as any} size={18} color={active ? ct.color : "#3A5070"} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Party 1 */}
        <View style={s.card}>
          <SectionHeader label={`${party1Label} — الطرف الأول`} icon="user" />
          <F label="الاسم الكامل *" value={sellerName} onChangeText={setSellerName} placeholder="محمد أحمد الخطيب" />
          <F label="رقم الهوية" value={sellerIdNo} onChangeText={setSellerIdNo} placeholder="1234567890" keyboardType="numeric" />
          <F label="العنوان" value={sellerAddress} onChangeText={setSellerAddress} placeholder="دمشق، المزة..." />
        </View>

        {/* Party 2 */}
        <View style={s.card}>
          <SectionHeader label={`${party2Label} — الطرف الثاني`} icon="user-check" />
          <F label="الاسم الكامل *" value={buyerName} onChangeText={setBuyerName} placeholder="خالد عمر السيد" />
          <F label="رقم الهوية" value={buyerIdNo} onChangeText={setBuyerIdNo} placeholder="0987654321" keyboardType="numeric" />
          <F label="العنوان" value={buyerAddress} onChangeText={setBuyerAddress} placeholder="حلب، شارع النيل..." />
        </View>

        {/* Property */}
        <View style={s.card}>
          <SectionHeader label="بيانات العقار" icon="home" />
          <Text style={s.lbl}>نوع العقار</Text>
          <TouchableOpacity onPress={() => setShowPropertyTypes(!showPropertyTypes)} style={s.selector} activeOpacity={0.8}>
            <Feather name={showPropertyTypes ? "chevron-up" : "chevron-down"} size={15} color="#6B84A0" />
            <Text style={s.selectorText}>{propertyType}</Text>
          </TouchableOpacity>
          {showPropertyTypes && (
            <View style={[s.chipGrid, { marginBottom: 12 }]}>
              {PROPERTY_TYPES_AR.map((pt) => (
                <TouchableOpacity key={pt} onPress={() => { setPropertyType(pt); setShowPropertyTypes(false); }} style={[s.chip, propertyType === pt && s.chipActive]}>
                  <Text style={[s.chipText, propertyType === pt && s.chipTextActive]}>{pt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <F label="عنوان العقار *" value={propertyAddress} onChangeText={setPropertyAddress} placeholder="دمشق، حي الميدان، بناء رقم 5..." />
          <View style={{ flexDirection: "row-reverse", gap: 10 }}>
            <View style={{ flex: 1 }}><F label="المساحة (م²)" value={propertyArea} onChangeText={setPropertyArea} placeholder="120" keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><F label="رقم السجل" value={propertyRegNo} onChangeText={setPropertyRegNo} placeholder="12345" keyboardType="numeric" /></View>
          </View>
        </View>

        {/* Financial */}
        <View style={s.card}>
          <SectionHeader label="الشروط المالية" icon="dollar-sign" />
          <Text style={s.lbl}>العملة</Text>
          <View style={{ flexDirection: "row-reverse", gap: 8, marginBottom: 14 }}>
            {CURRENCIES_LABELS.map((c, idx) => (
              <TouchableOpacity key={c} onPress={() => setCurrencyIdx(idx)} style={[s.currChip, currencyIdx === idx && s.currChipActive]}>
                <Text style={[s.chipText, currencyIdx === idx && s.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <F label={contractType === "rent" ? "مبلغ الإيجار الشهري *" : "ثمن البيع *"} value={price} onChangeText={setPrice} placeholder="50,000" keyboardType="numeric" />
          <F label="شروط الدفع" value={paymentTerms} onChangeText={setPaymentTerms} placeholder={contractType === "rent" ? "دفع شهري مسبق" : "دفعة 30% والباقي 6 أشهر"} multiline />
          {contractType === "rent" && (
            <>
              <Text style={s.lbl}>مدة الإيجار</Text>
              <TouchableOpacity onPress={() => setShowRentDurations(!showRentDurations)} style={s.selector} activeOpacity={0.8}>
                <Feather name={showRentDurations ? "chevron-up" : "chevron-down"} size={15} color="#6B84A0" />
                <Text style={s.selectorText}>{rentDuration}</Text>
              </TouchableOpacity>
              {showRentDurations && (
                <View style={[s.chipGrid, { marginBottom: 12 }]}>
                  {RENT_DURATIONS.map((rd) => (
                    <TouchableOpacity key={rd} onPress={() => { setRentDuration(rd); setShowRentDurations(false); }} style={[s.chip, rentDuration === rd && s.chipActive]}>
                      <Text style={[s.chipText, rentDuration === rd && s.chipTextActive]}>{rd}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              <F label="تاريخ بدء الإيجار" value={rentStartDate} onChangeText={setRentStartDate} placeholder="1 يناير 2025" />
            </>
          )}
        </View>

        {/* Additional */}
        <View style={s.card}>
          <SectionHeader label="شروط إضافية" icon="plus-circle" />
          <View style={[s.inputBox, { height: 100 }]}>
            <TextInput style={[s.inp, { height: 100, textAlignVertical: "top", paddingTop: 12 }]} value={additionalClauses} onChangeText={setAdditionalClauses} placeholder="أضف أي شروط خاصة... (اختياري)" placeholderTextColor="rgba(107,132,160,0.45)" textAlign="right" multiline />
          </View>
        </View>

        {error && (
          <View style={s.errBox}>
            <Feather name="alert-circle" size={14} color="#EF4444" />
            <Text style={s.errText}>{error}</Text>
          </View>
        )}

        <TouchableOpacity onPress={handleGenerate} disabled={isLoading} activeOpacity={0.85}>
          <LinearGradient
            colors={isLoading ? ["rgba(21,38,64,0.8)", "rgba(15,30,53,0.8)"] : ["#6B84A0", "#94A8BE", "#C4D0DC"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={s.actionBtn}
          >
            {isLoading ? (
              <><ActivityIndicator color="rgba(255,255,255,0.4)" size="small" /><Text style={[s.actionBtnText, { color: "rgba(255,255,255,0.4)" }]}>جاري صياغة العقد...</Text></>
            ) : (
              <><Feather name="zap" size={19} color="#02050A" /><Text style={s.actionBtnText}>صياغة العقد بالذكاء الاصطناعي</Text></>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {contract && (
          <View style={s.resultCard}>
            <LinearGradient colors={["rgba(196,208,220,0.07)", "transparent"]} style={StyleSheet.absoluteFill} borderRadius={20} />
            <View style={s.resultTopBar} />
            <View style={s.resultHeader}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity onPress={handleCopy} style={s.actBtn} activeOpacity={0.8}>
                  <LinearGradient colors={["rgba(21,38,64,0.9)", "rgba(15,30,53,0.9)"]} style={StyleSheet.absoluteFill} borderRadius={10} />
                  <Feather name="copy" size={14} color="#C4D0DC" />
                  <Text style={s.actBtnText}>نسخ</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleShare} style={s.actBtn} activeOpacity={0.8}>
                  <LinearGradient colors={["rgba(196,208,220,0.18)", "rgba(196,208,220,0.07)"]} style={StyleSheet.absoluteFill} borderRadius={10} />
                  <Feather name="share-2" size={14} color="#E8EEF5" />
                  <Text style={[s.actBtnText, { color: "#E8EEF5" }]}>مشاركة</Text>
                </TouchableOpacity>
              </View>
              <Text style={s.resultTitle}>{CONTRACT_TYPES.find((t) => t.key === contractType)?.label}</Text>
            </View>
            <View style={s.divider} />
            <Text style={s.contractText} selectable>{contract}</Text>
            <View style={s.legalNote}>
              <Feather name="alert-circle" size={11} color="#6B84A0" />
              <Text style={s.legalNoteText}>هذا العقد للاسترشاد. يُنصح بمراجعة محامٍ مختص قبل التوقيع النهائي.</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function SectionHeader({ label, icon }: { label: string; icon: string }) {
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 10, marginBottom: 16 }}>
      <View style={{ width: 3, height: 20, borderRadius: 2, backgroundColor: "#8A9BB0" }} />
      <Feather name={icon as any} size={14} color="#8A9BB0" />
      <Text style={s.cardTitle}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#02050A" },
  orbA: { position: "absolute", right: -60, width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(36,62,90,0.22)" },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  headerIcon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  headerIconRing: { position: "absolute", width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: "rgba(196,208,220,0.18)" },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFFFFF", textAlign: "right", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#6B84A0", marginTop: 3, textAlign: "right" },
  headerLine: { height: 1, marginTop: 14, backgroundColor: "rgba(196,208,220,0.1)" },
  card: { backgroundColor: "rgba(11,24,40,0.7)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", padding: 18, overflow: "hidden" },
  cardTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#E8EEF5" },
  lbl: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#6B84A0", textAlign: "right", marginBottom: 7, letterSpacing: 0.2 },
  inputBox: { backgroundColor: "rgba(4,8,15,0.85)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)" },
  inp: { paddingHorizontal: 15, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular", color: "#E8EEF5" },
  selector: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(4,8,15,0.85)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", paddingHorizontal: 16, paddingVertical: 13, marginBottom: 8 },
  selectorText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#E8EEF5" },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  chip: { borderRadius: 20, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", paddingHorizontal: 12, paddingVertical: 7, backgroundColor: "rgba(4,8,15,0.5)" },
  chipActive: { borderColor: "rgba(196,208,220,0.4)", backgroundColor: "rgba(196,208,220,0.1)" },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#3A5070" },
  chipTextActive: { color: "#C4D0DC" },
  ctRow: { flexDirection: "row-reverse", alignItems: "center", gap: 12, borderRadius: 14, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", padding: 14, overflow: "hidden" },
  ctIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  ctLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#8A9BB0", marginBottom: 2 },
  ctSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#3A5070" },
  currChip: { flex: 1, borderRadius: 10, borderWidth: 1, borderColor: "rgba(21,38,64,0.9)", paddingVertical: 10, alignItems: "center", backgroundColor: "rgba(4,8,15,0.5)" },
  currChipActive: { borderColor: "rgba(196,208,220,0.4)", backgroundColor: "rgba(196,208,220,0.1)" },
  errBox: { flexDirection: "row-reverse", alignItems: "center", gap: 8, borderRadius: 12, borderWidth: 1, borderColor: "rgba(239,68,68,0.3)", backgroundColor: "rgba(239,68,68,0.07)", padding: 12 },
  errText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#EF4444", flex: 1, textAlign: "right" },
  actionBtn: { borderRadius: 16, paddingVertical: 17, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", gap: 10, shadowColor: "#C4D0DC", shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  actionBtnText: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#02050A", letterSpacing: -0.2 },
  resultCard: { backgroundColor: "rgba(11,24,40,0.75)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(196,208,220,0.22)", padding: 20, overflow: "hidden" },
  resultTopBar: { position: "absolute", top: 0, left: 0, right: 0, height: 2, backgroundColor: "rgba(196,208,220,0.5)" },
  resultHeader: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  resultTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#C4D0DC" },
  actBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, overflow: "hidden" },
  actBtnText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#C4D0DC" },
  divider: { height: 1, backgroundColor: "rgba(21,38,64,0.9)", marginVertical: 14 },
  contractText: { fontSize: 14, lineHeight: 26, fontFamily: "Inter_400Regular", color: "#D0DCE8", textAlign: "right", writingDirection: "rtl" },
  legalNote: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 7, borderRadius: 10, borderWidth: 1, borderColor: "rgba(21,38,64,0.6)", backgroundColor: "rgba(4,8,15,0.5)", padding: 11, marginTop: 14 },
  legalNoteText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: "#6B84A0", textAlign: "right", lineHeight: 18 },
});
