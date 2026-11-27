import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];

const app: FirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);

const configWithOptionalDb = firebaseConfig as typeof firebaseConfig & { firestoreDatabaseId?: string };
export const db: Firestore = configWithOptionalDb.firestoreDatabaseId
  ? getFirestore(app, configWithOptionalDb.firestoreDatabaseId)
  : getFirestore(app);

// Keep OAuth access token strictly in memory — never localStorage/sessionStorage
let cachedAccessToken: string | null = null;
let cachedTokenExpiry = 0;

export function getAccessToken(): string | null {
  if (cachedAccessToken && Date.now() < cachedTokenExpiry) {
    return cachedAccessToken;
  }
  return null;
}

export function clearAccessToken(): void {
  cachedAccessToken = null;
  cachedTokenExpiry = 0;
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (!configWithOptionalDb.firestoreDatabaseId) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

export function initAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function googleSignIn(includeDriveScopes = true): Promise<{ user: User; accessToken: string | null }> {
  const provider = new GoogleAuthProvider();
  if (includeDriveScopes) {
    for (const scope of DRIVE_SCOPES) {
      provider.addScope(scope);
    }
    provider.setCustomParameters({ prompt: 'consent' });
  }
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken ?? null;
  if (accessToken) {
    cachedAccessToken = accessToken;
    cachedTokenExpiry = Date.now() + 50 * 60 * 1000;
  }

  // Persist minimal user profile when Firestore database is active
  if (configWithOptionalDb.firestoreDatabaseId && result.user) {
    try {
      await setDoc(
        doc(db, 'users', result.user.uid),
        {
          uid: result.user.uid,
          email: result.user.email ?? '',
          displayName: result.user.displayName ?? 'Operator',
          photoURL: result.user.photoURL ?? '',
          role: 'operator',
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch {
      // Safe non-blocking fallback; backend store remains operational
    }
  }

  return { user: result.user, accessToken };
}

export async function logout(): Promise<void> {
  clearAccessToken();
  await signOut(auth);
}

export async function syncWorkspaceToFirestore(uid: string, payload: Record<string, unknown>): Promise<void> {
  if (!configWithOptionalDb.firestoreDatabaseId || !uid) return;
  try {
    await setDoc(
      doc(db, 'users', uid, 'workspace', 'state'),
      { ...payload, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  } catch {
    // Silent fallback when cross-project DB is unavailable
  }
}
