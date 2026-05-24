import React, { useState, useRef, useEffect, useCallback } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { fetch } from "expo/fetch";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";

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

function TypingDots({ color }: { color: string }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f + 1) % 4), 350);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={{ flexDirection: "row", gap: 4, paddingVertical: 2 }}>
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            width: 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: color,
            opacity: frame === i + 1 ? 1 : 0.3,
          }}
        />
      ))}
    </View>
  );
}

function MessageBubble({ message, colors }: { message: Message; colors: any }) {
  const isUser = message.role === "user";

  return (
    <View style={[styles.bubbleWrapper, isUser ? styles.userWrapper : styles.assistantWrapper]}>
      {!isUser && (
        <View style={styles.avatarWrapper}>
          <LinearGradient
            colors={["#C9A84C", "#E8D080"]}
            style={styles.avatarGradient}
          >
            <Feather name="cpu" size={13} color="#060E1E" />
          </LinearGradient>
        </View>
      )}

      <View style={{ maxWidth: "78%" }}>
        {message.imageUri && (
          <View style={[styles.imageWrapper, isUser ? { alignSelf: "flex-end" } : { alignSelf: "flex-start" }]}>
            <Image source={{ uri: message.imageUri }} style={styles.messageImage} resizeMode="cover" />
          </View>
        )}
        <View
          style={[
            styles.bubble,
            isUser ? styles.userBubble : [styles.assistantBubble, { borderColor: "rgba(201,168,76,0.2)" }],
          ]}
        >
          {isUser ? (
            <LinearGradient colors={["#1B3A6B", "#142845"]} style={StyleSheet.absoluteFill} borderRadius={18} />
          ) : null}
          {message.isStreaming && message.content === "" ? (
            <TypingDots color={colors.gold} />
          ) : (
            <Text
              style={[
                styles.messageText,
                { color: colors.foreground, textAlign: "right", writingDirection: "rtl" },
              ]}
            >
              {message.content}
              {message.isStreaming && message.content !== "" && (
                <Text style={{ color: colors.gold, fontWeight: "bold" }}>|</Text>
              )}
            </Text>
          )}
        </View>
      </View>

      {isUser && (
        <View style={[styles.avatarWrapper, { alignSelf: "flex-end" }]}>
          <View style={[styles.userAvatar, { backgroundColor: "#142845" }]}>
            <Feather name="user" size={13} color={colors.mutedForeground} />
          </View>
        </View>
      )}
    </View>
  );
}

