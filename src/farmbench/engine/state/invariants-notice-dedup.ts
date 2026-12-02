/**
 * Notice dedup stable-id validity (12-F2).
 *
 * Purpose: pin the convention that a notice id is derived only from its event
 * key, so re-emitting the same settlement event resolves to one id and a
 * dedupe-by-id caller keeps exactly one notice. Owner: state invariants;
 * Sync: mirrors core ids `stableNoticeId` / `uniqueNoticeId`; no registry is
 * invented and no notice is written.
 */
import { stableNoticeId, uniqueNoticeId } from '../../core/ids.ts';

export interface NoticeDedupFinding {
  readonly eventKey: string;
  readonly ids: readonly string[];
}

export interface NoticeDedupReport {
  readonly total: number;
  readonly uniqueIds: number;
  readonly suffixedTwins: readonly NoticeDedupFinding[];
}

export function noticeDedupReport(
  notices: readonly { readonly id: string }[],
): NoticeDedupReport {
  const ids = notices.map((notice) => notice.id);
  const byEventKey = new Map<string, string[]>();
  for (const id of ids) {
    const eventKey = id.replace(/-\d+$/, '');
    const group = byEventKey.get(eventKey);
    if (group === undefined) {
      byEventKey.set(eventKey, [id]);
    } else if (!group.includes(id)) {
      group.push(id);
    }
  }
  const suffixedTwins = [...byEventKey.entries()]
    .filter(([, group]) => group.length > 1)
    .map(([eventKey, group]) => ({ eventKey, ids: [...group].sort() }))
    .sort((left, right) =>
      left.eventKey < right.eventKey
        ? -1
        : left.eventKey > right.eventKey
          ? 1
          : 0,
    );
  return {
    total: notices.length,
    uniqueIds: new Set(ids).size,
    suffixedTwins,
  };
}

/**
 * Asserts that re-emitting one event key yields the same notice id.
 *
 * Pure read check: the first emission must resolve to the key-derived stable
 * id, a second emission against a list already holding that id must resolve to
 * the same id (never a `-2` twin), and the supplied list must not already hold
 * a duplicate of it. Throws `TypeError` on the first drift, returns void when
 * the stable-id convention holds.
 */
export function assertNoticeStableIdReemission(
  eventKey: string,
  notices: readonly { readonly id: string }[] = [],
): void {
  const stable = stableNoticeId(eventKey);
  const withoutStable = notices.filter((notice) => notice.id !== stable);
  if (uniqueNoticeId(eventKey, withoutStable) !== stable) {
    throw new TypeError(
      `notice id for ${eventKey} is not the stable event-key id`,
    );
  }
  const duplicates = notices.filter((notice) => notice.id === stable).length;
  if (duplicates > 1) {
    throw new TypeError(
      `notices already hold ${duplicates} copies of ${stable}`,
    );
  }
  const twin = noticeDedupReport(notices).suffixedTwins.find(
    (finding) => finding.eventKey === stable,
  );
  if (twin !== undefined) {
    throw new TypeError(`re-emitting ${eventKey} changed its notice id`);
  }
}
