import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import {
  Appbar,
  Avatar,
  Banner,
  Dialog,
  PaperProvider,
  Portal,
  SegmentedButtons,
  Snackbar,
  Text,
} from "react-native-paper";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { api, clearSavedUser, readSavedUser, writeSavedUser } from "./src/api";
import { AuthDialog } from "./src/components/AuthDialog";
import { BookingDialog } from "./src/components/BookingDialog";
import { BookingsList, ServiceList } from "./src/components/ServiceList";
import { offerMatchesSearch } from "./src/formatters";
import { styles } from "./src/styles";
import { AppPaperProvider } from "./src/theme";
import type { AuthMode, Booking, Offer, Screen, User } from "./src/types";

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [screen, setScreen] = useState<Screen>("services");
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authVisible, setAuthVisible] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [pendingOffer, setPendingOffer] = useState<Offer | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [search, setSearch] = useState("");
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [offersError, setOffersError] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refreshOffers = useCallback(async () => {
    setLoadingOffers(true);
    setOffersError(false);
    setError("");
    try {
      setOffers(await api<Offer[]>("/api/helper-services/browse"));
    } catch (err) {
      setOffersError(true);
      setError(err instanceof Error ? err.message : "Could not load offers.");
    } finally {
      setLoadingOffers(false);
    }
  }, []);

  const refreshBookings = useCallback(async (token: string) => {
    setLoadingBookings(true);
    try {
      setBookings(await api<Booking[]>("/api/bookings/mine", {}, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings.");
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    void refreshOffers();
    void readSavedUser()
      .then(setUser)
      .catch(() => setError("Could not restore your sign-in session."));
  }, [refreshOffers]);

  useEffect(() => {
    if (user) void refreshBookings(user.token);
    else setBookings([]);
  }, [user, refreshBookings]);

  const visibleOffers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return offers;
    return offers.filter((offer) => offerMatchesSearch(offer, query));
  }, [offers, search]);

  async function submitAuth(values: { fullName?: string; email: string; password: string }) {
    setBusy(true);
    setError("");
    try {
      const response = await api<User>(
        authMode === "register" ? "/api/Auth/register" : "/api/Auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            ...(authMode === "register" ? { fullName: values.fullName, accountType: "Customer" } : {}),
            email: values.email,
            password: values.password,
          }),
        },
      );
      if (response.role !== "Customer") {
        throw new Error("Sign in with a customer account to make a booking.");
      }
      await writeSavedUser(response);
      setUser(response);
      setAuthVisible(false);
      if (pendingOffer) {
        setSelectedOffer(pendingOffer);
        setPendingOffer(null);
      }
      setMessage(`Welcome, ${response.fullName.split(" ")[0]}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await clearSavedUser();
    setUser(null);
    setScreen("services");
    setMessage("You have been signed out.");
  }

  async function submitBooking(values: { date: string; time: string; address: string; notes: string }) {
    if (!user || !selectedOffer) return;
    const dateTime = new Date(`${values.date}T${values.time}`);
    if (Number.isNaN(dateTime.getTime()) || dateTime <= new Date()) {
      setError("Choose a valid date and time in the future.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api(
        "/api/bookings",
        {
          method: "POST",
          body: JSON.stringify({
            helperServiceId: selectedOffer.id,
            scheduledAtUtc: dateTime.toISOString(),
            address: values.address.trim(),
            notes: values.notes.trim() || null,
          }),
        },
        user.token,
      );
      setSelectedOffer(null);
      setScreen("bookings");
      setMessage("Booking request sent. Check My bookings for updates.");
      await refreshBookings(user.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create booking.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelBooking(id: number) {
    if (!user) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/bookings/${id}/cancel`, { method: "PATCH" }, user.token);
      setMessage("Booking request cancelled.");
      await refreshBookings(user.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel booking.");
    } finally {
      setBusy(false);
    }
  }

  function openAuth() {
    setError("");
    setAuthMode("login");
    setAuthVisible(true);
  }

  function selectOffer(offer: Offer) {
    setError("");
    if (!user) {
      setPendingOffer(offer);
      openAuth();
      return;
    }
    setSelectedOffer(offer);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <Appbar.Header mode="small" elevated={false} style={styles.appbar}>
        <Avatar.Text size={34} label="H" style={styles.brandAvatar} labelStyle={styles.brandLetter} />
        <Appbar.Content title="HomeHelper" titleStyle={styles.appbarTitle} />
        {user ? (
          <Appbar.Action
            accessibilityLabel={`Sign out ${user.fullName}`}
            icon="logout"
            onPress={() => void signOut()}
          />
        ) : (
          <Appbar.Action accessibilityLabel="Sign in" icon="account-circle-outline" onPress={openAuth} />
        )}
      </Appbar.Header>

      <View style={styles.page}>
        <View style={styles.pageHeading}>
          <Text variant="labelMedium" style={styles.eyebrow}>GOOD HELP, RIGHT AT HOME</Text>
          <Text variant="headlineLarge" style={styles.heading}>
            {screen === "services" ? "Make home feel easier." : "Your bookings"}
          </Text>
          <Text variant="bodyMedium" style={styles.subheading}>
            {screen === "services"
              ? "Find trusted local help for the things on your list."
              : "Follow your service requests and upcoming visits."}
          </Text>
        </View>

        <View style={styles.tabs}>
          <SegmentedButtons
            value={screen}
            onValueChange={(value) => {
              if (value === "bookings" && !user) {
                openAuth();
                return;
              }
              setScreen(value as Screen);
              setError("");
            }}
            buttons={[
              { value: "services", label: "Explore services", icon: "home-search-outline" },
              { value: "bookings", label: "My bookings", icon: "calendar-check-outline" },
            ]}
          />
        </View>

        {error ? (
          <Banner
            visible
            actions={[{ label: "Dismiss", onPress: () => setError("") }]}
            icon="alert-circle-outline"
            style={styles.errorBanner}
          >
            {error}
          </Banner>
        ) : null}

        {screen === "services" ? (
          <ServiceList
            offers={visibleOffers}
            search={search}
            loading={loadingOffers}
            hasError={offersError}
            onSearch={setSearch}
            onRetry={() => void refreshOffers()}
            onBook={selectOffer}
          />
        ) : (
          <BookingsList
            bookings={bookings}
            loading={loadingBookings}
            busy={busy}
            onCancel={(id) => void cancelBooking(id)}
            onBrowse={() => setScreen("services")}
          />
        )}
      </View>

      <Portal>
        <AuthDialog
          visible={authVisible}
          mode={authMode}
          busy={busy}
          error={error}
          onDismiss={() => setAuthVisible(false)}
          onClearError={() => setError("")}
          onChangeMode={setAuthMode}
          onSubmit={(values) => void submitAuth(values)}
        />
        <BookingDialog
          offer={selectedOffer}
          busy={busy}
          error={error}
          onDismiss={() => setSelectedOffer(null)}
          onSubmit={(values) => void submitBooking(values)}
        />
      </Portal>

      <Snackbar
        visible={Boolean(message)}
        onDismiss={() => setMessage("")}
        duration={3500}
        action={{ label: "Dismiss", onPress: () => setMessage("") }}
      >
        {message}
      </Snackbar>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppPaperProvider>
        <AppContent />
      </AppPaperProvider>
    </SafeAreaProvider>
  );
}
