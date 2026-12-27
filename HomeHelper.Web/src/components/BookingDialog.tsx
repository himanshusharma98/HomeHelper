import { Button, Dialog, Text } from "react-native-paper";
import { BookingForm } from "./BookingForm";
import { priceLabel } from "../formatters";
import type { Offer } from "../types";
import { styles } from "../styles";

export function BookingDialog({
  offer,
  busy,
  error,
  onDismiss,
  onSubmit,
}: {
  offer: Offer | null;
  busy: boolean;
  error: string;
  onDismiss: () => void;
  onSubmit: (values: { date: string; time: string; address: string; notes: string }) => void;
}) {
  return (
    <Dialog visible={offer !== null} onDismiss={onDismiss} style={styles.dialog}>
      <Dialog.Title>Request a booking</Dialog.Title>
      <Dialog.Content>
        {offer ? (
          <>
            <Text variant="titleMedium" style={styles.bookingServiceName}>{offer.serviceName}</Text>
            <Text variant="bodyMedium" style={styles.dialogIntro}>
              With {offer.helperName} · {priceLabel(offer.price, offer.pricingType)}
            </Text>
          </>
        ) : null}
        {error ? <Text accessibilityRole="alert" style={styles.dialogError}>{error}</Text> : null}
        <BookingForm busy={busy} onSubmit={onSubmit} />
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>Back</Button>
      </Dialog.Actions>
    </Dialog>
  );
}
