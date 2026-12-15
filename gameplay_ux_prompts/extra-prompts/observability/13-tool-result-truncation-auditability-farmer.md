# Tool-result-truncation-auditability farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md`. Focus: the Large Read experience - an oversized tool result shortened into an auditable digest and preview that still preserves decision-critical fields.

## Player fantasy

You ask for a wide field read - every zone, every pen, every cell - and the answer is too big to hand back whole. Instead of a silent cut, you get an honest receipt: this was shortened, here is how many bytes, here is the limit, here is a digest you can verify, here is the critical part kept intact, and here is a preview of what remains. You can act on it or narrow the read, and you never mistake a shortened answer for the whole farm.

## Goals

- **Say it was bounded**: before the player relies on a large read, the card states the size limit and that the read was shortened.
- **Be conservative**: the size estimate over-counts before serialization, so a payload that estimates under the cap is guaranteed to fit.
- **Carry the receipt**: a shortened result shows `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`.
- **Verify the digest**: the player can recompute or compare the digest against the original read.
- **Keep the critical**: critical alerts, deadlines and enabling tools survive truncation, and any loss is flagged.
- **Stay honest afterwards**: cached observations and read-only projections do not reintroduce untruncated or stale data.
- **Offer a next step**: narrow the read, page it, or act on the critical part.

## Where it appears

- **Guided Farm:** the Large Read card on the farm desk, the field-zone read result, the critical-only view, the digest chip, the preview drawer, and the "narrow this read" action.
- **Guided Farm:** a journal note whenever a read was bounded, with a link to the receipt.
- **Manual:** the raw result panel with the full receipt fields, a digest verify action, and the size-limit line.
- **AI cockpit:** the job view shows every bounded read - bytes, limit, digest, critical fields kept and the cached view that followed.

## Core loop

1. **Notice** the "shortened" banner on a large read.
2. **Open** the receipt: bytes, limit, digest, critical and preview.
3. **Check** the critical part - alerts, deadlines, enabling tools - before acting.
4. **Choose** to act on the critical part, narrow the read, or page through the rest.
5. **Verify** the digest if the player wants proof.
6. **See** the narrower read return whole, or the action settle.
7. **Review** the journal note and the cached view that follows.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open large read | Farm desk | Zone / pen / herd | Bounded result with receipt and preview |
| View critical only | Receipt | - | Keeps alerts, deadlines and enabling tools |
| Narrow the read | Receipt | Zone, page size | Requests a smaller result that fits whole |
| Page the read | Receipt | Cursor | Walks the original set page by page |
| Verify digest | Receipt | Digest | Recomputes against the original and shows match or mismatch |
| Copy receipt | Receipt menu | - | Copies bytes, limit and digest for a report |

- The narrow form takes a zone from the served zone list (never a typed id) and a page size bounded to the published cap with a default, and it shows the estimated next size before the request.

## Screens and panels

- **Large Read card:** "This read was shortened - 48.2k of a 32k limit." with a receipt icon.
- **Receipt strip:** `bytes`, `limit`, `digest` (short form with copy), `critical` count and `preview` length.
- **Critical panel:** the alerts, deadlines and enabling tools that survived, each actionable.
- **Preview drawer:** the first lines of the payload with "showing N of M characters" and a page action.
- **Digest verify:** a match / mismatch line with both digests side by side when they differ.
- **Narrow form:** zone picker and page size, with an estimate of the next result's size.
- **Empty state:** "No large reads yet. Wide zone reads will appear here when they exceed the limit."

## Feedback and consequences

- **Before commitment:** acting on a critical item uses the normal preview; narrowing the read is free and shows its expected size.
- **After commitment:** the action settles and the journal records both the action and the bounded read it came from.
- **Loss flagged:** if a critical alert, deadline or enabling tool did not survive, the receipt says which and the card offers the narrow read that would include it.
- **Cached views:** after a bounded read, the cached observation shows the same bound and the same digest, never a fuller payload.
- **Never hide:** the truncation, the digest, the critical loss, or a cached projection that disagrees with the receipt.
- **Trust:** the digest is recomputable, and the size estimate is conservative rather than optimistic.
- **Deal on the narrow button:** the button reads "Narrow to 8.2k (fits)" or "Narrow - still 40k, page instead", so the player knows before pressing whether narrowing will actually fit.
- **Receipt:** acting from the critical panel ends in the normal action receipt; a narrow read that fits whole ends in a "complete" receipt with the new bytes under the limit; a digest mismatch keeps the read marked untrusted until it is re-requested.

## Progression and unlocks

- **New player:** small reads return whole with no receipt.
- **First wide read:** the Large Read card appears with the receipt strip.
- **Mid season:** critical-only view and narrow read unlock.
- **Later:** digest verification and page walking for a full audit.

## Failure and recovery

