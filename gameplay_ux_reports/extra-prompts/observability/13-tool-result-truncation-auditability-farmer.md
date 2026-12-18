# Tool-result truncation auditability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the receipt half present and the audit half missing. The engine's bounded-read envelope is projected into `details` as primitive fields (`src/_elysia/app/src/protocol.ts:4812-4813`) and `outcome-banner.tsx:563-595` renders "Result truncated" with bytes, limit, digest and a `<details>` preview, with readable units from `formatBytes` (`:210-215`). But the critical slice is an object and is dropped by `primitiveDetails` (`src/_elysia/app/src/sessions/manager.ts:337-350`), the preview is clipped to 200 characters before display (`manager.ts:345`), and there is no Large Read card, digest verify, narrow/page control, cached-view bound or journal receipt link. A new `ticket-reconcile.ts` (`src/_astro/src/game/ticket-reconcile.ts:41-66`) gives the team a side-by-side mismatch pattern to reuse. This is a cockpit/evidence feature: the receipt belongs at juice 0-1 and the audit ledger at juice 0, not in Guided Farm celebration.

## What the prompt asks for

- Before the player relies on a large read, the card states the size limit and that the read was shortened.
- The size estimate over-counts before serialization, so an under-cap estimate guarantees an under-cap payload.
- A shortened result shows `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`.
- The player can recompute or compare the digest against the original read.
- Critical alerts, deadlines and enabling tools survive truncation, and any loss is flagged.
- Cached observations and read-only projections do not reintroduce untruncated or stale data.
- The player can narrow the read, page it, or act on the critical part.
- A Large Read card with a receipt strip, critical panel, preview drawer and "narrow this read" action.
- A journal note whenever a read was bounded, linking to the receipt.
- Manual raw result panel, and an AI cockpit list of every bounded read with bytes, limit, digest, critical fields and cached view.
- Both digests side by side on mismatch, a "complete" receipt when a narrow read fits, and a cached view carrying the same bound and digest.

## Current UX support

Legend: **yes** = a working player-facing surface exists; **partial** = raw data or a generic form exists but not the described experience; **no** = nothing renders it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Says the read was bounded | partial | partial | partial | "Result truncated" appears after a call (`src/_astro/src/components/game/outcome-banner.tsx:563-568`); no pre-read limit statement or Large Read card |
| Conservative estimate | partial | partial | no | Engine estimator over-counts; client only shows the resulting bytes (`outcome-banner.tsx:569-577`); guarantee is undisclosed — see Core dependencies |
| Receipt fields on the wire | partial | partial | partial | `truncationDetail` reads truncated/bytes/limit/digest/preview (`outcome-banner.tsx:176-208`); `critical` is not a detail key and is dropped (`src/_elysia/app/src/sessions/manager.ts:337-350`) |
| Verify the digest | no | no | no | Digest printed as a full string (`outcome-banner.tsx:576`); no copy, short form, recompute or compare action |
| Keep the critical slice, flag loss | no | no | no | No component reads a `critical` object; a lost deadline from an oversized read is invisible |
| Honest afterwards (cache) | no | no | no | Observation is replaced wholesale on refresh; no cached view carries bound and digest |
| Offer a next step | partial | partial | no | Prose says "use a narrower read … or the history tools" (`outcome-banner.tsx:578-582`); no button, zone picker or page size |
| Critical-only view | no | no | no | Nothing renders the critical slice |
| Preview drawer | partial | partial | no | A `<details>` with a `<pre>` (`outcome-banner.tsx:583-591`); no "showing N of M characters" and no page action; preview clipped to 200 chars (`manager.ts:345`) |
| Narrow form with zone picker | no | no | no | No narrow-read control; zones are projected but not used for this |
| Page the read | no | no | no | No cursor or page action is offered |
| Journal note with receipt link | no | no | no | Receipts itemise outcome fields (`outcome-banner.tsx:596-609`); no truncation note or deep link |
| Manual raw receipt panel | no | no | n/a | Play screen shows last-turn envelopes with no raw result panel or size-limit line |
| AI cockpit bounded-read list | no | no | no | Transcript rows show tool calls and error codes (`src/_astro/src/islands/RunDetail.tsx:746-764`); no bytes/limit/digest/critical columns |
| Mismatch side-by-side pattern | n/a | n/a | partial | `ticket-reconcile.ts` compares net vs posted and shows `matches`/`differenceCents` (`src/_astro/src/game/ticket-reconcile.ts:41-66`) — reusable for digest comparison |

## Gaps

