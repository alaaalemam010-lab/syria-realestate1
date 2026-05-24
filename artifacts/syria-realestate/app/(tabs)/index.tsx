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
    "مرحباً! أنا مساعدك الذكي في سوق العقارات السوري.\n\nيمكنني مساعدتك في:\n• تحليل أسعار العقارات وتقييمها\n• الإجابة على استفساراتك العقارية\n• نصائح الاستثمار العقاري في سوريا\n• معلومات حول الإجراءات القانونية\n• تحليل صور العقارات\n\nكيف يمكنني مساعدتك؟",
  timestamp: new Date(),
};

function TypingDots({ color }: { color: string }) {
  const [dots, setDots] = useState(".");
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "." : d + "."));
    }, 400);
    return () => clearInterval(interval);
  }, []);
  return <Text style={{ color, fontSize: 18, letterSpacing: 2 }}>{dots}</Text>;
}

function MessageBubble({ message, colors }: { message: Message; colors: any }) {
  const isUser = message.role === "user";

  return (
    <View
      style={[
        styles.bubbleWrapper,
        isUser ? styles.userWrapper : styles.assistantWrapper,
      ]}
    >
      {!isUser && (
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Feather name="cpu" size={14} color={colors.primaryForeground} />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser
            ? [styles.userBubble, { backgroundColor: colors.primary }]
            : [styles.assistantBubble, { backgroundColor: colors.card, borderColor: colors.border }],
          { maxWidth: "80%" },
        ]}
      >
        {message.imageUri && (
          <Image
            source={{ uri: message.imageUri }}
            style={styles.messageImage}
            resizeMode="cover"
          />
        )}
        {message.isStreaming && message.content === "" ? (
          <TypingDots color={colors.mutedForeground} />
        ) : (
          <Text
            style={[
              styles.messageText,
              {
                color: isUser ? colors.primaryForeground : colors.foreground,
                textAlign: "right",
                writingDirection: "rtl",
              },
            ]}
          >
            {message.content}
            {message.isStreaming && (
              <Text style={{ color: colors.gold }}>|</Text>
            )}
          </Text>
        )}
      </View>
      {isUser && (
        <View style={[styles.avatar, { backgroundColor: colors.secondary }]}>
          <Feather name="user" size={14} color={colors.secondaryForeground} />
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
    } catch (error) {
      console.log("Image picker error", error);
    }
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

    const history = messages
      .filter((m) => !m.isStreaming)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }));

    const capturedInput = input.trim();
    const capturedImageBase64 = selectedImageBase64;

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSelectedImageBase64(null);
    setSelectedImageUri(null);
    setIsLoading(true);

    const assistantId = (Date.now() + 1).toString();
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      isStreaming: true,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, assistantMsg]);

    try {
      const response = await fetch(
        `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/ai/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: capturedInput,
            imageBase64: capturedImageBase64,
            history,
          }),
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
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: fullContent }
                      : m
                  )
                );
              }
              if (data.error) {
                fullContent = data.error;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: fullContent, isStreaming: false }
                      : m
                  )
                );
              }
            } catch {}
          }
        }
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, isStreaming: false } : m
        )
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: "تعذر الاتصال بالخادم. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.",
                isStreaming: false,
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [input, selectedImageBase64, selectedImageUri, messages]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.navyDark, colors.background]}
        style={[
          styles.header,
          { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) },
        ]}
      >
        <View style={styles.headerContent}>
          <View style={[styles.headerIcon, { backgroundColor: colors.primary + "30", borderColor: colors.primary + "50" }]}>
            <Feather name="cpu" size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>
              المساعد الذكي
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.gold }]}>
              خبير عقاري بالذكاء الاصطناعي
            </Text>
          </View>
        </View>
      </LinearGradient>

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
          contentContainerStyle={[
            styles.messagesList,
            { paddingBottom: 20 },
          ]}
          renderItem={({ item }) => (
            <MessageBubble message={item} colors={colors} />
          )}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />

        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.navyDark,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0),
            },
          ]}
        >
          {selectedImageUri && (
            <View style={styles.imagePreviewContainer}>
              <Image
                source={{ uri: selectedImageUri }}
                style={[styles.imagePreview, { borderColor: colors.border }]}
              />
              <TouchableOpacity
                onPress={() => {
                  setSelectedImageBase64(null);
                  setSelectedImageUri(null);
                }}
                style={[styles.removeImage, { backgroundColor: colors.destructive }]}
              >
                <Feather name="x" size={12} color="#fff" />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.inputRow}>
            <TouchableOpacity
              onPress={sendMessage}
              disabled={isLoading || (!input.trim() && !selectedImageBase64)}
              style={[
                styles.sendButton,
                {
                  backgroundColor:
                    isLoading || (!input.trim() && !selectedImageBase64)
                      ? colors.border
                      : colors.primary,
                },
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.primaryForeground} />
              ) : (
                <Feather name="send" size={18} color={colors.primaryForeground} />
              )}
            </TouchableOpacity>

            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.input,
                  color: colors.foreground,
                  borderColor: colors.border,
                },
              ]}
              value={input}
              onChangeText={setInput}
              placeholder="اسألني عن العقارات في سوريا..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              maxLength={2000}
              textAlign="right"
              onSubmitEditing={sendMessage}
            />

            <TouchableOpacity
              onPress={pickImage}
              style={[styles.iconButton, { backgroundColor: colors.input, borderColor: colors.border }]}
            >
              <Feather name="image" size={20} color={selectedImageUri ? colors.primary : colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerContent: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    textAlign: "right",
  },
  headerSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  bubbleWrapper: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginVertical: 6,
    gap: 8,
  },
  userWrapper: { justifyContent: "flex-start" },
  assistantWrapper: { justifyContent: "flex-end" },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  bubble: {
    borderRadius: 18,
    padding: 12,
    paddingHorizontal: 16,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 24,
    fontFamily: "Inter_400Regular",
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 10,
    marginBottom: 8,
  },
  inputContainer: {
    borderTopWidth: 1,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  imagePreviewContainer: {
    flexDirection: "row",
    marginBottom: 8,
    alignItems: "flex-start",
  },
  imagePreview: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
  },
  removeImage: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  input: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 120,
    minHeight: 44,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
