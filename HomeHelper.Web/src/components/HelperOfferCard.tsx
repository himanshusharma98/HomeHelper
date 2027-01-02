import { View } from "react-native";
import { Button, Card, Chip, Divider, Text } from "react-native-paper";
import { priceLabel } from "../formatters";
import type { HelperOffer } from "../types";
import { styles } from "../styles";

export function HelperOfferCard({
  offer,
  busy,
  onDeactivate,
}: {
  offer: HelperOffer;
  busy: boolean;
  onDeactivate: () => void;
}) {
  return (
    <Card mode="outlined" style={styles.card}>
      <Card.Content style={styles.cardContent}>
        <View style={styles.bookingHeader}>
          <Text variant="titleMedium" style={styles.serviceName}>{offer.serviceName}</Text>
          <Chip compact>{offer.isActive ? "Active" : "Inactive"}</Chip>
        </View>
        {offer.notes ? <Text variant="bodyMedium" style={styles.description}>{offer.notes}</Text> : null}
        <Divider style={styles.divider} />
        <View style={styles.cardFooter}>
          <Text variant="titleMedium" style={styles.price}>
            {priceLabel(offer.price, offer.pricingType)}
          </Text>
          {offer.isActive ? (
            <Button
              mode="text"
              textColor="#8D493D"
              disabled={busy}
              onPress={onDeactivate}
            >
              Deactivate
            </Button>
          ) : null}
        </View>
      </Card.Content>
    </Card>
  );
}