- `src/_astro/src/components/game/outcome-banner.tsx:563-595` is the only truncation surface, and it appears *after* a read rather than before it; the card never states the limit in advance, so a player can rely on a wide read before learning it was shortened.
- `src/_elysia/app/src/sessions/manager.ts:337-350` projects only primitive top-level fields into `details`, so the engine's `critical` object and its dropped-id lists never reach the client; `src/_elysia/app/src/protocol.ts:4812-4813` types `details` as primitive-only by design.
- `src/_elysia/app/src/sessions/manager.ts:345` clips every string detail at 200 characters, so the engine's roughly 2,000-character preview is cut roughly tenfold before display.
- `src/_astro/src/components/game/outcome-banner.tsx:576` prints the digest with no short form, no copy button and no way to verify it; an assistive-tech full name and a visible short form do not exist.
- No component reads `critical` or dropped-alert/deadline ids, so a lost deadline from an oversized read cannot be seen, let alone acted on.
- The "narrow this read" advice (`outcome-banner.tsx:578-582`) is prose; there is no zone picker, page size, estimate of the next result or page cursor.
- `src/_astro/src/components/game/outcome-banner.tsx:596-609` has no truncation note and no link from the journal; a bounded read exists only in the transient outcome banner.
- No cached observation view carries the bound and digest of the read it came from; after refresh the bounded read is simply gone.
- `src/_astro/src/islands/RunDetail.tsx:746-764` shows transcript entries but not whether any read was bounded, so automation can consume a bounded read invisibly.
- The conservative-estimate guarantee is real but undisclosed; a player cannot know the estimate over-counts rather than under-counts.

## Proposed UX

Keep the outcome banner for immediate feedback and add a collapsed Large Read card on the farm desk; put the audit ledger in the AI cockpit and the evidence drawer. Reuse the action dialog, inbox, plan queue, `ticket-reconcile.ts`, `decision-trace-panel.tsx` and the `outcome-banner.tsx` receipt strip — no new desk.

- **Large Read card (farm desk, only when a read was bounded):** a single collapsed card with the header "This read was shortened — 48.2k of a 32k limit" and a receipt icon; it expands in place. Before a wide read is requested, the size-limit line is visible on the read control.
- **Receipt strip:** `truncated`, `bytes`, `limit`, `digest` (short form with copy), `critical` count and `preview` length, each a labelled pair with readable units and the exact number on expand. Level 0-1: the strip settles in without motion or sound.
- **Critical panel:** the alerts, deadlines and enabling tools that survived, each actionable through the normal preview. If none survived, the panel reads "None survived" and names the missing items from the engine's loss list — never an empty panel.
- **Preview drawer:** the first lines with "showing 2,000 of 49,344 characters" and a "next page" action; it scrolls inside itself and is keyboard reachable.
- **Narrow form:** zone picker from the served zones (never a typed id), page size bounded to the published cap with a default, and an estimate line on the button — "Narrow to 8.2k (fits)" or "Narrow — still 40k, page instead".
- **Digest verify:** a Verify action that re-requests the same read and compares canonical digests, using the `ticket-reconcile.ts` side-by-side pattern. On mismatch show both digests and keep the read marked untrusted until it matches.
- **Cached view:** after a bounded read, the cached observation card carries the same bound and digest; if it disagrees, the bounded receipt wins and the cache is marked inconsistent.
- **Journal note:** "A wide read was shortened on day 87 — receipt 48.2k of 32k, digest a1b2…" with a link back to the card, so it is inspectable after the banner is gone.
- **Manual:** a raw result panel with all receipt fields, a size-limit line and the verify action.
- **AI cockpit:** the run transcript gains bounded-read columns — bytes, limit, digest, critical kept and the cached view that followed — grouped at level 0 so automation cannot quietly consume data the player could not see.
- **Primary flow:** ask for a wide read → the shortened banner appears → open the receipt → check the critical part → act, narrow or page → verify if in doubt → read the journal note.

## Data and server needs

- Extend `ToolEnvelopeSummary` (`src/_elysia/app/src/protocol.ts:4790-4814`) with structured `truncation: { bytes, limit, digest, criticalCount, lostAlertIds, lostDeadlineIds, lostEnablingTools, previewChars }` instead of flattening the envelope into primitive details.
- Stop clipping the truncation preview at 200 characters for this receipt, or carry the preview separately from the general detail cap (`src/_elysia/app/src/sessions/manager.ts:345`).
- Add a verify route that re-runs the same read and compares the canonical digest; the original data is not stored, so verification must re-request.
- Project a cached read view that carries the same bound and digest, or explicitly mark the cache as not bound.
- Expose the zone list and page-size cap for the narrow form, plus a cursor for paging, from `src/_elysia/app/src/sessions/observation.ts`.
- State the conservative estimator guarantee in the receipt copy so an under-cap estimate is understood to guarantee an under-cap payload.
- Redaction: digests and byte counts are not seed-bearing; `redact.ts:40` already treats related settings as non-secret config. Seed values remain digest-only.

## Accessibility

