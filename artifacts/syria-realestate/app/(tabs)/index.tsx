import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { fetch } from "expo/fetch";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";

const { width: SW } = Dimensions.get("window");

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUri?: string;
  isStreaming?: boolean;
  timestamp: Date;
}

const INITIAL_MESSAGE: Message = {
  id: "init",
  role: "assistant",
  content:
    "مرحباً! أنا مساعدك الذكي في سوق العقارات السوري.\n\nيمكنني مساعدتك في:\n• تحليل أسعار العقارات وتقييمها\n• الإجابة على استفساراتك العقارية\n• نصائح الاستثمار في سوريا\n• معلومات حول الإجراءات القانونية\n• تحليل صور العقارات\n\nكيف يمكنني مساعدتك اليوم؟",
  timestamp: new Date(),
};

function TypingDots() {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f + 1) % 4), 380);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={{ flexDirection: "row", gap: 5, paddingVertical: 4 }}>
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            width: 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: "#C4D0DC",
            opacity: frame === i + 1 ? 1 : 0.25,
          }}
        />
      ))}
    </View>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.bubbleRow, isUser ? styles.userRow : styles.assistantRow]}>
      {!isUser && (
        <View style={styles.aiAvatarWrap}>
          <LinearGradient colors={["#2A3D52", "#1A2D40"]} style={styles.aiAvatar}>
            <View style={styles.aiAvatarRing} />
            <Feather name="cpu" size={13} color="#C4D0DC" />
          </LinearGradient>
        </View>
      )}
      <View style={{ maxWidth: "78%" }}>
        {message.imageUri && (
          <Image
            source={{ uri: message.imageUri }}
            style={[styles.msgImage, isUser ? { alignSelf: "flex-end" } : { alignSelf: "flex-start" }]}
            resizeMode="cover"
          />
        )}
        <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
          {isUser ? (
            <LinearGradient
              colors={["rgba(36,62,90,0.9)", "rgba(20,42,64,0.95)"]}
              style={StyleSheet.absoluteFill}
              borderRadius={20}
            />
          ) : null}
          {message.isStreaming && message.content === "" ? (
            <TypingDots />
          ) : (
            <Text style={styles.bubbleText}>
              {message.content}
              {message.isStreaming && message.content !== "" && (
                <Text style={{ color: "#C4D0DC", fontWeight: "bold" }}>▋</Text>
              )}
            </Text>
          )}
        </View>
      </View>
      {isUser && (
        <View style={styles.userAvatarWrap}>
          <LinearGradient colors={["#152640", "#0F1E35"]} style={styles.userAvatar}>
            <Feather name="user" size={13} color="#6B84A0" />
          </LinearGradient>
        </View>
      )}
    </View>
  );
}

