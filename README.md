# Midpoint

An Expo iOS app for finding a geographic meeting point. Add two or more starting points by address, coordinates, or your current location. Midpoint calculates the center on a sphere and opens it in Google Maps. The result uses geographic distance and does not estimate travel times.

## Run locally

Use Node 24.12 or newer from the Node 24 LTS line.

```sh
npm ci
npm start
```

Open the project in Expo Go or use `npm run ios` with an iOS simulator. Try `49.2827, -123.1207` and `49.2460, -123.1162` as two separate starting points. Local planning and Google Maps links work without service credentials. Address lookup and location access use the iOS location provider.

## Optional Firebase and Places setup

1. Create a Firebase project and register a web app. Enable Anonymous Authentication and create a Firestore database. Copy `.env.example` to `.env.local` and fill in the three Firebase web configuration values.
2. Deploy the rules with `firebase deploy --only firestore:rules --project YOUR_PROJECT_ID`. Create a meetup on one device and share its code to join from another. Each device can update or remove its own shared starting point. Anyone with the invite code can see shared points for 24 hours. Expiration blocks reads and updates but does not delete Firestore data.
3. To enable in-app venue search, enable Places API (New) and billing for the Google Cloud project. Enable Cloud Functions billing in Firebase and use a Places API key restricted to Places API (New). Set the key with `firebase functions:secrets:set GOOGLE_PLACES_API_KEY --project YOUR_PROJECT_ID`, then run `npm ci --prefix functions` and `firebase deploy --only functions --project YOUR_PROJECT_ID`. Restart Expo after changing environment values.
4. Use Cafés, Restaurants, or Parks to search around the center. Shared venue suggestions synchronize the selected Google place ID.

Use a dedicated Firebase project for this repo because deploying Firestore rules replaces the active ruleset. The Maps secret stays in Cloud Functions. No device location is shared until a participant explicitly selects **Share or update my location**.

## Checks

```sh
npm run typecheck
npm test
npm run bundle:ios
```
