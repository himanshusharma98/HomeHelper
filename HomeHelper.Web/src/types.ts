export type User = {
  token: string;
  userId: string;
  fullName: string;
  email: string;
  role: string;
};

export type Offer = {
  id: number;
  serviceId: number;
  serviceName: string;
  serviceDescription: string;
  helperName: string;
  pricingType: "Fixed" | "StartingAt" | "Quote";
  price: number | null;
  notes: string | null;
};

export type Booking = {
  id: number;
  helperServiceId: number;
  serviceName: string;
  helperName: string;
  scheduledAtUtc: string;
  address: string;
  notes: string | null;
  pricingType: string;
  priceAtBooking: number | null;
  status: "Pending" | "Accepted" | "Declined" | "Cancelled" | "Completed";
  createdAtUtc: string;
};

export type Screen = "services" | "bookings";
export type AuthMode = "login" | "register";