export default function AIAssistantScreen() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
        base64: true,
      });
      if (!result.canceled && result.assets[0]) {
        setSelectedImageBase64(result.assets[0].base64 || null);
        setSelectedImageUri(result.assets[0].uri);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  const sendMessage = useCallback(async () => {
    if (!input.trim() && !selectedImageBase64) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Keyboard.dismiss();
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      imageUri: selectedImageUri || undefined,
      timestamp: new Date(),
    };
    const history = messages.filter((m) => !m.isStreaming).slice(-12).map((m) => ({ role: m.role, content: m.content }));
    const capturedInput = input.trim();
    const capturedImageBase64 = selectedImageBase64;
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSelectedImageBase64(null);
    setSelectedImageUri(null);
    setIsLoading(true);
    const assistantId = (Date.now() + 1).toString();
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", isStreaming: true, timestamp: new Date() },
    ]);
    try {
      const response = await fetch(
        `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/ai/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: capturedInput, imageBase64: capturedImageBase64, history }),
        }
      );
      const reader = response.body?.getReader();
      if (!reader) throw new Error();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullContent = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                fullContent += data.content;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: fullContent } : m))
                );
              }
              if (data.error) {
                fullContent = data.error;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: fullContent, isStreaming: false } : m))
                );
              }
            } catch {}
          }
        }
      }
      setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, isStreaming: false } : m)));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: "تعذر الاتصال. تأكد من الإنترنت وحاول مرة أخرى.", isStreaming: false }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [input, selectedImageBase64, selectedImageUri, messages]);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPad = 72 + insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={styles.container}>
      {/* Deep layered background */}
      <LinearGradient colors={["#02050A", "#040A15", "#060E1A", "#08121F"]} style={StyleSheet.absoluteFill} />

      {/* Atmospheric orbs */}
      <View style={[styles.orb1, { top: topPad - 30 }]} />
      <View style={[styles.orb2, { top: topPad + 100 }]} />
      <View style={[styles.orb3, { top: topPad + 300 }]} />

      {/* Hero header */}
      <View style={[styles.heroSection, { paddingTop: topPad + 12 }]}>
        {/* Decorative mesh lines */}
        <View style={styles.meshLine1} />
        <View style={styles.meshLine2} />

        {/* Central orb decoration */}
        <View style={styles.heroOrbOuter}>
          <View style={styles.heroOrbMid}>
            <View style={styles.heroOrbInner}>
              <LinearGradient
                colors={["rgba(196,208,220,0.3)", "rgba(196,208,220,0.08)"]}
                style={styles.heroOrbCore}
              >
                <Feather name="cpu" size={26} color="#E8EEF5" />
              </LinearGradient>
            </View>
          </View>
        </View>

        <Text style={styles.heroTitle}>المساعد الذكي</Text>
        <View style={styles.heroBadge}>
          <View style={styles.heroOnline} />
          <Text style={styles.heroBadgeText}>خبير عقاري · مدعوم بالذكاء الاصطناعي</Text>
        </View>

        {/* Silver divider */}
        <View style={styles.heroDivider}>
          <View style={styles.heroDividerLine} />
          <Feather name="home" size={12} color="rgba(196,208,220,0.35)" style={{ marginHorizontal: 10 }} />
          <View style={styles.heroDividerLine} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <FlatList
          ref={flatListRef}
          data={[...messages].reverse()}
          keyExtractor={(item) => item.id}
          inverted
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16, paddingTop: 12 }}
          renderItem={({ item }) => <MessageBubble message={item} />}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />

        {/* Input bar */}
        <View style={[styles.inputArea, { paddingBottom: bottomPad }]}>
          <LinearGradient
            colors={["rgba(2,5,10,0)", "rgba(2,5,10,0.98)", "rgba(2,5,10,1)"]}
            style={styles.inputFade}
            pointerEvents="none"
          />
          {selectedImageUri && (
            <View style={styles.imgPreviewRow}>
              <Image source={{ uri: selectedImageUri }} style={styles.imgPreview} />
              <TouchableOpacity
                onPress={() => { setSelectedImageBase64(null); setSelectedImageUri(null); }}
                style={styles.removeImgBtn}
              >
                <Feather name="x" size={10} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.inputRow}>
            <TouchableOpacity
              onPress={sendMessage}
              disabled={isLoading || (!input.trim() && !selectedImageBase64)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={
                  isLoading || (!input.trim() && !selectedImageBase64)
                    ? ["rgba(21,38,64,0.8)", "rgba(15,30,53,0.8)"]
                    : ["#8A9BB0", "#C4D0DC", "#E8EEF5"]
                }
                style={styles.sendBtn}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="rgba(255,255,255,0.35)" />
                ) : (
                  <Feather
                    name="send"
                    size={17}
                    color={(!input.trim() && !selectedImageBase64) ? "#3A5070" : "#04080F"}
                  />
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TextInput
              style={styles.textInput}
              value={input}
              onChangeText={setInput}
              placeholder="اسألني عن العقارات في سوريا..."
              placeholderTextColor="rgba(107,132,160,0.5)"
              multiline
              maxLength={2000}
              textAlign="right"
            />

            <TouchableOpacity onPress={pickImage} activeOpacity={0.7} style={styles.imgBtn}>
              <Feather
                name="image"
                size={19}
                color={selectedImageUri ? "#C4D0DC" : "rgba(107,132,160,0.7)"}
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#02050A" },

  orb1: {
    position: "absolute",
    right: -100,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(36,62,90,0.35)",
  },
  orb2: {
    position: "absolute",
    left: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(20,38,64,0.4)",
  },
  orb3: {
    position: "absolute",
    right: 20,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(15,32,53,0.3)",
  },

  heroSection: {
    alignItems: "center",
    paddingBottom: 20,
    paddingHorizontal: 24,
    position: "relative",
    overflow: "hidden",
  },
  meshLine1: {
    position: "absolute",
    top: 60,
    left: -SW * 0.3,
    width: SW * 1.6,
    height: 1,
    backgroundColor: "rgba(196,208,220,0.07)",
    transform: [{ rotate: "-12deg" }],
  },
  meshLine2: {
    position: "absolute",
    top: 80,
    left: -SW * 0.3,
    width: SW * 1.6,
    height: 1,
    backgroundColor: "rgba(196,208,220,0.05)",
    transform: [{ rotate: "8deg" }],
  },

  heroOrbOuter: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1,
    borderColor: "rgba(196,208,220,0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    shadowColor: "#C4D0DC",
    shadowOpacity: 0.2,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
  },
  heroOrbMid: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 1,
    borderColor: "rgba(196,208,220,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroOrbInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(196,208,220,0.3)",
    overflow: "hidden",
  },
  heroOrbCore: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  heroTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  heroBadge: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(196,208,220,0.07)",
    borderWidth: 1,
    borderColor: "rgba(196,208,220,0.14)",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 18,
  },
  heroOnline: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: "#10B981" },
  heroBadgeText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#94A8BE", letterSpacing: 0.2 },
  heroDivider: { flexDirection: "row", alignItems: "center", width: "100%" },
  heroDividerLine: { flex: 1, height: 1, backgroundColor: "rgba(196,208,220,0.1)" },

  bubbleRow: { flexDirection: "row", alignItems: "flex-end", marginVertical: 5, gap: 8 },
  userRow: { justifyContent: "flex-start" },
  assistantRow: { justifyContent: "flex-end" },

  aiAvatarWrap: { flexShrink: 0, alignSelf: "flex-end" },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    borderWidth: 1,
    borderColor: "rgba(196,208,220,0.25)",
    shadowColor: "#C4D0DC",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  aiAvatarRing: {
    position: "absolute",
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(196,208,220,0.15)",
  },
  userAvatarWrap: { flexShrink: 0, alignSelf: "flex-end" },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(21,38,64,0.8)",
  },

  msgImage: { width: 200, height: 150, borderRadius: 14, marginBottom: 5 },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    overflow: "hidden",
    position: "relative",
  },
  userBubble: {
    borderBottomRightRadius: 5,
    borderWidth: 1,
    borderColor: "rgba(36,62,90,0.7)",
  },
  aiBubble: {
    backgroundColor: "rgba(11,24,40,0.92)",
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: "rgba(196,208,220,0.14)",
    borderLeftWidth: 2,
    borderLeftColor: "rgba(196,208,220,0.4)",
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 25,
    fontFamily: "Inter_400Regular",
    color: "#E8EEF5",
    textAlign: "right",
    writingDirection: "rtl",
  },

  inputArea: {
    paddingHorizontal: 14,
    paddingTop: 8,
    position: "relative",
    backgroundColor: "rgba(2,5,10,0.98)",
  },
  inputFade: {
    position: "absolute",
    top: -40,
    left: 0,
    right: 0,
    height: 40,
    pointerEvents: "none" as any,
  },
  imgPreviewRow: { marginBottom: 8, alignSelf: "flex-end", position: "relative" },
  imgPreview: { width: 58, height: 58, borderRadius: 10, borderWidth: 1, borderColor: "rgba(196,208,220,0.25)" },
  removeImgBtn: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
  },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  imgBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(11,24,40,0.9)",
    borderWidth: 1,
    borderColor: "rgba(21,38,64,0.8)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  textInput: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(21,38,64,0.9)",
    backgroundColor: "rgba(11,24,40,0.9)",
    paddingHorizontal: 18,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#E8EEF5",
    maxHeight: 120,
    minHeight: 44,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    shadowColor: "#C4D0DC",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
});
