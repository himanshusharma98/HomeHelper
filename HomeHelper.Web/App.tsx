import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  ActivityIndicator,
  Appbar,
  Avatar,
  Banner,
  Button,
  Card,
  Chip,
  Dialog,
  Divider,
  MD3LightTheme,
  PaperProvider,
  Portal,
  Searchbar,
  SegmentedButtons,
  Snackbar,
  Text,
  TextInput,
} from "react-native-paper";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

type User = {
  token: string;
  userId: string;
  fullName: string;
  email: string;
  role: string;
};

type Offer = {
  id: number;
  serviceId: number;
  serviceName: string;
  serviceDescription: string;
  helperName: string;
  pricingType: "Fixed" | "StartingAt" | "Quote";
  price: number | null;
  notes: string | null;
};

type Booking = {
  id: number;
  helperServiceId: number;
  serviceName: string;
  helperName: string;
  scheduledAtUtc: string;
  address: string;
  notes: string | null;
  pricingType: string;
  priceAtBooking: number | null;
  status: "Pending" | "Accepted" | "Declined" | "Cancelled" | "Completed";
  createdAtUtc: string;
};

type AuthResponse = User;
type Screen = "services" | "bookings";
type AuthMode = "login" | "register";

const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_URL
  ?? (Platform.OS === "android"
    ? "http://10.0.2.2:5046"
    : "https://localhost:7204");