- The receipt and its actions are keyboard reachable; the preview drawer is scrollable by keyboard.
- Truncation state is icon plus text, never a subtle fade.
- Byte counts use readable units — "48.2k of 32k" — with the exact number on expand; `formatBytes` at `src/_astro/src/components/game/outcome-banner.tsx:210-215` is the existing pattern.
- Reduced motion removes any receipt expand animation; `fb-rise` is suppressed under `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-217`) and by the manual setting (`:263`).
- "Digest" is explained as "a fingerprint of the data" on first use.
- At 360 px the receipt strip wraps into labelled lines and the preview drawer scrolls inside itself with no horizontal overflow; copy and verify keep 44 px targets.
- Axe reports no serious or critical violations with the preview drawer open; the digest chip's accessible name includes the full digest while its visible text stays short.

## Player mental model and learnability

- **Prerequisites:** the student knows a big answer can be too big to show at once.
- **Likely misconception:** "a shortened read is a broken read." The receipt and critical panel teach that shortening is deliberate, auditable and preserves what matters for a decision.
- **First success:** acting on a critical alert from a read that was shortened, then narrowing the read to see the rest.
- **Teaching order:** size limit → shortened banner → receipt fields → critical panel → preview → digest verify → narrow read. The cockpit ledger is read-only throughout.
- **Safe practice:** practice mode; narrowing and verifying never change the farm.

## Usability risks

- **A shortened read is mistaken for the whole result** — prevention: the banner and "showing N of M" preview; recovery: narrow or page the read.
- **A critical field is silently lost** — prevention: the critical count and loss flag; recovery: the narrow read that includes it.
- **The digest is taken on faith** — prevention: a verify action that recomputes; recovery: mismatch display with both values.
- **Trust risk: a cached view reintroduces untruncated data** — prevention: the cache carries the same bound and digest; recovery: the inconsistency is shown and the bounded receipt wins.
- **An optimistic estimate hides a cut** — prevention: conservative over-counting is stated in the receipt; recovery: the mismatch is recorded as a finding.
- **Disabled-option risk: Verify is disabled when no original read is retained** — prevention: the button carries the visible reason "original payload not stored — re-request to verify"; recovery: the re-request action sits beside it.
- **The critical-only view hides a lost critical** — prevention: the critical count comes from the receipt and a zero count says "none survived" and names the missing item; recovery: the loss flag offers the narrow read that includes it.

## Emotional experience and pacing

- **Before:** the ambition of asking for everything.
- **During:** the calm of a receipt that explains itself instead of a wall of cut text.
- **After:** control — the player knows what was kept, what was lost and what to do next.
- **Peak and ending:** the peak is verifying a digest and seeing it match; the ending is the narrowed read returning whole. Remove the suspicion that the game is quietly editing reality.

## Juice and feedback moments

This is a receipt/evidence feature; keep to level 0-1 per `src/_astro/src/game/juice.ts:11-16`.

- **Read is bounded** (level 1 in the desk card, 0 in the transcript ledger): the receipt strip settles in with its fields; reduced motion: instant; sound: none.
- **Digest verifies** (level 1): the match line appears with a static check and both digests aligned via `ticket-reconcile.ts`; reduced motion: same static check; sound: none.
- **Narrow read returns whole** (level 1; a quiet "complete" state, never a ceremony): the receipt collapses to "complete" and the full result opens; reduced motion: instant; sound: none in the cockpit, opt-in quiet chime only if a Guided Farm teaching variant is added at a milestone.

## Open questions

- Should a student ever need to verify a digest, or is that an expert-only affordance?
- Is a critical-only view enough, or does every bounded read need a page walk?
- What size limit feels invisible in normal play but protective on a wide read?

## Acceptance criteria

- [ ] A student can read a bounded-read receipt without reading JSON or a tool name.
- [ ] A bounded read states the size limit and that it was shortened before the player relies on it.
- [ ] The receipt carries `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`, with readable units and exact values on expand.
- [ ] The digest can be recomputed and compared against the original read, with both values shown on mismatch.
- [ ] Critical alerts, deadlines and enabling tools survive truncation, and any loss is named.
- [ ] The size estimate is conservative: an under-cap estimate guarantees an under-cap payload, and the receipt says so.
- [ ] Cached observations after the read respect the same bound and digest.
- [ ] The player can narrow or page the read to see the rest, with a zone picker, bounded page size and an estimated next size.
- [ ] A zero critical count reads "none survived" and names any lost item, never an empty panel.
- [ ] The journal/inbox carries a bounded-read note with a link back to the receipt.
- [ ] The AI cockpit lists bounded reads with bytes, limit, digest and critical-kept columns at juice 0.
- [ ] At 360 px the card and preview drawer have no horizontal overflow and receipt actions keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the preview drawer open; the digest's short visible form matches the full name available to assistive tech.

## Core dependencies (out of scope)

- The tool-result byte limit, the conservative estimator and the bounding algorithm are engine-owned.
- Digest computation and canonical hashing are engine core; the client cannot recompute a digest from a truncated payload.
- Cache behaviour and read-only projections are engine/runner contract.
- If a critical field is not preserved, that is an engine bounding fix; the UI can only disclose and offer a narrower read.
- A verify route that re-runs the same read, and a zone/page-size cursor for narrowing, are new server/runner work, not presentation-only changes.