- "The digest does not match." -> the card shows both digests and a copy action; the read is marked untrusted until re-requested.
- "A critical alert was lost." -> the receipt names it and the narrow read that includes it is offered.
- "The estimate said under the limit but the payload was cut." -> this is a finding; the receipt records both numbers.
- "The cached view is larger than the bounded read." -> the cache is marked inconsistent and the bounded receipt is shown beside it.
- Every failed verification stays attached to the read and its day.

## Workers and automation

Crew and automation jobs read the same bounded surface; a job's read receipt appears in its run detail, so automation cannot quietly consume data the player could not see. A job that acts on a bounded read shows which critical items it used.

## Accessibility and comfort

- The receipt and its actions are keyboard reachable; the preview drawer is scrollable by keyboard.
- Truncation state is icon plus text, never a subtle fade.
- Byte counts use readable units - "48.2k of 32k" - with the exact number available on expand.
- Reduced motion removes the receipt expand animation.
- "Digest" is explained as "a fingerprint of the data" on first use.
- At 360 px the receipt strip wraps into labelled lines and the preview drawer scrolls inside itself with no horizontal overflow; copy and verify keep 44 px targets.
- Axe is clean (no serious/critical) with the preview drawer open; the digest chip's accessible name includes the full digest while its visible text stays short.

## Player mental model and learnability

- **Prerequisites:** the student knows a big answer can be too big to show at once.
- **Likely misconception:** "A shortened read is a broken read." The receipt and the critical panel teach that shortening is deliberate, auditable and preserves what matters for a decision.
- **First success:** acting on a critical alert from a read that was shortened, then narrowing the read to see the rest.
- **Teaching order:** size limit -> truncation banner -> receipt fields -> critical panel -> preview -> digest verify -> narrow read.
- **Safe practice:** practice mode; narrowing and verifying never change the farm.

## Usability risks

- **A shortened read is mistaken for the whole result** - prevention: the banner and the "showing N of M" preview; recovery: narrow or page the read.
- **A critical field is silently lost** - prevention: the critical count and the loss flag; recovery: the narrow read that includes it.
- **The digest is taken on faith** - prevention: a verify action that recomputes; recovery: mismatch display with both values.
- **Trust risk: a cached view reintroduces untruncated data** - prevention: the cache carries the same bound and digest; recovery: the inconsistency is shown and the bounded receipt wins.
- **An optimistic estimate hides a cut** - prevention: conservative over-counting is stated in the receipt; recovery: the mismatch is recorded as a finding.
- **The critical-only view hides a lost critical** - prevention: the critical count comes from the receipt and a zero count says "none survived", not an empty panel; recovery: the loss flag names the missing item and the narrow read that includes it.

## Emotional experience and pacing

- **Before:** the ambition of asking for everything.
- **During:** the calm of a receipt that explains itself instead of a wall of cut text.
- **After:** control - the player knows what was kept, what was lost and what to do next.
- **Peak and ending:** the peak is verifying a digest and seeing it match; the ending is the narrowed read returning whole. Remove the suspicion that the game is quietly editing reality.

## Juice and feedback moments

- **Read is bounded** (level 1): the receipt strip settles in with its fields; reduced motion: instant; sound: none.
- **Digest verifies** (level 2): the match line appears with a check and both digests aligned; reduced motion: static check; sound: none.
- **Narrow read returns whole** (level 3): the receipt collapses to "complete" and the full result opens; reduced motion: instant; sound: quiet chime, opt-in.

## Open questions

- Should a student ever need to verify a digest, or is that an expert-only affordance?
- Is a critical-only view enough, or does every bounded read need a page walk?
- What size limit feels invisible in normal play but protective on a wide read?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A bounded read states the size limit and that it was shortened before the player relies on it.
- [ ] The receipt carries `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`.
- [ ] The digest can be recomputed and compared against the original.
- [ ] Critical alerts, deadlines and enabling tools survive truncation, and any loss is named.
- [ ] The size estimate is conservative: an under-cap estimate guarantees an under-cap payload.
- [ ] Cached observations after the read respect the same bound and digest.
- [ ] The player can narrow or page the read to see the rest.
- [ ] The receipt strip shows bytes, limit, digest, critical count and preview length, with readable units and the exact number on expand.
- [ ] The narrow form uses a zone picker and a bounded page size with a default, and previews the next estimated size.
- [ ] A zero critical count reads "none survived" and names any lost item, never an empty panel.
- [ ] At 360 px the card and preview drawer have no horizontal overflow and receipt actions keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the preview drawer open; the digest's short visible form matches the full name available to assistive tech.

## Core dependencies (out of scope)

- The tool-result byte limit, the estimator and the bounding algorithm are engine-owned.
- Digest computation and canonical hashing are engine core.
- Cache behaviour and read-only projections are engine/runner contract.
- If a critical field is not preserved, that is an engine bounding fix; the UI can only disclose and offer a narrower read.