const theme = {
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

async function readSavedUser(): Promise<User | null> {
  let savedUser: string | null;
  if (Platform.OS === "web") {
    savedUser = window.sessionStorage.getItem("homehelper.user");
  } else {
    savedUser = await SecureStore.getItemAsync("homehelper.user");
  }
  if (!savedUser) return null;

  try {
    const parsed = JSON.parse(savedUser) as User;
    return parsed.token && parsed.userId && parsed.role ? parsed : null;
  } catch {
    await clearSavedUser();
    return null;
  }
}

async function writeSavedUser(user: User) {
  const savedUser = JSON.stringify(user);
  if (Platform.OS === "web") {
    window.sessionStorage.setItem("homehelper.user", savedUser);
    return;
  }
  await SecureStore.setItemAsync("homehelper.user", savedUser);
}

async function clearSavedUser() {
  if (Platform.OS === "web") {
    window.sessionStorage.removeItem("homehelper.user");
    return;
  }
  await SecureStore.deleteItemAsync("homehelper.user");
}

async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers });
  } catch {
    throw new Error("Could not connect to HomeHelper. Check that the API is running and the API URL is configured.");
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null) as
      | { message?: string; errors?: string[]; title?: string }
      | null;
    throw new Error(
      body?.message
      ?? body?.errors?.join(" ")
      ?? body?.title
      ?? `Request failed (${response.status}).`,
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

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
    void readSavedUser().then(setUser).catch(() => setError("Could not restore your sign-in session."));
  }, [refreshOffers]);

  useEffect(() => {
    if (user) void refreshBookings(user.token);
    else setBookings([]);
  }, [user, refreshBookings]);

  const visibleOffers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return offers;
    return offers.filter((offer) =>
      [offer.serviceName, offer.serviceDescription, offer.helperName, offer.notes]
        .some((value) => value?.toLowerCase().includes(query)),
    );
  }, [offers, search]);

  async function submitAuth(values: { fullName?: string; email: string; password: string }) {
    setBusy(true);
    setError("");
    try {
      const response = await api<AuthResponse>(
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
          <>
            <Searchbar
              placeholder="Search services or helpers"
              value={search}
              onChangeText={setSearch}
              style={styles.search}
              accessibilityLabel="Search services or helpers"
            />
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {loadingOffers ? (
                <View style={styles.centerState}>
                  <ActivityIndicator animating />
                  <Text style={styles.stateText}>Finding available services...</Text>
                </View>
              ) : offersError ? (
                <View style={styles.centerState}>
                  <Avatar.Icon size={64} icon="cloud-alert-outline" style={styles.emptyIcon} />
                  <Text variant="titleMedium" style={styles.emptyTitle}>Services are temporarily unavailable</Text>
                  <Text style={styles.stateText}>Check your connection, then try loading the services again.</Text>
                  <Button mode="outlined" onPress={() => void refreshOffers()}>
                    Try again
                  </Button>
                </View>
              ) : visibleOffers.length ? (
                <View style={styles.offerList}>
                  {visibleOffers.map((offer) => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      onBook={() => {
                        setError("");
                        if (!user) {
                          setPendingOffer(offer);
                          openAuth();
                        }
                        else setSelectedOffer(offer);
                      }}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.centerState}>
                  <Avatar.Icon size={64} icon="home-search-outline" style={styles.emptyIcon} />
                  <Text variant="titleMedium" style={styles.emptyTitle}>
                    {search ? "No matching services" : "No offers just yet"}
                  </Text>
                  <Text style={styles.stateText}>
                    {search ? "Try a different search term." : "Please check back soon for available local helpers."}
                  </Text>
                </View>
              )}
              <View style={styles.trustNote}>
                <MaterialCommunityIcons name="shield-check-outline" size={19} color="#3E6247" />
                <Text variant="bodySmall" style={styles.trustText}>
                  You’ll review the helper, time, and address before sending a booking request.
                </Text>
              </View>
            </ScrollView>
          </>
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {loadingBookings ? (
              <View style={styles.centerState}>
                <ActivityIndicator animating />
                <Text style={styles.stateText}>Loading your bookings...</Text>
              </View>
            ) : bookings.length ? (
              <View style={styles.offerList}>
                {bookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    busy={busy}
                    onCancel={() => void cancelBooking(booking.id)}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.centerState}>
                <Avatar.Icon size={64} icon="calendar-blank-outline" style={styles.emptyIcon} />
                <Text variant="titleMedium" style={styles.emptyTitle}>No bookings yet</Text>
                <Text style={styles.stateText}>Your requests will appear here when you book a helper.</Text>
                <Button mode="contained" style={styles.emptyButton} onPress={() => setScreen("services")}>
                  Browse services
                </Button>
              </View>
            )}
          </ScrollView>
        )}
      </View>

      <Portal>
        <Dialog visible={authVisible} onDismiss={() => setAuthVisible(false)} style={styles.dialog}>
          <Dialog.Title>{authMode === "login" ? "Welcome back" : "Create your account"}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium" style={styles.dialogIntro}>
              {authMode === "login"
                ? "Sign in to request a service and keep track of your bookings."
                : "Create a customer account to book trusted home services."}
            </Text>
            {error ? <Text accessibilityRole="alert" style={styles.dialogError}>{error}</Text> : null}
            <AuthForm
              mode={authMode}
              busy={busy}
              onSubmit={(values) => void submitAuth(values)}
            />
            <Button
              mode="text"
              compact
              onPress={() => {
                setError("");
                setAuthMode(authMode === "login" ? "register" : "login");
              }}
              style={styles.switchAuth}
            >
              {authMode === "login" ? "New here? Create an account" : "Already registered? Sign in"}
            </Button>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setAuthVisible(false)}>Close</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog
          visible={selectedOffer !== null}
          onDismiss={() => setSelectedOffer(null)}
          style={styles.dialog}
        >
          <Dialog.Title>Request a booking</Dialog.Title>
          <Dialog.Content>
            {selectedOffer && (
              <>
                <Text variant="titleMedium" style={styles.bookingServiceName}>{selectedOffer.serviceName}</Text>
                <Text variant="bodyMedium" style={styles.dialogIntro}>
                  With {selectedOffer.helperName} · {priceLabel(selectedOffer.price, selectedOffer.pricingType)}
                </Text>
              </>
            )}
            {error ? <Text accessibilityRole="alert" style={styles.dialogError}>{error}</Text> : null}
            <BookingForm
              busy={busy}
              onSubmit={(values) => void submitBooking(values)}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setSelectedOffer(null)}>Back</Button>
          </Dialog.Actions>
        </Dialog>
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

