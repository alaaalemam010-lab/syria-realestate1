import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, View, Text } from "react-native";
import { useColors } from "@/hooks/useColors";

function TabIcon({ name, color, label }: { name: string; color: string; label: string }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Feather name={name as any} size={22} color={color} />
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
        tabBarInactiveTintColor: colors.mutedForeground,
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: isIOS ? "transparent" : colors.navyDark,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          elevation: 0,
          height: isWeb ? 84 : 70,
          paddingBottom: isWeb ? 34 : 10,
          paddingTop: 8,
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView
              intensity={80}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: colors.navyDark }]}
            />
          ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: "Inter_500Medium",
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "المساعد",
          tabBarIcon: ({ color }) => <TabIcon name="message-circle" color={color} label="المساعد" />,
        }}
      />
      <Tabs.Screen
        name="estimate"
        options={{
          title: "التخمين",
          tabBarIcon: ({ color }) => <TabIcon name="trending-up" color={color} label="التخمين" />,
        }}
      />
      <Tabs.Screen
        name="contracts"
        options={{
          title: "العقود",
          tabBarIcon: ({ color }) => <TabIcon name="file-text" color={color} label="العقود" />,
        }}
      />
    </Tabs>
  );
}
