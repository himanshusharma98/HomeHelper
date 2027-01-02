import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  MD3LightTheme,
  PaperProvider,
} from "react-native-paper";

export const theme = {
  ...MD3LightTheme,
  roundness: 3,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#138B8E",
    onPrimary: "#FFFFFF",
    primaryContainer: "#DDF3F3",
    onPrimaryContainer: "#115E62",
    secondary: "#2877B8",
    secondaryContainer: "#E3F0FA",
    background: "#F4F7F8",
    surface: "#FFFFFF",
    surfaceVariant: "#EEF2F4",
    onSurface: "#16233A",
    onSurfaceVariant: "#65717E",
    outline: "#D7DEE0",
    error: "#A33F32",
  },
};

export function AppPaperProvider({ children }: React.PropsWithChildren) {
  return (
    <PaperProvider
      theme={theme}
      settings={{
        icon: (props) => <MaterialCommunityIcons {...props} />,
      }}
    >
      {children}
    </PaperProvider>
  );
}
