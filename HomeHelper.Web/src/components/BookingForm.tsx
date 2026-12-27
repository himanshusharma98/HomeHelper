import { useState } from "react";
import { View } from "react-native";
import { Button, TextInput } from "react-native-paper";
import { styles } from "../styles";

type BookingValues = { date: string; time: string; address: string; notes: string };

export function BookingForm({
  busy,
  onSubmit,
}: {
  busy: boolean;
  onSubmit: (values: BookingValues) => void;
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
