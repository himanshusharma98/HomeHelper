import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import {
  Appbar,
  Avatar,
  Banner,
  Button,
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
import {
  BookingsList,
  HelperOffersList,
  HelperRequestsList,
  ServiceList,
} from "./src/components/ServiceList";
import type { HelperOfferValues } from "./src/components/HelperOfferForm";
import { offerMatchesSearch } from "./src/formatters";
import { styles } from "./src/styles";
import { AppPaperProvider } from "./src/theme";
import type {
  AuthMode,
  Booking,
  HelperOffer,
  Offer,
  Screen,
  Service,
  User,
} from "./src/types";

function AppContent() {
  const { width } = useWindowDimensions();
  const wideLayout = width >= 1000;
  const [user, setUser] = useState<User | null>(null);
  const [screen, setScreen] = useState<Screen>("services");
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authVisible, setAuthVisible] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [pendingOffer, setPendingOffer] = useState<Offer | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [helperOffers, setHelperOffers] = useState<HelperOffer[]>([]);
  const [helperRequests, setHelperRequests] = useState<Booking[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [offersError, setOffersError] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [loadingHelperData, setLoadingHelperData] = useState(false);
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

  const refreshHelperData = useCallback(async (token: string) => {
    setLoadingHelperData(true);
    try {
      const [nextOffers, nextRequests, nextServices] = await Promise.all([
        api<HelperOffer[]>("/api/helper-services/mine", {}, token),
        api<Booking[]>("/api/bookings/requests", {}, token),
        api<Service[]>("/api/services"),
      ]);
      setHelperOffers(nextOffers);
      setHelperRequests(nextRequests);
      setServices(nextServices);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load helper dashboard.");
    } finally {
      setLoadingHelperData(false);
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
      .then((savedUser) => {
        setUser(savedUser);
        if (savedUser?.role === "Helper") setScreen("helper-requests");
      })
      .catch(() => setError("Could not restore your sign-in session."));
  }, [refreshOffers]);

  useEffect(() => {
    if (user?.role === "Customer") {
      void refreshBookings(user.token);
      setScreen((current) => current === "helper-offers" || current === "helper-requests" ? "services" : current);
      return;
    }
    if (user?.role === "Helper") {
      setBookings([]);
      setScreen((current) => current === "services" || current === "bookings" ? "helper-offers" : current);
      void refreshHelperData(user.token);
      return;
    }
    setBookings([]);
    setHelperOffers([]);
    setHelperRequests([]);
  }, [user, refreshBookings, refreshHelperData]);

  const visibleOffers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return offers;
    return offers.filter((offer) => offerMatchesSearch(offer, query));
  }, [offers, search]);

  async function submitAuth(values: {
    fullName?: string;
    email: string;
    password: string;
    accountType?: "Customer" | "Helper";
  }) {
    setBusy(true);
    setError("");
    try {
      const response = await api<User>(
        authMode === "register" ? "/api/Auth/register" : "/api/Auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            ...(authMode === "register"
              ? { fullName: values.fullName, accountType: values.accountType ?? "Customer" }
              : {}),
            email: values.email,
            password: values.password,
          }),
        },
      );
      await writeSavedUser(response);
      setUser(response);
      setScreen(response.role === "Helper" ? "helper-requests" : "services");
      setAuthVisible(false);
      if (response.role === "Customer" && pendingOffer) {
        setSelectedOffer(pendingOffer);
      }
      setPendingOffer(null);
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

  async function switchRole() {
    if (!user) return;
    const accountType = user.role === "Helper" ? "Customer" : "Helper";
    setBusy(true);
    setError("");
    try {
      const response = await api<User>(
        "/api/Auth/activate-role",
        {
          method: "POST",
          body: JSON.stringify({ accountType }),
        },
        user.token,
      );
      await writeSavedUser(response);
      setUser(response);
      setScreen(response.role === "Helper" ? "helper-requests" : "services");
      setMessage(`Switched to ${response.role.toLowerCase()} mode.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not switch account type.");
    } finally {
      setBusy(false);
    }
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

  async function createHelperOffer(values: HelperOfferValues) {
      if (!user || user.role !== "Helper") return;
      setBusy(true);
      setError("");
      try {
        await api(
          "/api/helper-services",
          {
            method: "POST",
            body: JSON.stringify(values),
          },
          user.token,
        );
        await refreshHelperData(user.token);
        await refreshOffers();
        setMessage("Your service offer is now published.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not publish your offer.");
      } finally {
        setBusy(false);
      }
  }

  async function deactivateHelperOffer(id: number) {
      if (!user || user.role !== "Helper") return;
      setBusy(true);
      setError("");
      try {
        await api(`/api/helper-services/${id}/deactivate`, { method: "PATCH" }, user.token);
        await refreshHelperData(user.token);
        await refreshOffers();
        setMessage("Your offer has been deactivated.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not deactivate the offer.");
      } finally {
        setBusy(false);
      }
  }

  async function updateHelperRequest(id: number, action: "accept" | "decline" | "complete") {
    if (!user || user.role !== "Helper") return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/bookings/${id}/${action}`, { method: "PATCH" }, user.token);
      await refreshHelperData(user.token);
      setMessage(action === "complete" ? "Booking marked complete." : `Request ${action}ed.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this request.");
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

  const helper = user?.role === "Helper";
  const heading = screen === "services"
    ? "Make home feel easier."
    : screen === "bookings"
      ? "Your bookings"
      : screen === "helper-offers"
        ? "Your services"
        : "Customer requests";

  const appbar = (
    <Appbar.Header mode="small" elevated={false} style={styles.appbar}>
      <Avatar.Icon size={34} icon="home-heart" style={styles.brandAvatar} color="#FFFFFF" />
      <Appbar.Content title="HomeHelper" titleStyle={styles.appbarTitle} />
      {user ? (
        <>
          <Appbar.Action
            accessibilityLabel={`Switch to ${helper ? "customer" : "helper"} mode`}
            icon="account-switch-outline"
            onPress={() => void switchRole()}
            disabled={busy}
          />
          <Appbar.Action
            accessibilityLabel={`Sign out ${user.fullName}`}
            icon="logout"
            onPress={() => void signOut()}
          />
        </>
      ) : (
        <Appbar.Action accessibilityLabel="Sign in" icon="account-circle-outline" onPress={openAuth} />
      )}
    </Appbar.Header>
  );

  const pageContent = (
    <View style={[styles.page, wideLayout && styles.widePage]}>
      <View style={styles.pageHeading}>
        <Text variant="labelMedium" style={styles.eyebrow}>GOOD HELP, RIGHT AT HOME</Text>
        <Text variant="headlineLarge" style={styles.heading}>
          {helper && screen === "helper-requests"
            ? `Welcome back, ${user?.fullName.split(" ")[0]}!`
            : heading}
        </Text>
        <Text variant="bodyMedium" style={styles.subheading}>
          {screen === "services"
            ? "Find trusted local help for the things on your list."
            : screen === "bookings"
              ? "Follow your service requests and upcoming visits."
              : screen === "helper-offers"
                ? "Publish and manage the services you offer."
                : "Here's what's happening with your customer requests today."}
        </Text>
      </View>

      {!wideLayout ? (
        <View style={styles.tabs}>
          <SegmentedButtons
            value={screen}
            onValueChange={(value) => {
              if ((value === "bookings" || value === "helper-requests") && !user) {
                openAuth();
                return;
              }
              if (user && ((user.role === "Helper" && (value === "services" || value === "bookings"))
                || (user.role === "Customer" && (value === "helper-offers" || value === "helper-requests")))) {
                setError("This section is for the other account type.");
                return;
              }
              setScreen(value as Screen);
              setError("");
            }}
            buttons={helper
              ? [
                  { value: "helper-requests", label: "Dashboard", icon: "view-dashboard-outline" },
                  { value: "helper-offers", label: "My services", icon: "briefcase-outline" },
                ]
              : [
                  { value: "services", label: "Explore services", icon: "home-search-outline" },
                  { value: "bookings", label: "My bookings", icon: "calendar-check-outline" },
                ]}
          />
        </View>
      ) : null}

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
      ) : screen === "bookings" ? (
        <BookingsList
          bookings={bookings}
          loading={loadingBookings}
          busy={busy}
          onCancel={(id) => void cancelBooking(id)}
          onBrowse={() => setScreen("services")}
        />
      ) : screen === "helper-offers" ? (
        <HelperOffersList
          services={services}
          offers={helperOffers}
          loading={loadingHelperData}
          busy={busy}
          onCreate={(values) => void createHelperOffer(values)}
          onDeactivate={(id) => void deactivateHelperOffer(id)}
        />
      ) : (
        <HelperRequestsList
          bookings={helperRequests}
          loading={loadingHelperData}
          busy={busy}
          onUpdate={(id, action) => void updateHelperRequest(id, action)}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      {wideLayout ? (
        <View style={styles.desktopLayout}>
          <View style={styles.sidebar}>
            <View style={styles.sidebarBrand}>
              <Avatar.Icon size={44} icon="home-heart" style={styles.sidebarAvatar} color="#FFFFFF" />
              <View>
                <Text variant="titleMedium" style={styles.sidebarBrandText}>HomeHelper</Text>
                <Text variant="labelSmall" style={styles.sidebarRole}>
                  {helper ? "Helper workspace" : "Customer workspace"}
                </Text>
              </View>
            </View>
            <View style={styles.sidebarNavigation}>
              {(helper
                ? [
                    { value: "helper-requests" as const, label: "Dashboard", icon: "view-dashboard-outline" },
                    { value: "helper-offers" as const, label: "My services", icon: "briefcase-outline" },
                  ]
                : [
                    { value: "services" as const, label: "Explore services", icon: "home-search-outline" },
                    { value: "bookings" as const, label: "My bookings", icon: "calendar-check-outline" },
                  ]).map((item) => (
                <Button
                  key={item.value}
                  mode={screen === item.value ? "contained" : "text"}
                  icon={item.icon}
                  buttonColor={screen === item.value ? "#FFFFFF" : undefined}
                  onPress={() => setScreen(item.value)}
                  style={styles.sidebarButton}
                  contentStyle={styles.sidebarButtonContent}
                  labelStyle={screen === item.value ? styles.sidebarSelectedLabel : styles.sidebarLabel}
                >
                  {item.label}
                </Button>
              ))}
            </View>
            {user ? (
              <View style={styles.sidebarUser}>
                <Avatar.Text size={38} label={user.fullName.split(" ").map((part) => part[0]).slice(0, 2).join("")} />
                <View style={styles.sidebarUserCopy}>
                  <Text variant="titleSmall" style={styles.sidebarUserName}>{user.fullName}</Text>
                  <Text variant="bodySmall" style={styles.sidebarRole}>{helper ? "Helper" : "Customer"}</Text>
                </View>
              </View>
            ) : null}
          </View>
          <View style={styles.desktopMain}>
            {appbar}
            {pageContent}
          </View>
        </View>
      ) : (
        <>
          {appbar}
          {pageContent}
        </>
      )}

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
