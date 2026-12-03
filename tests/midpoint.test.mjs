import assert from 'node:assert/strict';
import test from 'node:test';
import { mapSearch, midpoint, parsePoint } from '../src/geo.ts';

test('accepts zero and rejects empty or out-of-range coordinates', () => {
  assert.deepEqual(parsePoint('0', '0'), { latitude: 0, longitude: 0 });
  assert.equal(parsePoint('', '0'), null);
  assert.equal(parsePoint('91', '0'), null);
  assert.equal(parsePoint('0', '-181'), null);
});

test('finds the midpoint across the international date line', () => {
  const result = midpoint([{ latitude: 0, longitude: 179 }, { latitude: 0, longitude: -179 }]);
  assert.equal(result.latitude, 0);
  assert.equal(Math.abs(result.longitude), 180);
});

test('returns no center for antipodal points', () => {
  assert.equal(midpoint([{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 180 }]), null);
});

test('preserves the selected venue when opening Google Maps', () => {
  const params = new URL(mapSearch('0, 180', 'place+id')).searchParams;
  assert.equal(params.get('query'), '0, 180');
  assert.equal(params.get('query_place_id'), 'place+id');
});
