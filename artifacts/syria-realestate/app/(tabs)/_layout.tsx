import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, View, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";

function TabIcon({ name, color, focused, label }: { name: string; color: string; focused: boolean; label: string }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", gap: 2 }}>
      {focused && (
        <View style={{ position: "absolute", top: -12, width: 32, height: 2, borderRadius: 1, backgroundColor: "#C9A84C" }} />
      )}
      <View
        style={[
          {
            width: 40,
            height: 40,
            borderRadius: 12,
            alignItems: "center",
            justifyContent: "center",
          },
          focused && {
            backgroundColor: "rgba(201,168,76,0.15)",
            shadowColor: "#C9A84C",
            shadowOpacity: 0.4,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 0 },
          },
        ]}
      >
        <Feather name={name as any} size={22} color={color} />
      </View>
    </View>
  );
}

export default function TabLayout() {
  const colors = useColors();
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: "rgba(122,148,188,0.7)",
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          height: isWeb ? 90 : 75,
          paddingBottom: isWeb ? 34 : 12,
          paddingTop: 4,
        },
        tabBarBackground: () => (
          <View style={StyleSheet.absoluteFill}>
            {isIOS ? (
              <BlurView intensity={90} tint="dark" style={StyleSheet.absoluteFill} />
            ) : null}
            <LinearGradient
              colors={["rgba(4,9,15,0.0)", "rgba(4,9,15,0.97)"]}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 24,
                right: 24,
                height: 1,
                backgroundColor: "rgba(201,168,76,0.18)",
              }}
            />
          </View>
        ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: "Inter_600SemiBold",
          letterSpacing: 0.2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "المساعد",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="message-circle" color={color} focused={focused} label="المساعد" />
          ),
        }}
      />
      <Tabs.Screen
        name="estimate"
        options={{
          title: "التخمين",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="trending-up" color={color} focused={focused} label="التخمين" />
          ),
        }}
      />
      <Tabs.Screen
        name="contracts"
        options={{
          title: "العقود",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="file-text" color={color} focused={focused} label="العقود" />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({});
