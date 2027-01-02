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
  customerName?: string;
};

export type Service = {
  id: number;
  name: string;
  description: string;
};

export type HelperOffer = {
  id: number;
  serviceId: number;
  serviceName: string;
  pricingType: Offer["pricingType"];
  price: number | null;
  notes: string | null;
  isActive: boolean;
};

export type Screen = "services" | "bookings" | "helper-offers" | "helper-requests";
export type AuthMode = "login" | "register";
