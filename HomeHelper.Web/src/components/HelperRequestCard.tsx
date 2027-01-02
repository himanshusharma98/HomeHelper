import { View } from "react-native";
import { Button, Card, Chip, Divider, Text } from "react-native-paper";
import { priceLabel } from "../formatters";
import type { Booking, Offer } from "../types";
import { styles } from "../styles";

export function HelperRequestCard({
  booking,
  busy,
  onUpdate,
}: {
  booking: Booking;
  busy: boolean;
  onUpdate: (action: "accept" | "decline" | "complete") => void;
}) {
  return (
    <Card mode="outlined" style={styles.card}>
      <Card.Content style={styles.cardContent}>
        <View style={styles.bookingHeader}>
          <View style={styles.cardTitleGroup}>
            <Text variant="labelSmall" style={styles.bookingRef}>REQUEST #{booking.id}</Text>
            <Text variant="titleMedium" style={styles.serviceName}>{booking.serviceName}</Text>
          </View>
          <Chip compact>{booking.status}</Chip>
        </View>
        <Divider style={styles.divider} />
        <Text variant="bodyMedium" style={styles.bookingDetailText}>Customer: {booking.customerName}</Text>
        <Text variant="bodyMedium" style={styles.bookingDetailText}>
          {new Date(booking.scheduledAtUtc).toLocaleString()}
        </Text>
        <Text variant="bodyMedium" style={styles.bookingDetailText}>{booking.address}</Text>
        {booking.notes ? <Text variant="bodySmall" style={styles.offerNotes}>Notes: {booking.notes}</Text> : null}
        <View style={styles.cardFooter}>
          <Text variant="titleSmall" style={styles.price}>
            {priceLabel(booking.priceAtBooking, booking.pricingType as Offer["pricingType"])}
          </Text>
          <View style={styles.requestActions}>
            {booking.status === "Pending" ? (
              <>
                <Button mode="text" disabled={busy} onPress={() => onUpdate("decline")}>Decline</Button>
                <Button mode="contained" disabled={busy} onPress={() => onUpdate("accept")}>Accept</Button>
              </>
            ) : booking.status === "Accepted" ? (
              <Button mode="contained" disabled={busy} onPress={() => onUpdate("complete")}>Mark complete</Button>
            ) : null}
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}
