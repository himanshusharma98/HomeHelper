import { ScrollView, View } from "react-native";
import { Searchbar, Text } from "react-native-paper";
import { EmptyState, LoadingState } from "./EmptyState";
import { OfferCard } from "./OfferCard";
import { BookingCard } from "./BookingCard";
import type { Booking, Offer } from "../types";
import { styles } from "../styles";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export function ServiceList({
  offers,
  search,
  loading,
  hasError,
  onSearch,
  onRetry,
  onBook,
}: {
  offers: Offer[];
  search: string;
  loading: boolean;
  hasError: boolean;
  onSearch: (value: string) => void;
  onRetry: () => void;
  onBook: (offer: Offer) => void;
}) {
  return (
    <>
      <Searchbar
        placeholder="Search services or helpers"
        value={search}
        onChangeText={onSearch}
        style={styles.search}
        accessibilityLabel="Search services or helpers"
      />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {loading ? (
          <LoadingState label="Finding available services..." />
        ) : hasError ? (
          <EmptyState
            icon="cloud-alert-outline"
            title="Services are temporarily unavailable"
            description="Check your connection, then try loading the services again."
            action={{ label: "Try again", onPress: onRetry }}
          />
        ) : offers.length ? (
          <View style={styles.offerList}>
            {offers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} onBook={() => onBook(offer)} />
            ))}
          </View>
        ) : (
          <EmptyState
            icon="home-search-outline"
            title={search ? "No matching services" : "No offers just yet"}
            description={search ? "Try a different search term." : "Please check back soon for available local helpers."}
          />
        )}
        <View style={styles.trustNote}>
          <MaterialCommunityIcons name="shield-check-outline" size={19} color="#3E6247" />
          <Text variant="bodySmall" style={styles.trustText}>
            You’ll review the helper, time, and address before sending a booking request.
          </Text>
        </View>
      </ScrollView>
    </>
  );
}

export function BookingsList({
  bookings,
  loading,
  busy,
  onCancel,
  onBrowse,
}: {
  bookings: Booking[];
  loading: boolean;
  busy: boolean;
  onCancel: (id: number) => void;
  onBrowse: () => void;
}) {
  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      {loading ? (
        <LoadingState label="Loading your bookings..." />
      ) : bookings.length ? (
        <View style={styles.offerList}>
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              busy={busy}
              onCancel={() => onCancel(booking.id)}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          icon="calendar-blank-outline"
          title="No bookings yet"
          description="Your requests will appear here when you book a helper."
          action={{ label: "Browse services", onPress: onBrowse, mode: "contained" }}
        />
      )}
    </ScrollView>
  );
}
