import { useState } from "react";
import { View } from "react-native";
import { Button, Menu, SegmentedButtons, TextInput } from "react-native-paper";
import type { Offer, Service } from "../types";
import { styles } from "../styles";

export type HelperOfferValues = {
  serviceId: number;
  pricingType: Offer["pricingType"];
  price: number | null;
  notes: string;
};

export function HelperOfferForm({
  services,
  busy,
  onSubmit,
}: {
  services: Service[];
  busy: boolean;
  onSubmit: (values: HelperOfferValues) => void;
}) {
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [serviceMenuVisible, setServiceMenuVisible] = useState(false);
  const [pricingType, setPricingType] = useState<Offer["pricingType"]>("Fixed");
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");

  const selectedService = services.find((service) => service.id === serviceId);
  const numericPrice = price.trim() ? Number(price) : null;
  const priceIsValid = pricingType === "Quote"
    || (numericPrice !== null && Number.isFinite(numericPrice) && numericPrice > 0);

  return (
    <View style={styles.form}>
      <Menu
        visible={serviceMenuVisible}
        onDismiss={() => setServiceMenuVisible(false)}
        anchor={
          <Button
            mode="outlined"
            icon="chevron-down"
            onPress={() => setServiceMenuVisible(true)}
            disabled={!services.length}
            accessibilityLabel="Select a service"
          >
            {selectedService?.name ?? (services.length ? "Choose a service" : "No services available")}
          </Button>
        }
      >
        {services.map((service) => (
          <Menu.Item
            key={service.id}
            title={service.name}
            onPress={() => {
              setServiceId(service.id);
              setServiceMenuVisible(false);
            }}
          />
        ))}
      </Menu>
      <SegmentedButtons
        value={pricingType}
        onValueChange={(value) => setPricingType(value as Offer["pricingType"])}
        buttons={[
          { value: "Fixed", label: "Fixed", accessibilityLabel: "Fixed price" },
          { value: "StartingAt", label: "Starting at", accessibilityLabel: "Starting at price" },
          { value: "Quote", label: "Quote", accessibilityLabel: "Quote pricing" },
        ]}
      />
      {pricingType !== "Quote" ? (
        <TextInput
          label="Price"
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
          mode="outlined"
          accessibilityLabel="Offer price"
        />
      ) : null}
      <TextInput
        label="Offer details (optional)"
        value={notes}
        onChangeText={setNotes}
        maxLength={1000}
        multiline
        mode="outlined"
        accessibilityLabel="Offer details"
      />
      <Button
        mode="contained"
        loading={busy}
        disabled={busy || !selectedService || !priceIsValid}
        onPress={() => {
          if (!serviceId) return;
          onSubmit({
            serviceId,
            pricingType,
            price: pricingType === "Quote" ? null : numericPrice,
            notes: notes.trim(),
          });
        }}
        style={styles.primaryButton}
      >
        Publish service offer
      </Button>
    </View>
  );
}
