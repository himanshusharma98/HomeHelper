import { MaterialCommunityIcons } from "@expo/vector-icons";
import { View } from "react-native";
import {
  Avatar,
  Button,
  Card,
  Chip,
  Divider,
  Text,
} from "react-native-paper";
import { priceLabel, serviceIcon } from "../formatters";
import type { Offer } from "../types";
import { styles } from "../styles";

export function OfferCard({ offer, onBook }: { offer: Offer; onBook: () => void }) {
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
          <Button
            mode="contained"
            icon={({ size, color }) => <MaterialCommunityIcons name="calendar-plus" size={size} color={color} />}
            onPress={onBook}
            accessibilityLabel={`Request ${offer.serviceName}`}
          >
            Request
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}
