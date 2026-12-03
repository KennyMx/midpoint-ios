import * as Location from 'expo-location';
import { Point } from './geo';

export async function getDevicePoint(): Promise<Point> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error('Location access is off. You can still enter a starting point.');
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: coords.latitude, longitude: coords.longitude };
}

export async function findAddress(address: string): Promise<Point> {
  const result = (await Location.geocodeAsync(address))[0];
  if (!result) throw new Error('That address could not be found. Try adding the city or postal code.');
  return { latitude: result.latitude, longitude: result.longitude };
}
