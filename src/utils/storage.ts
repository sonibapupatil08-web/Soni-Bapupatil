import type { UserAccount, WorkspaceData } from '../types/marketing';
import { SAMPLE_WORKSPACE_DATA, createBlankWorkspace } from '../data/sampleBusiness';

const USERS_KEY = 'marketmate_users_v1';
const SESSION_KEY = 'marketmate_session_v1';
const WORKSPACE_PREFIX = 'marketmate_ws_v1_';

export const DEMO_USER: UserAccount = {
  id: 'demo-daily-knead',
  ownerName: 'Elena Vance',
  email: 'elena@thedailyknead.example',
  passwordHash: 'demo',
  createdAt: '2026-11-01T08:00:00Z',
};

export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`marketmate:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getRegisteredUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as UserAccount[]) : [];
  } catch {
    return [];
  }
}

export function getActiveSessionUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as UserAccount) : null;
  } catch {
    return null;
  }
}

export function setActiveSessionUser(user: UserAccount | null): void {
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export async function registerBusinessAccount(params: {
  ownerName: string;
  email: string;
  password: string;
  businessName: string;
  location: string;
  seedSample: boolean;
}): Promise<UserAccount> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const users = getRegisteredUsers();
  if (users.some((u) => u.email === normalizedEmail)) {
    throw new Error('An account with that email already exists. Please sign in.');
  }

  const passwordHash = await hashPassword(params.password);
  const newUser: UserAccount = {
    id: `usr-${Date.now()}`,
    ownerName: params.ownerName.trim(),
    email: normalizedEmail,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));

  const initialWorkspace = params.seedSample
    ? {
        ...structuredClone(SAMPLE_WORKSPACE_DATA),
        profile: {
          ...SAMPLE_WORKSPACE_DATA.profile,
          businessName: params.businessName.trim() || SAMPLE_WORKSPACE_DATA.profile.businessName,
          location: params.location.trim() || SAMPLE_WORKSPACE_DATA.profile.location,
        },
      }
    : createBlankWorkspace(params.businessName, params.location);

  saveWorkspace(newUser.id, initialWorkspace);
  setActiveSessionUser(newUser);
  return newUser;
}

export async function signInBusinessAccount(email: string, password: string): Promise<UserAccount> {
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail === DEMO_USER.email) {
    setActiveSessionUser(DEMO_USER);
    return DEMO_USER;
  }
  const users = getRegisteredUsers();
  const found = users.find((u) => u.email === normalizedEmail);
  if (!found) {
    throw new Error('No business account found for this email.');
  }
  const passwordHash = await hashPassword(password);
  if (found.passwordHash !== passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }
  setActiveSessionUser(found);
  return found;
}

export function enterDemoWorkspace(): UserAccount {
  const existing = loadWorkspace(DEMO_USER.id);
  if (!existing) {
    saveWorkspace(DEMO_USER.id, structuredClone(SAMPLE_WORKSPACE_DATA));
  }
  setActiveSessionUser(DEMO_USER);
  return DEMO_USER;
}

export function loadWorkspace(userId: string): WorkspaceData | null {
  try {
    const raw = localStorage.getItem(`${WORKSPACE_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as WorkspaceData) : null;
  } catch {
    return null;
  }
}

export function loadOrInitializeWorkspace(userId: string): WorkspaceData {
  const existing = loadWorkspace(userId);
  if (existing) return existing;
  const fresh = structuredClone(SAMPLE_WORKSPACE_DATA);
  saveWorkspace(userId, fresh);
  return fresh;
}

export function saveWorkspace(userId: string, data: WorkspaceData): void {
  localStorage.setItem(`${WORKSPACE_PREFIX}${userId}`, JSON.stringify(data));
}

export function resetWorkspaceToSample(userId: string): WorkspaceData {
  const fresh = structuredClone(SAMPLE_WORKSPACE_DATA);
  saveWorkspace(userId, fresh);
  return fresh;
}
