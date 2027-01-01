/**
 * Notice dedup stable-id validity (12-F2).
 */
import { stableNoticeId, uniqueNoticeId } from '../../core/ids.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Records and logbooks]]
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
  notices: readonly {
    readonly id: string;
    /** Event key explicitly recorded by the emitter; ids are event keys otherwise. */
    readonly eventKey?: string;
  }[],
): NoticeDedupReport {
  const ids = notices.map((notice) => notice.id);
  const byEventKey = new Map<string, string[]>();
  for (const notice of notices) {
    const eventKey = notice.eventKey ?? notice.id;
    const group = byEventKey.get(eventKey);
    if (group === undefined) {
      byEventKey.set(eventKey, [notice.id]);
    } else if (!group.includes(notice.id)) {
      group.push(notice.id);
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
 * Asserts re-emitting one event key yields the same notice id. Pure read check:
 * the first emission must resolve to the key-derived stable id, a second against
 * a list already holding it must resolve to the same id (never a `-2` twin), and
 * the supplied list must not already hold a duplicate. Throws `TypeError` on drift.
 */
export function assertNoticeStableIdReemission(
  eventKey: string,
  notices: readonly { readonly id: string; readonly eventKey?: string }[] = [],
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
  // Distinct events can legitimately share a base and receive a `-2` collision
  // suffix; they are not re-emissions. Only an explicit eventKey that produced
  // a different id is a stable-id drift.
  const drifted = notices.filter(
    (notice) => notice.eventKey === eventKey && notice.id !== stable,
  );
  if (drifted.length > 0) {
    throw new TypeError(`re-emitting ${eventKey} changed its notice id`);
  }
}
