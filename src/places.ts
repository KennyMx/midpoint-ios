import { getFunctions, httpsCallable } from 'firebase/functions';
import { connectCloud } from './firebase';
import { Point } from './geo';

export type VenueKind = 'cafe' | 'restaurant' | 'park';
export type Venue = { id: string; name: string; address: string; url: string };

export async function findVenues(point: Point, kind: VenueKind) {
  const { app } = await connectCloud();
  const search = httpsCallable<Point & { kind: VenueKind }, Venue[]>(getFunctions(app), 'findVenues');
  return (await search({ ...point, kind })).data;
}
