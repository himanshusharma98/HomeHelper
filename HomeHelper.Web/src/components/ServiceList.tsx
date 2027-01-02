import { ScrollView, View } from "react-native";
import { Chip, Searchbar, Text } from "react-native-paper";
import { EmptyState, LoadingState } from "./EmptyState";
import { OfferCard } from "./OfferCard";
import { BookingCard } from "./BookingCard";
import type { Booking, Offer } from "../types";
import { styles } from "../styles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { HelperOfferCard } from "./HelperOfferCard";
import { HelperRequestCard } from "./HelperRequestCard";
import { HelperOfferForm, type HelperOfferValues } from "./HelperOfferForm";
import type { HelperOffer, Service } from "../types";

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

export function HelperOffersList({
  services,
  offers,
  loading,
  busy,
  onCreate,
  onDeactivate,
}: {
  services: Service[];
  offers: HelperOffer[];
  loading: boolean;
  busy: boolean;
  onCreate: (values: HelperOfferValues) => void;
  onDeactivate: (id: number) => void;
}) {
  return (
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <HelperOfferForm services={services} busy={busy} onSubmit={onCreate} />
      {loading ? (
        <LoadingState label="Loading your service offers..." />
      ) : offers.length ? (
        <View style={styles.offerList}>
          {offers.map((offer) => (
            <HelperOfferCard
              key={offer.id}
              offer={offer}
              busy={busy}
              onDeactivate={() => onDeactivate(offer.id)}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          icon="briefcase-outline"
          title="No offers published"
          description="Choose a service above to create your first offer."
        />
      )}
    </ScrollView>
  );
}

export function HelperRequestsList({
  bookings,
  loading,
  busy,
  onUpdate,
}: {
  bookings: Booking[];
  loading: boolean;
  busy: boolean;
  onUpdate: (id: number, action: "accept" | "decline" | "complete") => void;
}) {
  const incomingRequests = bookings.filter((booking) => booking.status === "Pending");
  const activeJobs = bookings.filter((booking) => booking.status === "Accepted");
  const pastRequests = bookings.filter(
    (booking) => booking.status !== "Pending" && booking.status !== "Accepted",
  );

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      {loading ? (
        <LoadingState label="Loading customer requests..." />
      ) : (
        <>
          <View style={styles.requestSectionHeader}>
            <Text variant="titleLarge" style={styles.sectionTitle}>Incoming booking requests</Text>
            <Chip compact style={styles.newCountChip}>{incomingRequests.length} new</Chip>
          </View>
          {incomingRequests.length ? (
            <View style={styles.offerList}>
              {incomingRequests.map((booking) => (
                <HelperRequestCard
                  key={booking.id}
                  booking={booking}
                  busy={busy}
                  onUpdate={(action) => onUpdate(booking.id, action)}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="calendar-blank-outline"
              title="No new requests"
              description="New requests for your active offers will appear here."
            />
          )}
          {activeJobs.length ? (
            <>
              <View style={styles.requestSectionHeader}>
                <Text variant="titleLarge" style={styles.sectionTitle}>Active jobs</Text>
                <Chip compact>{activeJobs.length}</Chip>
              </View>
              <View style={styles.offerList}>
                {activeJobs.map((booking) => (
                  <HelperRequestCard
                    key={booking.id}
                    booking={booking}
                    busy={busy}
                    onUpdate={(action) => onUpdate(booking.id, action)}
                  />
                ))}
              </View>
            </>
          ) : null}
          {pastRequests.length ? (
            <>
              <View style={styles.requestSectionHeader}>
                <Text variant="titleLarge" style={styles.sectionTitle}>Past requests</Text>
              </View>
              <View style={styles.offerList}>
                {pastRequests.map((booking) => (
                  <HelperRequestCard
                    key={booking.id}
                    booking={booking}
                    busy={busy}
                    onUpdate={(action) => onUpdate(booking.id, action)}
                  />
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
