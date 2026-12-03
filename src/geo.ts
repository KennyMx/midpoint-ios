export type Point = { latitude: number; longitude: number };
export type Person = Point & { id: string; name: string };

export function parsePoint(latitude: string, longitude: string): Point | null {
  if (!latitude.trim() || !longitude.trim()) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null;
  }
  return { latitude: lat, longitude: lng };
}

export function midpoint(points: Point[]): Point | null {
  const rad = Math.PI / 180;
  const vector = points.reduce((sum, point) => {
    const lat = point.latitude * rad;
    const lng = point.longitude * rad;
    return {
      x: sum.x + Math.cos(lat) * Math.cos(lng),
      y: sum.y + Math.cos(lat) * Math.sin(lng),
      z: sum.z + Math.sin(lat),
    };
  }, { x: 0, y: 0, z: 0 });
  if (Math.hypot(vector.x, vector.y, vector.z) < 1e-10) return null;
  return {
    latitude: Math.atan2(vector.z, Math.hypot(vector.x, vector.y)) / rad,
    longitude: Math.atan2(vector.y, vector.x) / rad,
  };
}

export function mapSearch(query: string, placeId?: string) {
  const id = placeId ? '&query_place_id=' + encodeURIComponent(placeId) : '';
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query) + id;
}

export function pointLabel(point: Point) {
  return point.latitude.toFixed(5) + ', ' + point.longitude.toFixed(5);
}
