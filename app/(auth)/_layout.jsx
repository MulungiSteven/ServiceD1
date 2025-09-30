import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar"; // use expo-status-bar, not react-native
import { useUser } from "../../shared/hooks/useUser";
import GuestOnly from "../../shared/components/(auth)/GuestOnly";

export default function AuthLayout() {
  const { user } = useUser();

  return (
    <GuestOnly>
      <StatusBar style="auto" />

      <Stack
        screenOptions={{
          headerShown: false,
          animation: "none",
        }}
      >
        {/* Explicitly register screens so they’re exposed as /login and /register */}
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack>
    </GuestOnly>
  );
}
