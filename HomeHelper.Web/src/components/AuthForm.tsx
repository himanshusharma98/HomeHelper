import { useState } from "react";
import { View } from "react-native";
import { Button, TextInput } from "react-native-paper";
import type { AuthMode } from "../types";
import { styles } from "../styles";

type AuthValues = { fullName?: string; email: string; password: string };

export function AuthForm({
  mode,
  busy,
  onSubmit,
}: {
  mode: AuthMode;
  busy: boolean;
  onSubmit: (values: AuthValues) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <View style={styles.form}>
      {mode === "register" && (
        <TextInput
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          autoComplete="name"
          autoCapitalize="words"
          maxLength={100}
          mode="outlined"
          accessibilityLabel="Full name"
        />
      )}
      <TextInput
        label="Email address"
        value={email}
        onChangeText={setEmail}
        autoComplete="email"
        autoCapitalize="none"
        keyboardType="email-address"
        mode="outlined"
        accessibilityLabel="Email address"
      />
      <TextInput
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        mode="outlined"
        accessibilityLabel="Password"
      />
      <Button
        mode="contained"
        loading={busy}
        disabled={busy || !email.trim() || !password || (mode === "register" && !fullName.trim())}
        onPress={() => onSubmit({
          ...(mode === "register" ? { fullName: fullName.trim() } : {}),
          email: email.trim(),
          password,
        })}
        style={styles.primaryButton}
        contentStyle={styles.buttonContent}
        accessibilityLabel={mode === "login" ? "Sign in" : "Create customer account"}
      >
        {mode === "login" ? "Sign in" : "Create account"}
      </Button>
    </View>
  );
}
