import { MaterialCommunityIcons } from "@expo/vector-icons";
import { View } from "react-native";
import { Button, Card, Chip, Divider, Text } from "react-native-paper";
import { priceLabel } from "../formatters";
import type { Booking, Offer } from "../types";
import { styles } from "../styles";

const statusColors: Record<Booking["status"], { bg: string; text: string }> = {
  Pending: { bg: "#FFF1D7", text: "#79571F" },
  Accepted: { bg: "#DDEBDD", text: "#2E5738" },
  Declined: { bg: "#F9E2DE", text: "#873A32" },
  Cancelled: { bg: "#ECEEEA", text: "#5E665F" },
  Completed: { bg: "#DDEBDD", text: "#2E5738" },
};

export function BookingCard({
  booking,
  busy,
  onCancel,
}: {
  booking: Booking;
  busy: boolean;
  onCancel: () => void;
}) {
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
