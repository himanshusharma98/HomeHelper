import { View } from "react-native";
import { ActivityIndicator, Avatar, Button, Text } from "react-native-paper";
import { styles } from "../styles";

export function LoadingState({ label }: { label: string }) {
  return (
    <View style={styles.centerState}>
      <ActivityIndicator animating />
      <Text style={styles.stateText}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: string;
  title: string;
  description: string;
  action?: { label: string; onPress: () => void; mode?: "contained" | "outlined" };
}) {
  return (
    <View style={styles.centerState}>
      <Avatar.Icon size={64} icon={icon} style={styles.emptyIcon} />
      <Text variant="titleMedium" style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.stateText}>{description}</Text>
      {action ? (
        <Button mode={action.mode ?? "outlined"} style={styles.emptyButton} onPress={action.onPress}>
          {action.label}
        </Button>
      ) : null}
    </View>
  );
}
