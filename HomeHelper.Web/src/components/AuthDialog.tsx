import { Button, Dialog, Text } from "react-native-paper";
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
  onSubmit: (values: { fullName?: string; email: string; password: string }) => void;
}) {
  return (
    <Dialog visible={visible} onDismiss={onDismiss} style={styles.dialog}>
      <Dialog.Title>{mode === "login" ? "Welcome back" : "Create your account"}</Dialog.Title>
      <Dialog.Content>
        <Text variant="bodyMedium" style={styles.dialogIntro}>
          {mode === "login"
            ? "Sign in to request a service and keep track of your bookings."
            : "Create a customer account to book trusted home services."}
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
          {mode === "login" ? "New here? Create an account" : "Already registered? Sign in"}
        </Button>
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>Close</Button>
      </Dialog.Actions>
    </Dialog>
  );
}
