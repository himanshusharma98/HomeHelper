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
    primary: "#3E6247",
    onPrimary: "#FFFFFF",
    primaryContainer: "#DDEBDD",
    onPrimaryContainer: "#213C28",
    secondary: "#A76E43",
    secondaryContainer: "#F2E4D6",
    background: "#F7F7F2",
    surface: "#FFFFFF",
    surfaceVariant: "#EEF0E9",
    onSurface: "#26332A",
    onSurfaceVariant: "#68736A",
    outline: "#D4DAD2",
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
