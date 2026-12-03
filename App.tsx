import { randomUUID } from 'expo-crypto';
import { useEffect, useState } from 'react';
import { Linking, Share, StyleSheet, View } from 'react-native';
import { cloudEnabled } from './src/firebase';
import { mapSearch, midpoint, parsePoint, Person, pointLabel } from './src/geo';
import { findAddress, getDevicePoint } from './src/location';
import { findVenues, Venue, VenueKind } from './src/places';
import { createSession, joinSession, pickVenue, publishPoint, removePoint, Session, watchSession } from './src/session';
import { Action, Body, Card, Field, Heading, Screen } from './src/ui';

const kinds: { kind: VenueKind; label: string }[] = [
  { kind: 'cafe', label: 'Cafés' },
  { kind: 'restaurant', label: 'Restaurants' },
  { kind: 'park', label: 'Parks' },
];

export default function App() {
  const [localPeople, setLocalPeople] = useState<Person[]>([]);
  const [sharedPeople, setSharedPeople] = useState<Person[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [invite, setInvite] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [picked, setPicked] = useState('');
  const [venues, setVenues] = useState<{ center: string; items: Venue[] }>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [syncError, setSyncError] = useState(false);

  const people = session ? sharedPeople : localPeople;
  const center = people.length >= 2 ? midpoint(people) : null;
  const centerLabel = center ? pointLabel(center) : '';
  const matchingVenues = centerLabel && venues?.center === centerLabel ? venues.items : null;

  useEffect(() => {
    if (!session) return;
    let active = true;
    let stop: (() => void) | undefined;
    const onError = () => { if (active) setSyncError(true); };
    watchSession(
      session,
      (participants) => { if (active) setSharedPeople(participants); },
      (placeId) => { if (active) setPicked(placeId); },
      onError,
    ).then((cleanup) => {
      if (active) stop = cleanup;
      else cleanup();
    }).catch(onError);
    return () => {
      active = false;
      stop?.();
    };
  }, [session]);

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setNotice('');
    try {
      await task();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function open(url: string) {
    void run(() => Linking.openURL(url));
  }

  function changeSession(next: Session | null) {
    setSharedPeople([]);
    setPicked('');
    setSyncError(false);
    setVenues(undefined);
    setSession(next);
  }

  async function addPoint() {
    const label = name.trim();
    if (!label) throw new Error('Enter a name for this starting point.');
    const point = latitude.trim() || longitude.trim()
      ? parsePoint(latitude, longitude)
      : address.trim() ? await findAddress(address.trim()) : null;
    if (!point) throw new Error('Enter an address or valid latitude and longitude.');
    if (session) await publishPoint(session, label, point);
    else setLocalPeople((current) => [...current, { id: randomUUID(), name: label, ...point }]);
    setName('');
    setAddress('');
    setLatitude('');
    setLongitude('');
  }

  return (
    <Screen title="Midpoint" subtitle="Add your starting points and find somewhere in between.">
      <Card>
        <Heading>{session ? 'Shared meetup' : 'Plan with friends'}</Heading>
        {session ? (
          <>
            <Body>Anyone with the invite code can view the shared starting points for 24 hours.</Body>
            <Action label="Share invite code" disabled={busy} onPress={() => void run(() => Share.share({ message: session.code }))} />
            <Action label="Back to local plan" quiet disabled={busy} onPress={() => changeSession(null)} />
            {syncError && <Body>Live updates stopped. Check the connection or start a new meetup if the invite expired.</Body>}
          </>
        ) : cloudEnabled ? (
          <>
            <Action label="Create shared meetup" disabled={busy} onPress={() => void run(async () => changeSession(await createSession()))} />
            <Field label="Invite code" value={invite} onChangeText={setInvite} autoCapitalize="none" autoCorrect={false} />
            <Action label="Join meetup" quiet disabled={busy || !invite.trim()} onPress={() => void run(async () => changeSession(await joinSession(invite)))} />
          </>
        ) : <Body>Start with a local plan. Firebase setup enables shared meetups and in-app venue search.</Body>}
      </Card>
      <Card>
        <Heading>{session ? 'Share your starting point' : 'Add a starting point'}</Heading>
        <Field label="Name" value={name} onChangeText={setName} maxLength={40} />
        <Field label="Street address and city" value={address} onChangeText={(value) => {
          setAddress(value);
          if (value) { setLatitude(''); setLongitude(''); }
        }} />
        <View style={styles.row}>
          <View style={styles.column}><Field label="Latitude" value={latitude} onChangeText={(value) => {
            setLatitude(value);
            if (value) setAddress('');
          }} keyboardType="numbers-and-punctuation" /></View>
          <View style={styles.column}><Field label="Longitude" value={longitude} onChangeText={(value) => {
            setLongitude(value);
            if (value) setAddress('');
          }} keyboardType="numbers-and-punctuation" /></View>
        </View>
        <Action label="Use my location" quiet disabled={busy} onPress={() => void run(async () => {
          const point = await getDevicePoint();
          setLatitude(String(point.latitude));
          setLongitude(String(point.longitude));
          setAddress('');
        })} />
        <Action label={session ? 'Share or update my location' : 'Add starting point'} disabled={busy} onPress={() => void run(addPoint)} />
      </Card>
      {notice ? <Body>{notice}</Body> : null}
      {busy && <Body>Working…</Body>}
      {people.length > 0 && (
        <Card>
          <Heading>Starting points</Heading>
          {people.map((person) => (
            <View key={person.id} style={styles.person}>
              <Body>{person.name} · {pointLabel(person)}</Body>
              {(!session || session.uid === person.id) && (
                <Action label={'Remove ' + person.name} quiet disabled={busy} onPress={() => {
                  if (session) void run(() => removePoint(session));
                  else setLocalPeople((current) => current.filter((entry) => entry.id !== person.id));
                }} />
              )}
            </View>
          ))}
        </Card>
      )}
      {center ? (
        <Card>
          <Heading>Meet near here</Heading>
          <Body>{centerLabel}</Body>
          <Action label="Open midpoint in Google Maps" quiet disabled={busy} onPress={() => open(mapSearch(centerLabel))} />
          <View style={styles.row}>
            {kinds.map(({ kind, label }) => (
              <Action key={kind} label={label} disabled={busy} onPress={() => {
                if (!cloudEnabled) {
                  open(mapSearch(label + ' near ' + centerLabel));
                  return;
                }
                void run(async () => {
                  setVenues(undefined);
                  setVenues({ center: centerLabel, items: await findVenues(center, kind) });
                });
              }} />
            ))}
          </View>
          {session && picked ? <Action label="Open the shared venue in Google Maps" quiet disabled={busy} onPress={() => open(mapSearch(centerLabel, picked))} /> : null}
          {matchingVenues?.length === 0 && <Body>No venues found in this category nearby.</Body>}
          {matchingVenues?.length ? <Body>Results from Google Maps</Body> : null}
          {matchingVenues?.map((venue) => (
            <View key={venue.id} style={styles.person}>
              <Heading>{venue.name}</Heading>
              <Body>{venue.address}</Body>
              <Action label="Open venue in Google Maps" quiet disabled={busy} onPress={() => open(venue.url || mapSearch(venue.address || centerLabel, venue.id))} />
              {session && people.some((person) => person.id === session.uid) && (
                <Action label="Suggest to this meetup" quiet disabled={busy} onPress={() => void run(() => pickVenue(session, venue.id))} />
              )}
            </View>
          ))}
        </Card>
      ) : <Body>{people.length < 2 ? 'Add two starting points to calculate a midpoint.' : 'These starting points have no single geographic midpoint.'}</Body>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  column: { flex: 1, minWidth: 90 },
  person: { gap: 6, paddingVertical: 4 },
});