export default function AIAssistantScreen() {
  const colors = useColors();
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
      if (!reader) throw new Error("No reader");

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
              if (data.done) break;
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
  const bottomPad = 75 + insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={styles.container}>
      {/* Background */}
      <LinearGradient colors={["#04090F", "#060E1E", "#0A1628"]} style={StyleSheet.absoluteFill} />
      {/* Decorative orb */}
      <View style={[styles.orb, { top: topPad + 60, right: -60 }]} />
      <View style={[styles.orbSmall, { top: topPad + 200, left: -30 }]} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <LinearGradient
          colors={["rgba(4,9,15,0.98)", "rgba(6,14,30,0.0)"]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.headerInner}>
          <View>
            <Text style={styles.headerTitle}>المساعد الذكي</Text>
            <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 5, marginTop: 2 }}>
              <View style={styles.onlineDot} />
              <Text style={styles.headerSubtitle}>خبير عقاري بالذكاء الاصطناعي</Text>
            </View>
          </View>
          <LinearGradient colors={["#C9A84C", "#E8D080"]} style={styles.headerIconWrapper}>
            <Feather name="cpu" size={20} color="#060E1E" />
          </LinearGradient>
        </View>
        <View style={styles.headerLine} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={[...messages].reverse()}
          keyExtractor={(item) => item.id}
          inverted
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20, paddingTop: 16 }}
          renderItem={({ item }) => <MessageBubble message={item} colors={colors} />}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />

        {/* Input area */}
        <View style={[styles.inputArea, { paddingBottom: bottomPad }]}>
          <View style={styles.inputAreaBg} />
          <LinearGradient
            colors={["rgba(4,9,15,0.0)", "rgba(4,9,15,1)"]}
            style={[StyleSheet.absoluteFill, { height: 30, top: -30 }]}
            pointerEvents="none"
          />

          {selectedImageUri && (
            <View style={styles.imagePreviewRow}>
              <Image source={{ uri: selectedImageUri }} style={styles.imgPreview} />
              <TouchableOpacity
                onPress={() => { setSelectedImageBase64(null); setSelectedImageUri(null); }}
                style={styles.removeImgBtn}
              >
                <Feather name="x" size={11} color="#fff" />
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
                    ? ["#1A3360", "#1A3360"]
                    : ["#C9A84C", "#E8D080"]
                }
                style={styles.sendBtn}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="rgba(255,255,255,0.5)" />
                ) : (
                  <Feather name="send" size={18} color={(!input.trim() && !selectedImageBase64) ? "#7A94BC" : "#060E1E"} />
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TextInput
              style={styles.textInput}
              value={input}
              onChangeText={setInput}
              placeholder="اسألني عن العقارات في سوريا..."
              placeholderTextColor="rgba(122,148,188,0.6)"
              multiline
              maxLength={2000}
              textAlign="right"
            />

            <TouchableOpacity onPress={pickImage} activeOpacity={0.7} style={styles.imgBtn}>
              <Feather name="image" size={20} color={selectedImageUri ? "#C9A84C" : "rgba(122,148,188,0.8)"} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060E1E" },
  orb: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(201,168,76,0.06)",
    shadowColor: "#C9A84C",
    shadowOpacity: 0.15,
    shadowRadius: 60,
    shadowOffset: { width: 0, height: 0 },
  },
  orbSmall: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(27,58,107,0.3)",
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    zIndex: 10,
  },
  headerInner: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#C9A84C",
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    textAlign: "right",
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#C9A84C",
    letterSpacing: 0.2,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#10B981",
  },
  headerLine: {
    height: 1,
    marginTop: 14,
    backgroundColor: "rgba(201,168,76,0.15)",
  },
  bubbleWrapper: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginVertical: 5,
    gap: 8,
  },
  userWrapper: { justifyContent: "flex-start" },
  assistantWrapper: { justifyContent: "flex-end" },
  avatarWrapper: { flexShrink: 0, alignSelf: "flex-end" },
  avatarGradient: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#C9A84C",
    shadowOpacity: 0.5,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  userAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  imageWrapper: { marginBottom: 4, borderRadius: 14, overflow: "hidden" },
  messageImage: { width: 200, height: 150 },
  bubble: {
    borderRadius: 20,
    padding: 13,
    paddingHorizontal: 16,
    overflow: "hidden",
    position: "relative",
  },
  userBubble: {
    borderBottomRightRadius: 5,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(27,58,107,0.6)",
  },
  assistantBubble: {
    backgroundColor: "rgba(13,30,56,0.9)",
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderLeftWidth: 2,
    borderLeftColor: "rgba(201,168,76,0.5)",
  },
  messageText: {
    fontSize: 15,
    lineHeight: 25,
    fontFamily: "Inter_400Regular",
  },
  inputArea: {
    paddingHorizontal: 16,
    paddingTop: 10,
    position: "relative",
  },
  inputAreaBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(4,9,15,0.97)",
  },
  imagePreviewRow: { marginBottom: 8, position: "relative", alignSelf: "flex-end" },
  imgPreview: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: "rgba(201,168,76,0.4)" },
  removeImgBtn: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 18,
    height: 18,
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
    backgroundColor: "rgba(13,30,56,0.8)",
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  textInput: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(26,51,96,0.8)",
    backgroundColor: "rgba(13,30,56,0.8)",
    paddingHorizontal: 18,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#FFFFFF",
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
    shadowColor: "#C9A84C",
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
});