function AuthForm({
  mode,
  busy,
  onSubmit,
}: {
  mode: AuthMode;
  busy: boolean;
  onSubmit: (values: { fullName?: string; email: string; password: string }) => void;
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

function BookingForm({
  busy,
  onSubmit,
}: {
  busy: boolean;
  onSubmit: (values: { date: string; time: string; address: string; notes: string }) => void;
}) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  return (
    <View style={styles.form}>
      <TextInput
        label="Preferred date"
        placeholder="YYYY-MM-DD"
        value={date}
        onChangeText={setDate}
        keyboardType="numbers-and-punctuation"
        mode="outlined"
        accessibilityLabel="Preferred date, year month day"
      />
      <TextInput
        label="Preferred time"
        placeholder="HH:MM (24-hour)"
        value={time}
        onChangeText={setTime}
        keyboardType="numbers-and-punctuation"
        mode="outlined"
        accessibilityLabel="Preferred time, 24-hour format"
      />
      <TextInput
        label="Service address"
        placeholder="Street, city, postal code"
        value={address}
        onChangeText={setAddress}
        autoComplete="street-address"
        maxLength={500}
        mode="outlined"
        accessibilityLabel="Service address"
      />
      <TextInput
        label="Notes (optional)"
        placeholder="A few details about the job"
        value={notes}
        onChangeText={setNotes}
        maxLength={1000}
        multiline
        numberOfLines={3}
        mode="outlined"
        accessibilityLabel="Optional notes for the helper"
      />
      <Button
        mode="contained"
        loading={busy}
        disabled={busy || !date.trim() || !time.trim() || !address.trim()}
        onPress={() => onSubmit({ date: date.trim(), time: time.trim(), address, notes })}
        style={styles.primaryButton}
        contentStyle={styles.buttonContent}
        accessibilityLabel="Send booking request"
      >
        Send request
      </Button>
    </View>
  );
}

function OfferCard({ offer, onBook }: { offer: Offer; onBook: () => void }) {
  return (
    <Card mode="outlined" style={styles.card} accessibilityLabel={`${offer.serviceName}, offered by ${offer.helperName}`}>
      <Card.Content style={styles.cardContent}>
        <View style={styles.cardTop}>
          <Avatar.Icon size={48} icon={serviceIcon(offer.serviceName)} style={styles.serviceIcon} />
          <View style={styles.cardTitleGroup}>
            <Text variant="titleMedium" style={styles.serviceName}>{offer.serviceName}</Text>
            <Text variant="bodySmall" style={styles.helperName}>Offered by {offer.helperName}</Text>
          </View>
          <Chip compact icon="check-circle-outline" style={styles.activeChip} textStyle={styles.activeChipText}>
            Available
          </Chip>
        </View>
        <Text variant="bodyMedium" style={styles.description}>{offer.serviceDescription}</Text>
        {offer.notes ? <Text variant="bodySmall" style={styles.offerNotes}>{offer.notes}</Text> : null}
        <Divider style={styles.divider} />
        <View style={styles.cardFooter}>
          <View>
            <Text variant="labelSmall" style={styles.priceCaption}>
              {offer.pricingType === "Quote" ? "PRICING" : offer.pricingType === "StartingAt" ? "STARTING FROM" : "PRICE"}
            </Text>
            <Text variant="titleMedium" style={styles.price}>{priceLabel(offer.price, offer.pricingType)}</Text>
          </View>
          <Button mode="contained" icon="calendar-plus" onPress={onBook} accessibilityLabel={`Request ${offer.serviceName}`}>
            Request
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}

function BookingCard({
  booking,
  busy,
  onCancel,
}: {
  booking: Booking;
  busy: boolean;
  onCancel: () => void;
}) {
  const statusColors: Record<Booking["status"], { bg: string; text: string }> = {
    Pending: { bg: "#FFF1D7", text: "#79571F" },
    Accepted: { bg: "#DDEBDD", text: "#2E5738" },
    Declined: { bg: "#F9E2DE", text: "#873A32" },
    Cancelled: { bg: "#ECEEEA", text: "#5E665F" },
    Completed: { bg: "#DDEBDD", text: "#2E5738" },
  };
  const colors = statusColors[booking.status];

  return (
    <Card mode="outlined" style={styles.card}>
      <Card.Content style={styles.cardContent}>
        <View style={styles.bookingHeader}>
          <View style={styles.cardTitleGroup}>
            <Text variant="labelSmall" style={styles.bookingRef}>BOOKING #{booking.id}</Text>
            <Text variant="titleMedium" style={styles.serviceName}>{booking.serviceName}</Text>
          </View>
          <Chip compact style={{ backgroundColor: colors.bg }} textStyle={{ color: colors.text }}>
            {booking.status}
          </Chip>
        </View>
        <Divider style={styles.divider} />
        <View style={styles.bookingDetail}>
          <MaterialCommunityIcons name="account-outline" size={18} color="#68736A" />
          <Text variant="bodyMedium" style={styles.bookingDetailText}>{booking.helperName}</Text>
        </View>
        <View style={styles.bookingDetail}>
          <MaterialCommunityIcons name="calendar-clock-outline" size={18} color="#68736A" />
          <Text variant="bodyMedium" style={styles.bookingDetailText}>{new Date(booking.scheduledAtUtc).toLocaleString()}</Text>
        </View>
        <View style={styles.bookingDetail}>
          <MaterialCommunityIcons name="map-marker-outline" size={18} color="#68736A" />
          <Text variant="bodyMedium" style={styles.bookingDetailText}>{booking.address}</Text>
        </View>
        <View style={styles.bookingBottom}>
          <Text variant="titleSmall" style={styles.price}>
            {priceLabel(booking.priceAtBooking, booking.pricingType as Offer["pricingType"])}
          </Text>
          {booking.status === "Pending" && (
            <Button mode="text" textColor="#8D493D" disabled={busy} onPress={onCancel}>
              Cancel request
            </Button>
          )}
        </View>
      </Card.Content>
    </Card>
  );
}

function serviceIcon(name: string) {
  const value = name.toLowerCase();
  if (value.includes("clean")) return "broom";
  if (value.includes("plumb")) return "pipe-wrench";
  if (value.includes("fan") || value.includes("install")) return "fan";
  return "home-wrench";
}

function priceLabel(price: number | null, type: string) {
  if (type === "Quote" || price === null) return "Request a quote";
  return `${type === "StartingAt" ? "From " : ""}${price.toFixed(2)}`;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F7F7F2" },
  appbar: { backgroundColor: "#F7F7F2", paddingHorizontal: 8 },
  brandAvatar: { backgroundColor: "#3E6247" },
  brandLetter: { color: "#FFFFFF", fontWeight: "700" },
  appbarTitle: { color: "#26332A", fontWeight: "700" },
  page: { flex: 1, width: "100%", maxWidth: 860, alignSelf: "center", paddingHorizontal: 18 },
  pageHeading: { paddingTop: 22, paddingBottom: 18 },
  eyebrow: { marginBottom: 8, color: "#7A806F", fontWeight: "700", letterSpacing: 1.1 },
  heading: { color: "#26332A", fontWeight: "700" },
  subheading: { marginTop: 7, color: "#68736A", maxWidth: 560 },
  tabs: { marginBottom: 14 },
  search: { borderRadius: 12, marginBottom: 12, backgroundColor: "#FFFFFF" },
  scrollContent: { paddingBottom: 36, gap: 14 },
  offerList: { gap: 12 },
  card: { borderColor: "#DDE2D9", backgroundColor: "#FFFFFF", borderRadius: 10 },
  cardContent: { paddingTop: 15, paddingBottom: 15 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 11 },
  cardTitleGroup: { flex: 1, gap: 2 },
  serviceIcon: { backgroundColor: "#E6EEE4" },
  serviceName: { color: "#26332A", fontWeight: "700" },
  helperName: { color: "#68736A" },
  activeChip: { backgroundColor: "#E9F1E8" },
  activeChipText: { color: "#365B3D", fontSize: 11 },
  description: { marginTop: 14, lineHeight: 21, color: "#505C52" },
  offerNotes: { marginTop: 8, color: "#737E74", fontStyle: "italic" },
  divider: { marginVertical: 13, backgroundColor: "#E8EBE5" },
  cardFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  priceCaption: { color: "#788177", letterSpacing: 0.6 },
  price: { marginTop: 3, color: "#31563A", fontWeight: "700" },
  centerState: { minHeight: 225, alignItems: "center", justifyContent: "center", padding: 22, gap: 10 },
  emptyIcon: { backgroundColor: "#E6EEE4" },
  emptyTitle: { marginTop: 4, color: "#26332A", fontWeight: "700" },
  stateText: { maxWidth: 330, color: "#68736A", textAlign: "center", lineHeight: 20 },
  emptyButton: { marginTop: 7 },
  trustNote: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 6, padding: 14, borderRadius: 8, backgroundColor: "#E9F1E8" },
  trustText: { flex: 1, color: "#405B45", lineHeight: 19 },
  errorBanner: { marginBottom: 10, backgroundColor: "#FFF2EE" },
  dialog: { borderRadius: 10, backgroundColor: "#FFFEFB" },
  dialogIntro: { marginBottom: 15, color: "#68736A", lineHeight: 20 },
  dialogError: { marginBottom: 12, color: "#A33F32", lineHeight: 20 },
  form: { gap: 12 },
  primaryButton: { marginTop: 5 },
  buttonContent: { minHeight: 45 },
  switchAuth: { marginTop: 12, alignSelf: "center" },
  bookingServiceName: { marginBottom: 4, color: "#26332A", fontWeight: "700" },
  bookingHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  bookingRef: { color: "#778176", letterSpacing: 0.8 },
  bookingDetail: { flexDirection: "row", alignItems: "flex-start", gap: 9, marginTop: 8 },
  bookingDetailText: { flex: 1, color: "#505C52", lineHeight: 21 },
  bookingBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 9 },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider
        theme={theme}
        settings={{
          icon: (props) => <MaterialCommunityIcons {...props} />,
        }}
      >
        <AppContent />
      </PaperProvider>
    </SafeAreaProvider>
  );
}
