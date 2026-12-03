const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { defineSecret } = require('firebase-functions/params');
const { HttpsError, onCall } = require('firebase-functions/v2/https');

initializeApp();
const mapsKey = defineSecret('GOOGLE_PLACES_API_KEY');
const venueTypes = ['cafe', 'restaurant', 'park'];

exports.findVenues = onCall({ secrets: [mapsKey], maxInstances: 5, timeoutSeconds: 15 }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to look up venues.');
  const { latitude, longitude, kind } = request.data ?? {};
  if (
    !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
    !venueTypes.includes(kind)
  ) {
    throw new HttpsError('invalid-argument', 'Provide a valid point and venue category.');
  }

  const db = getFirestore();
  const quota = db.collection('placesRateLimits').doc(request.auth.uid);
  await db.runTransaction(async (transaction) => {
    const now = Date.now();
    const lastRequest = (await transaction.get(quota)).data()?.lastRequest ?? 0;
    if (now - lastRequest < 5000) throw new HttpsError('resource-exhausted', 'Wait a few seconds and retry.');
    transaction.set(quota, { lastRequest: now });
  });

  let response;
  try {
    response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': mapsKey.value(),
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.googleMapsUri',
      },
      body: JSON.stringify({
        includedTypes: [kind],
        maxResultCount: 6,
        rankPreference: 'DISTANCE',
        locationRestriction: { circle: { center: { latitude, longitude }, radius: 1800 } },
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new HttpsError('unavailable', 'Venue search is temporarily unavailable.');
  }
  if (!response.ok) throw new HttpsError('unavailable', 'Google Places is temporarily unavailable.');
  const { places = [] } = await response.json();
  return places.map((place) => ({
    id: place.id,
    name: place.displayName?.text ?? 'Nearby venue',
    address: place.formattedAddress ?? '',
    url: place.googleMapsUri ?? '',
  }));
});
