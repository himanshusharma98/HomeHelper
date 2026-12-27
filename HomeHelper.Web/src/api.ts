import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { User } from "./types";

const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_URL
  ?? (Platform.OS === "android"
    ? "http://10.0.2.2:5046"
    : "https://localhost:7204");

export async function readSavedUser(): Promise<User | null> {
  let savedUser: string | null;
  if (Platform.OS === "web") {
    savedUser = window.sessionStorage.getItem("homehelper.user");
  } else {
    savedUser = await SecureStore.getItemAsync("homehelper.user");
  }
  if (!savedUser) return null;

  try {
    const parsed = JSON.parse(savedUser) as User;
    return parsed.token && parsed.userId && parsed.role ? parsed : null;
  } catch {
    await clearSavedUser();
    return null;
  }
}

export async function writeSavedUser(user: User) {
  const savedUser = JSON.stringify(user);
  if (Platform.OS === "web") {
    window.sessionStorage.setItem("homehelper.user", savedUser);
    return;
  }
  await SecureStore.setItemAsync("homehelper.user", savedUser);
}

export async function clearSavedUser() {
  if (Platform.OS === "web") {
    window.sessionStorage.removeItem("homehelper.user");
    return;
  }
  await SecureStore.deleteItemAsync("homehelper.user");
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers });
  } catch {
    throw new Error("Could not connect to HomeHelper. Check that the API is running and the API URL is configured.");
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null) as
      | { message?: string; errors?: string[]; title?: string }
      | null;
    throw new Error(
      body?.message
      ?? body?.errors?.join(" ")
      ?? body?.title
      ?? `Request failed (${response.status}).`,
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
