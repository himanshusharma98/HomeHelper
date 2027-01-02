import { useState } from "react";
import { View } from "react-native";
import { Button, Card, RadioButton, Text, TextInput } from "react-native-paper";
import type { AuthMode } from "../types";
import { styles } from "../styles";

type AuthValues = { fullName?: string; email: string; password: string; accountType?: "Customer" | "Helper" };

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
  const [accountType, setAccountType] = useState<"Customer" | "Helper">("Customer");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={styles.form}>
      {mode === "register" && (
        <>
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
          <Text variant="labelLarge" style={styles.accountTypeLabel}>Account type</Text>
          <View style={styles.accountTypeChoices}>
            {(["Customer", "Helper"] as const).map((type) => (
              <Card
                key={type}
                mode="outlined"
                onPress={() => setAccountType(type)}
                style={[
                  styles.accountTypeCard,
                  accountType === type && styles.accountTypeCardSelected,
                ]}
                accessibilityRole="radio"
                accessibilityState={{ selected: accountType === type }}
                accessibilityLabel={`Register as a ${type.toLowerCase()}`}
              >
                <Card.Content style={styles.accountTypeContent}>
                  <View style={styles.accountTypeCopy}>
                    <Text variant="titleSmall" style={styles.accountTypeTitle}>{type}</Text>
                    <Text variant="bodySmall" style={styles.accountTypeDescription}>
                      {type === "Customer"
                        ? "I need help with tasks at home"
                        : "I want to offer help and earn"}
                    </Text>
                  </View>
                  <RadioButton
                    value={type}
                    status={accountType === type ? "checked" : "unchecked"}
                    onPress={() => setAccountType(type)}
                  />
                </Card.Content>
              </Card>
            ))}
          </View>
          <Text variant="bodySmall" style={styles.roleSwitchHint}>
            You can switch between customer and helper roles later.
          </Text>
        </>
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
        secureTextEntry={!showPassword}
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        mode="outlined"
        accessibilityLabel="Password"
        right={
          <TextInput.Icon
            icon={showPassword ? "eye-off-outline" : "eye-outline"}
            onPress={() => setShowPassword((visible) => !visible)}
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
          />
        }
      />
      {mode === "register" ? (
        <Text variant="bodySmall" style={styles.passwordHint}>
          Password must be at least 8 characters and include letters and numbers.
        </Text>
      ) : null}
      <Button
        mode="contained"
        loading={busy}
        disabled={busy || !email.trim() || !password || (mode === "register" && !fullName.trim())}
        onPress={() => onSubmit({
          ...(mode === "register" ? { fullName: fullName.trim() } : {}),
          email: email.trim(),
          password,
          ...(mode === "register" ? { accountType } : {}),
        })}
        style={styles.primaryButton}
        contentStyle={styles.buttonContent}
        accessibilityLabel={mode === "login" ? "Sign in" : `Create ${accountType.toLowerCase()} account`}
      >
        {mode === "login" ? "Login" : "Sign Up"}
      </Button>
    </View>
  );
}
