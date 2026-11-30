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
  const first = uniqueNoticeId(eventKey, notices);
  if (first !== stable) {
    throw new TypeError(`notice id for ${eventKey} is not the stable event-key id`);
  }
  const second = uniqueNoticeId(eventKey, [...notices, { id: first }]);
  if (second !== first) {
    throw new TypeError(`re-emitting ${eventKey} changed its notice id`);
  }
  const duplicates = notices.filter((notice) => notice.id === first).length;
  if (duplicates > 1) {
    throw new TypeError(`notices already hold ${duplicates} copies of ${first}`);
  }
}
