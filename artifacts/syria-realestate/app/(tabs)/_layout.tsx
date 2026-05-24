import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, View, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

function TabIcon({ name, focused, label }: { name: string; focused: boolean; label: string }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <View
        style={[
          styles.iconWrap,
          focused && styles.iconWrapActive,
        ]}
      >
        {focused && (
          <LinearGradient
            colors={["rgba(196,208,220,0.22)", "rgba(196,208,220,0.06)"]}
            style={StyleSheet.absoluteFill}
            borderRadius={14}
          />
        )}
        <Feather
          name={name as any}
          size={21}
          color={focused ? "#E8EEF5" : "rgba(107,132,160,0.7)"}
        />
      </View>
      {focused && <View style={styles.activePip} />}
    </View>
  );
}

export default function TabLayout() {
  const isWeb = Platform.OS === "web";

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#E8EEF5",
        tabBarInactiveTintColor: "rgba(107,132,160,0.6)",
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          height: isWeb ? 88 : 72,
          paddingBottom: isWeb ? 30 : 10,
          paddingTop: 6,
        },
        tabBarBackground: () => (
          <View style={StyleSheet.absoluteFill}>
            <LinearGradient
              colors={["rgba(2,5,10,0.0)", "rgba(2,5,10,0.98)"]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.tabTopLine} />
          </View>
        ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: "Inter_600SemiBold",
          letterSpacing: 0.3,
          marginTop: 1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "المساعد",
          tabBarIcon: ({ focused }) => <TabIcon name="message-circle" focused={focused} label="المساعد" />,
        }}
      />
      <Tabs.Screen
        name="estimate"
        options={{
          title: "التخمين",
          tabBarIcon: ({ focused }) => <TabIcon name="trending-up" focused={focused} label="التخمين" />,
        }}
      />
      <Tabs.Screen
        name="contracts"
        options={{
          title: "العقود",
          tabBarIcon: ({ focused }) => <TabIcon name="file-text" focused={focused} label="العقود" />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 42,
    height: 36,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  iconWrapActive: {
    borderWidth: 1,
    borderColor: "rgba(196,208,220,0.2)",
  },
  activePip: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#C4D0DC",
    marginTop: 3,
  },
  tabTopLine: {
    position: "absolute",
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: "rgba(196,208,220,0.1)",
  },
});
