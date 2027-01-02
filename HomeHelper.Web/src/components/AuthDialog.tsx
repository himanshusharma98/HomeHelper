import { Avatar, Button, Dialog, Text } from "react-native-paper";
import { View } from "react-native";
import { AuthForm } from "./AuthForm";
import type { AuthMode } from "../types";
import { styles } from "../styles";

export function AuthDialog({
  visible,
  mode,
  busy,
  error,
  onDismiss,
  onClearError,
  onChangeMode,
  onSubmit,
}: {
  visible: boolean;
  mode: AuthMode;
  busy: boolean;
  error: string;
  onDismiss: () => void;
  onClearError: () => void;
  onChangeMode: (mode: AuthMode) => void;
  onSubmit: (values: {
    fullName?: string;
    email: string;
    password: string;
    accountType?: "Customer" | "Helper";
  }) => void;
}) {
  return (
    <Dialog visible={visible} onDismiss={onDismiss} style={styles.dialog}>
      <Dialog.Content>
        <View style={styles.authBrand}>
          <Avatar.Icon size={42} icon="home-heart" style={styles.brandAvatar} color="#FFFFFF" />
          <Text variant="headlineSmall" style={styles.appbarTitle}>Home<Text style={styles.brandAccent}>Helper</Text></Text>
        </View>
        <Text variant="headlineSmall" style={styles.authTitle}>
          {mode === "login" ? "Welcome back" : "Create your account"}
        </Text>
        <Text variant="bodyMedium" style={styles.authSubtitle}>
          {mode === "login"
            ? "Sign in to your account to continue."
            : "Join HomeHelper and make home life simpler."}
        </Text>
        {error ? <Text accessibilityRole="alert" style={styles.dialogError}>{error}</Text> : null}
        <AuthForm mode={mode} busy={busy} onSubmit={onSubmit} />
        <Button
          mode="text"
          compact
          onPress={() => {
            onClearError();
            onChangeMode(mode === "login" ? "register" : "login");
          }}
          style={styles.switchAuth}
        >
          {mode === "login" ? "Don't have an account? Sign up" : "Already have an account? Login"}
        </Button>
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>Close</Button>
      </Dialog.Actions>
    </Dialog>
  );
}
