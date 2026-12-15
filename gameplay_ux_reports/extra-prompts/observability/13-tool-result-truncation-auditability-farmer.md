# Tool-result truncation auditability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already bounds oversized reads with a conservative estimator, a canonical digest and a decision-critical slice, and the outcome banner renders bytes, limit, digest and preview; but the critical slice is dropped before it reaches the UI, the preview is clipped to 200 characters, and there is no Large Read card, digest verify, narrow or page action, cached-view bound or journal receipt.

## What the prompt asks for

- Before the player relies on a large read, the card states the size limit and that the read was shortened.
- The size estimate over-counts before serialization, so an under-cap estimate guarantees an under-cap payload.
- A shortened result shows `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`.
- The player can recompute or compare the digest against the original read.
- Critical alerts, deadlines and enabling tools survive truncation, and any loss is flagged.
- Cached observations and read-only projections do not reintroduce untruncated or stale data.
- The player can narrow the read, page it, or act on the critical part.
- A Large Read card on the farm desk with a "shortened" banner, a receipt strip, a critical panel, a preview drawer and a "narrow this read" action.
- A journal note whenever a read was bounded, linking to the receipt.
- Manual: the raw result panel with the full receipt fields, a digest verify action and the size-limit line.
- AI cockpit: every bounded read with bytes, limit, digest, critical fields kept and the cached view that followed.
- Both digests side by side on mismatch, a "complete" receipt when a narrow read fits, and a cached view that carries the same bound and digest.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Says the read was bounded | partial | partial | partial | `outcome-banner.tsx:561-596` shows "Result truncated" with size and limit after a call; there is no pre-read size limit or Large Read card, and nothing marks a bounded read in the transcript (`protocol.ts:570-580`) |
| Conservative estimate | yes | yes | yes | `estimateJsonBytes` over-counts keys, quotes and punctuation, and returns `limit + 1` for cycles or BigInt (`dispatcher-transcript.ts:121-168`); the guarantee is documented, not shown to the player |
| Receipt fields on the wire | partial | partial | partial | Engine emits `{ truncated, bytes, limit, digest, critical, preview }` (`dispatcher-transcript.ts:249-281`); the banner renders truncated/bytes/limit/digest/preview (`outcome-banner.tsx:563-596`) but `critical` is an object and is dropped by `primitiveDetails` (`manager.ts:339-352`), and the preview is capped at 200 chars (`manager.ts:345`) |
| Verify the digest | no | no | no | The digest is printed as a full string (`outcome-banner.tsx:578`); there is no copy, short form, recompute or compare action |
| Keep the critical slice, flag loss | partial | partial | partial | `decisionCriticalPreview` keeps high/critical alerts, deadlines, cashFlow and due herdCare, and records dropped ids (`dispatcher-transcript.ts:175-246`); none of it is rendered, so a critical loss is invisible in the UI |
| Honest afterwards (cache) | no | no | no | No cached read projection exists with a bound and digest; the observation is replaced wholesale on refresh (`GameScreen.tsx:250-254`) |
| Offer a next step | partial | partial | no | The banner's prose says "Use a narrower read (one id, a smaller page) or the history tools" (`outcome-banner.tsx:587-590`); no button, zone picker or page size exists |
| Critical-only view | no | no | no | Nothing renders the engine's `critical` object |
| Preview drawer | partial | partial | no | The preview is a `<details>` with a `<pre>` (`outcome-banner.tsx:592-596`); no "showing N of M characters" and no page action |
| Narrow form with zone picker | no | no | no | No narrow-read control exists; zones are served in context but not used for this |
| Page the read | no | no | no | No cursor or page action is offered |
| Journal note with a receipt link | no | no | no | The journal receipt lists tool names and codes (`journal-panel.tsx:194-252`); no truncation note or deep link |
| Manual raw receipt panel | no | no | n/a | The Play screen shows last-turn envelopes (`PlayScreen.tsx:636-660`) with no raw result panel or size-limit line |
| AI cockpit bounded-read list | no | no | partial | Run transcript entries are listed with tool calls and error codes (`RunDetail.tsx:628-680`); no bytes, limit, digest or critical-kept columns |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/outcome-banner.tsx:561-596` is the only truncation surface, and it appears after a read instead of before it; the card never states the limit in advance, so a player can rely on a wide read before learning it was shortened.
- `src/_elysia/app/src/sessions/manager.ts:339-352` projects only primitive top-level fields into `details`, so the engine's `critical` object and its dropped-id lists never reach the client; `protocol.ts:4264-4265` calls the field "bounded primitive result fields" by design.
- `src/_elysia/app/src/sessions/manager.ts:345` clips every detail string at 200 chars, so the engine's 2,000-char preview (`limits.ts:23`) is cut tenfold before display.
- `src/_astro/src/components/game/outcome-banner.tsx:578` prints the digest with no short form, no copy button and no way to verify it; an assistive-tech name and a visible short form do not exist.
- No component reads `critical` or the dropped-alert/deadline ids, so a lost deadline from an oversized read cannot be seen, let alone acted on.
- The "narrow this read" advice (`outcome-banner.tsx:587-590`) is prose; there is no zone picker, page size, estimate of the next result, or page cursor.
- `src/_astro/src/components/game/journal-panel.tsx:194-252` has no truncation note and no link to the read receipt; a bounded read is only visible in the transient outcome banner.
- No cached observation view carries the bound and digest of the read it came from; after refresh the bounded read is simply gone.
- `src/_astro/src/islands/RunDetail.tsx:628-680` shows transcript entries but not whether any read was bounded, so automation can consume a bounded read invisibly.
- The engine's `estimateJsonBytes` guarantee is real (`dispatcher-transcript.ts:121-168`) but undisclosed; a player has no way to know the estimate is conservative rather than optimistic.

## Proposed UX

- **Large Read card (Farm desk, only when a read was bounded):** a receipt-styled card with the header "This read was shortened - 48.2k of a 32k limit" and a receipt icon. It is a single card per day, collapsed, and expands in place - no new panel stack.
- **Receipt strip:** `bytes`, `limit`, `digest` (short form with a copy button), `critical` count and `preview` length, each a labelled pair with readable units ("48.2k chars").
- **Critical panel:** the alerts, deadlines and enabling tools that survived, each actionable through the normal action preview; if nothing survived, the panel says "None survived" and names the missing items from the engine's loss list.
- **Preview drawer:** the first lines with "showing 2,000 of 49,344 characters" and a "next page" action; it scrolls inside itself.
- **Narrow form:** zone picker from the served zones (never a typed id), page size bounded to the published cap with a default, and an estimate line "Narrow to 8.2k (fits)" or "Narrow - still 40k, page instead" on the button.
- **Digest verify:** a "Verify" action that re-requests the same read and compares digests, showing match or both digests side by side on mismatch; the read stays marked untrusted until it matches.
- **Cached view:** after a bounded read, the cached observation card carries the same bound and digest; if it disagrees, the receipt wins and the cache is marked inconsistent.
- **Journal note:** "A wide read was shortened on day 87 - receipt 48.2k of 32k, digest a1b2…" with a link back to the card.
- **Manual:** the raw result panel with all receipt fields, a size-limit line, and the verify action.
- **AI cockpit:** the run transcript gains columns for bounded reads - bytes, limit, digest, critical kept and the cached view that followed - so automation cannot quietly consume data the player could not see.
- **Empty state:** "No large reads yet. Wide zone reads will appear here when they exceed the limit."
- **Primary flow:** ask for a wide read → the shortened banner appears → open the receipt → check the critical part → act, narrow or page → verify if in doubt → read the journal note.

## Data and server needs

- Extend `ToolEnvelopeSummary` (`protocol.ts:4242-4266`) with structured `truncation: { bytes, limit, digest, criticalCount, lostAlertIds, lostDeadlineIds, lostEnablingTools, previewChars }` instead of flattening the envelope into primitive details.
- Stop clipping the preview at 200 chars for the truncation receipt, or carry the preview separately from the 200-char detail cap (`manager.ts:345`).
- Add a verify route that re-runs the same read and compares the canonical digest; the original data is not stored, so verification must re-request.
- Project a cached read view that carries the same bound and digest, or explicitly mark the cache as not bound.
- Expose the zone list and page-size cap for the narrow form, and a cursor for paging.
- Keep `redactSeeds` unchanged: digests and byte counts are not seed-bearing.

## Accessibility

- The receipt and its actions are keyboard reachable; the preview drawer is scrollable by keyboard.
- Truncation state is icon plus text, never a subtle fade.
- Byte counts use readable units - "48.2k of 32k" - with the exact number available on expand (`formatBytes`, `outcome-banner.tsx:209-215`).
- Reduced motion removes the receipt expand animation; `fb-rise` is suppressed by `global.css:263-269`.
- "Digest" is explained as "a fingerprint of the data" on first use.
- At 360 px the receipt strip wraps into labelled lines and the preview drawer scrolls inside itself with no horizontal overflow; copy and verify keep 44 px targets.
- Axe is clean with the preview drawer open; the digest chip's accessible name includes the full digest while its visible text stays short.

## Player mental model and learnability

- **Prerequisites:** the student knows a big answer can be too big to show at once.
- **Likely misconception:** "A shortened read is a broken read." The receipt and the critical panel teach that shortening is deliberate, auditable, and preserves what matters for a decision.
- **First success:** acting on a critical alert from a read that was shortened, then narrowing the read to see the rest.
- **Teaching order:** size limit → shortened banner → receipt fields → critical panel → preview → digest verify → narrow read.
- **Safe practice:** Practice mode; narrowing and verifying never change the farm.

## Usability risks

- **A shortened read is mistaken for the whole result** - prevention: the banner and "showing N of M" preview; recovery: narrow or page the read.
- **A critical field is silently lost** - prevention: the critical count and the loss flag; recovery: the narrow read that includes it.
- **The digest is taken on faith** - prevention: a verify action that recomputes; recovery: mismatch display with both values.
- **Trust risk - a cached view reintroduces untruncated data** - prevention: the cache carries the same bound and digest; recovery: the inconsistency is shown and the bounded receipt wins.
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
- **Narrow read returns whole** (level 3): the receipt collapses to "complete" and the full result opens; reduced motion: instant; sound: a quiet chime, opt-in.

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

- The tool-result byte limit, the estimator and the bounding algorithm are engine-owned (`runner/limits.ts`, `runner/dispatcher-transcript.ts`).
- Digest computation and canonical hashing are engine core.
- Cache behaviour and read-only projections are engine/runner contract.
- If a critical field is not preserved, that is an engine bounding fix; the UI can only disclose and offer a narrower read.
- Digest verification requires a server route that can re-run the same read; the client cannot recompute it from a truncated payload.
