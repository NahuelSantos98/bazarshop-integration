export type WebhookInboxEntry = {
  id: string;
  receivedAt: string;
  eventId?: string;
  eventType?: string;
  signatureVerified: boolean;
  payload: unknown;
};

const MAX_ENTRIES = 100;

type InboxGlobal = {
  webhookInboxEntries?: WebhookInboxEntry[];
};

const store = globalThis as typeof globalThis & InboxGlobal;

function getEntries(): WebhookInboxEntry[] {
  if (!store.webhookInboxEntries) {
    store.webhookInboxEntries = [];
  }
  return store.webhookInboxEntries;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function addWebhookEvent(
  entry: Omit<WebhookInboxEntry, "id">
): WebhookInboxEntry {
  const full: WebhookInboxEntry = {
    id: uid(),
    ...entry,
  };

  const entries = getEntries();
  store.webhookInboxEntries = [full, ...entries].slice(0, MAX_ENTRIES);
  return full;
}

export function getWebhookInbox(): WebhookInboxEntry[] {
  return getEntries();
}

export function clearWebhookInbox(): void {
  store.webhookInboxEntries = [];
}
