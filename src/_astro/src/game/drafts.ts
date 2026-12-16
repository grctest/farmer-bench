/**
 * Per-action form drafts. A dialog that closes or reloads keeps what the
 * player typed until they submit, start fresh, or clear the draft.
 */
import type { JsonValue } from 'type-fest';

// @lat: [[web-client#Web client#Game logic#Action drafts]]
export interface ActionDraft {
  readonly targetId?: string;
  readonly values: Record<string, unknown>;
}

export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function draftKey(actionId: string): string {
  return `farmbench:game:draft:${actionId}`;
}

export function loadDraft(
  storage: DraftStorage,
  actionId: string,
): ActionDraft | undefined {
  try {
    const raw = storage.getItem(draftKey(actionId));
    if (raw === null) return undefined;
    const parsed: JsonValue = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return undefined;
    const record = parsed as Record<string, unknown>;
    const values =
      typeof record['values'] === 'object' && record['values'] !== null
        ? (record['values'] as Record<string, unknown>)
        : {};
    return {
      ...(typeof record['targetId'] === 'string'
        ? { targetId: record['targetId'] }
        : {}),
      values,
    };
  } catch {
    return undefined;
  }
}

export function saveDraft(
  storage: DraftStorage,
  actionId: string,
  draft: ActionDraft,
): void {
  try {
    storage.setItem(draftKey(actionId), JSON.stringify(draft));
  } catch {
    // Storage can be full or blocked; a lost draft is not a game error.
  }
}

export function clearDraft(storage: DraftStorage, actionId: string): void {
  try {
    storage.removeItem(draftKey(actionId));
  } catch {
    // ignore storage failures
  }
}
