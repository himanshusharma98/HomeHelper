# HomeHelper App

Cross-platform customer app built with Expo, React Native, and React Native Paper's Material 3 design system. The same interface runs on web, Android, and iOS.

## Code organization

- `App.tsx` coordinates app state, API actions, and screen navigation.
- `src/components/` contains the authentication and booking dialogs, forms, cards, and service/booking lists.
- `src/api.ts` handles API requests and platform-specific session storage.
- `src/styles.ts`, `src/theme.tsx`, `src/types.ts`, and `src/formatters.ts` hold shared styles, theme, types, and display helpers.

## Run the web app

1. Start `HomeHelper.API` in Visual Studio with the **https** profile.
2. From this directory, install packages and start Expo:

   ```bash
   npm ci
   npm run web
   ```

3. Open the local URL printed by Expo (usually `http://localhost:8081`).

The API allows the local Expo web origin in Development. Keep the API running while using the app.

## Run on phones and simulators

Install the Expo Go app on a phone, or set up an Android emulator/iOS simulator, then run:

```bash
npm start
```

Scan the QR code with Expo Go, or press `a` for Android / `i` for the iOS simulator. iOS simulator builds require macOS. The Android emulator default uses `http://10.0.2.2:5046`; run the API with its **http** profile for this local setup. Web and iOS Simulator use `https://localhost:7204`. To reach a locally running API from a physical phone, set `EXPO_PUBLIC_API_URL` to an HTTPS URL reachable on your LAN and use a trusted certificate.

The app supports customer and helper registration/sign-in, and signed-in users can switch roles from the app bar. Switching roles adds the selected role to that account, so the same login can be used as both a customer and a helper. Customers can browse active offers, create booking requests, view bookings, and cancel pending requests. Helpers can publish/deactivate offers and review, accept, decline, and complete booking requests. Mobile tokens are stored using Expo SecureStore; web tokens use session storage. No JWT key or other server secret is bundled into the app.

The helper workspace has responsive desktop navigation and a request dashboard. Earnings, messaging, calendar, and ratings are not included because the API does not currently provide those features.

For production, deploy the API at a trusted HTTPS URL and set `EXPO_PUBLIC_API_URL` at build time. Configure only the required web origins in the API's `Cors:AllowedOrigins` setting. Native apps do not use browser CORS.
