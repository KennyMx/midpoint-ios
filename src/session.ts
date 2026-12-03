import { randomUUID } from 'expo-crypto';
import { collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { connectCloud } from './firebase';
import { Person, Point } from './geo';

export type Session = { code: string; uid: string };
const codePattern = /^[0-9a-f]{32}$/;

export async function createSession(): Promise<Session> {
  const { db, uid } = await connectCloud();
  const code = randomUUID().replace(/-/g, '');
  await setDoc(doc(db, 'meetups', code), { owner: uid, createdAt: serverTimestamp(), placeId: '' });
  return { code, uid };
}

export async function joinSession(invite: string): Promise<Session> {
  const code = invite.trim().toLowerCase();
  if (!codePattern.test(code)) throw new Error('Paste the full 32-character invite code.');
  const { db, uid } = await connectCloud();
  const meetup = await getDoc(doc(db, 'meetups', code));
  if (!meetup.exists()) throw new Error('This meetup is unavailable.');
  return { code, uid };
}

export async function publishPoint(session: Session, name: string, point: Point) {
  const { db } = await connectCloud();
  await setDoc(doc(db, 'meetups', session.code, 'people', session.uid), { name, ...point });
}

export async function removePoint(session: Session) {
  const { db } = await connectCloud();
  await deleteDoc(doc(db, 'meetups', session.code, 'people', session.uid));
}

export async function pickVenue(session: Session, placeId: string) {
  const { db } = await connectCloud();
  await updateDoc(doc(db, 'meetups', session.code), { placeId });
}

export async function watchSession(
  session: Session,
  onPeople: (people: Person[]) => void,
  onPlace: (placeId: string) => void,
  onError: () => void,
) {
  const { db } = await connectCloud();
  const meetup = doc(db, 'meetups', session.code);
  const stopPeople = onSnapshot(collection(meetup, 'people'), (snapshot) => {
    onPeople(snapshot.docs.map((entry) => ({ id: entry.id, ...(entry.data() as Omit<Person, 'id'>) })));
  }, onError);
  const stopMeetup = onSnapshot(meetup, (snapshot) => onPlace(snapshot.data()?.placeId ?? ''), onError);
  return () => {
    stopPeople();
    stopMeetup();
  };
}
