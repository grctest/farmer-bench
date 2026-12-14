# Tool-result-truncation-auditability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already produces an auditable receipt (`truncated`, `bytes`, `limit`, `digest`, `critical`, `preview`) from a deliberately conservative estimator, but the dashboard flattens it into a generic details grid with no digest verification, no critical panel, no narrow-read action, and a transcript that records only the tool name.

## What the prompt asks for

- Before the player relies on a large read, the card states the size limit and that the read was shortened.
- The size estimate over-counts before serialization, so an under-cap estimate guarantees an under-cap payload.
- A shortened result carries `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`.
- The player can recompute or compare the digest against the original read.
- Critical alerts, deadlines and enabling tools survive truncation, and any loss is flagged.
- Cached observations and read-only projections do not reintroduce untruncated or stale data.
- The player can narrow the read, page it, or act on the critical part.
- A Large Read card, receipt strip, critical panel, preview drawer and "narrow this read" action.
- A journal note whenever a read was bounded, and a raw result panel with the receipt fields and a verify action.
- The AI cockpit shows every bounded read with its bytes, limit, digest, critical fields kept and the cached view that followed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bounded read states the limit and the cut | partial | partial | no | The receipt is produced (`dispatcher-transcript.ts:253-288`) and reaches the journal details grid (`journal-panel.tsx:200-225`); `PlayScreen.tsx:624-670` shows no details at all |
| Conservative size estimate | yes | yes | yes | `estimateJsonBytes` over-counts keys, quotes and punctuation, and returns `limit + 1` for cycles/BigInt (`dispatcher-transcript.ts:117-166`) |
| Receipt fields carried together | partial | partial | no | `boundToolResultData` returns `truncated`, `bytes`, `limit`, `digest`, `critical`, `preview` (`dispatcher-transcript.ts:277-287`); `primitiveDetails` keeps only top-level primitives and drops the `critical` object (`manager.ts:273-286`) |
| Digest can be verified | no | no | no | The digest string may appear in the details grid, but there is no recompute or compare action |
| Critical kept and loss flagged | partial | partial | no | `decisionCriticalPreview` keeps wake-worthy alerts, deadlines, cash flow and due herd care, with dropped counts and ids (`dispatcher-transcript.ts:192-250`); nothing renders them |
| Cached views stay bounded | partial | partial | no | The idempotency cache stores the bounded final envelope (`dispatcher.ts:943-989`); the delta baseline is stored *before* bounding (`dispatcher-transcript.ts:45-47,95-97`, `dispatcher.ts:972-980`) |
| Next step: narrow, page or act | no | no | no | Paging exists on read tools (`observe.ts:446-452`), but the receipt offers no narrow/page action |
| Journal note for a bounded read | no | no | no | `journal-panel.tsx` has no bounded-read note; `feedback.ts` has no truncation delta |
| Raw result panel with size-limit line | no | partial | no | The journal details grid is the closest surface and it has no size-limit line or verify action |
| AI cockpit lists every bounded read | no | no | no | Transcript rows carry the tool name and error code only (`dispatcher.ts:985-992`; `protocol.ts:270-277`) |
| Readable units | no | partial | no | Raw byte counts appear as numbers; no "48.2k of 32k" formatting exists in the frontend |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_elysia/app/src/protocol.ts:1221-1229` reduces a tool result to `ok`, `name`, `code`, `message`, `ignoredArgs` and primitive `details`, so the structured receipt has no typed home and the `critical` object is discarded.
- `src/_elysia/app/src/sessions/manager.ts:273-286` caps details at 20 keys and 200 characters per string; `preview` is cut to 200 characters of its 2,000, and `digest` is shown without context.
- `src/_astro/src/islands/PlayScreen.tsx:624-670` renders badges, tool name, message and ignored args - none of the receipt fields.
- `src/_astro/src/components/game/journal-panel.tsx:200-225` dumps primitive details as a two-column grid with no units, no verify and no critical section.
- `src/_astro/src/islands/RunDetail.tsx:597-640` and `src/_astro/src/components/game/decision-trace-panel.tsx` show tool calls per tick; the transcript row has no bytes, limit, digest or truncation flag (`dispatcher.ts:985-992`).
- `src/_elysia/app/src/sessions/manager.ts:697-760` previews calls by invoking the tool directly with `dry_run`, bypassing `boundToolResultData` (`dispatcher.ts:979`) - a large preview can be returned unbounded while the same committed read is bounded.
- `src/farmbench/runner/dispatcher-transcript.ts:45-47,95-97` caches the projected observation before bounding, so a later `mode:'delta'` read diffs against untruncated data that the player never saw.
- `dispatcher-transcript.ts:257-266` returns a receipt without a `digest` when the payload is unserializable, so that case cannot be audited.
- No readable-units formatter exists in `src/_astro/src/game/format.ts` for byte counts.

## Proposed UX

- **Large Read card:** "This read was shortened - 48.2k of a 32k limit." with a receipt icon and the exact counts available on expand.
- **Receipt strip:** `bytes`, `limit`, `digest` (short form with copy), `critical` count and `preview` length, each as a labelled chip with units.
- **Critical panel:** the alerts, deadlines and enabling tools that survived, each actionable, with a one-line "why it matters".
- **Loss flag:** when a critical item did not survive, name it and offer the narrow read that would include it.
- **Preview drawer:** the first lines of the payload with "showing N of M characters" and a page action, keyboard-scrollable.
- **Digest verify:** a "Verify" button that asks the engine to recompute the digest against the retained original and shows a match/mismatch line with both values when they differ.
- **Narrow form:** zone picker and page size, with an estimate of the next result's size before requesting it.
- **Journal note:** "A wide read was shortened - open the receipt" with a link that reopens the card.
- **Empty state:** "No large reads yet. Wide zone reads will appear here when they exceed the limit."
- **AI cockpit job view:** a bounded-read table - tool, bytes, limit, digest, critical kept, and the cached view that followed - so automation cannot consume data the player could not see.
- Primary flow: notice the banner -> open the receipt -> check the critical part -> act, narrow or page -> verify if needed -> review the journal note and cached view.

## Data and server needs

- Type the receipt in `protocol.ts` (`ToolResultReceipt { truncated, bytes, limit, digest, critical?, preview, previewChars }`) and carry it on `ToolEnvelopeSummary` instead of flattening it into `details`.
- Add a `verifyToolResultDigest` route that recomputes `canonicalHash` against the retained original payload and returns `{ matches, expected, actual }`.
- Keep the bounded receipt on the idempotency cache entry (`dispatcher.ts:943-989`) and record the same digest on the transcript row so `RunDetail` can show it.
- Make the delta baseline store the bounded projection, or compute deltas from the bounded view, so `mode:'delta'` never reintroduces data the player could not see.
- Route previews through `boundToolResultData` so preview and commit agree on the receipt.
- Add a narrow/page request that reuses the existing paging arguments (`observe.ts:446-452`) with a size estimate before dispatch.
- No seed exposure: the digest is over redacted data and the receipt carries no seed.

## Accessibility

- The receipt and its actions are keyboard reachable; the preview drawer is scrollable by keyboard.
- Truncation state is icon plus text, never a subtle fade.
- Byte counts use readable units - "48.2k of 32k" - with the exact number on expand.
- Reduced motion removes the receipt expand animation.
- "Digest" is explained as "a fingerprint of the data" on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows a big answer can be too big to show at once.
- **Likely misconception:** "A shortened read is a broken read." The receipt and the critical panel teach that shortening is deliberate, auditable and preserves what matters for a decision.
- **First success:** acting on a critical alert from a read that was shortened, then narrowing the read to see the rest.
- **Teaching order:** size limit -> truncation banner -> receipt fields -> critical panel -> preview -> digest verify -> narrow read.
- **Safe practice:** Practice mode; narrowing and verifying never change the farm.

## Usability risks

- **A shortened read is mistaken for the whole result** - prevention: the banner and the "showing N of M" preview; recovery: narrow or page the read.
- **A critical field is silently lost** - prevention: the critical count and the loss flag; recovery: the narrow read that includes it.
- **The digest is taken on faith** - prevention: a verify action that recomputes; recovery: mismatch display with both values.
- **Trust risk - a cached view reintroduces untruncated data** - prevention: the cache carries the same bound and digest; recovery: the inconsistency is shown and the bounded receipt wins.
- **An optimistic estimate hides a cut** - prevention: conservative over-counting is stated in the receipt; recovery: the mismatch is recorded as a finding.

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

## Core dependencies (out of scope)

- The tool-result byte limit, the estimator and the bounding algorithm are engine-owned (`limits.ts:21-25`, `dispatcher-transcript.ts:125-288`).
- Digest computation and canonical hashing are engine core (`canonicalHash`).
- Cache behaviour and read-only projections are engine/runner contract.
- If a critical field is not preserved, that is an engine bounding fix; the UI can only disclose and offer a narrower read.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_elysia/app/src/protocol.ts:1221-1229` reduces a tool result to `ok`, `name`, `code`, `message`, `ignoredArgs` and primitive `details`, so the structured receipt has no typed home and the `critical` object is discarded.
  - `src/_elysia/app/src/sessions/manager.ts:273-286` caps details at 20 keys and 200 characters per string; `preview` is cut to 200 characters of its 2,000, and `digest` is shown without context.
  - `src/_astro/src/islands/PlayScreen.tsx:624-670` renders badges, tool name, message and ignored args - none of the receipt fields.
  - `src/_astro/src/components/game/journal-panel.tsx:200-225` dumps primitive details as a two-column grid with no units, no verify and no critical section.
  - `src/_astro/src/islands/RunDetail.tsx:597-640` and `src/_astro/src/components/game/decision-trace-panel.tsx` show tool calls per tick; the transcript row has no bytes, limit, digest or truncation flag (`dispatcher.ts:985-992`).
  - `src/_elysia/app/src/sessions/manager.ts:697-760` previews calls by invoking the tool directly with `dry_run`, bypassing `boundToolResultData` (`dispatcher.ts:979`) - a large preview can be returned unbounded while the same committed read is bounded.
  - `src/farmbench/runner/dispatcher-transcript.ts:45-47,95-97` caches the projected observation before bounding, so a later `mode:'delta'` read diffs against untruncated data that the player never saw.
  - `dispatcher-transcript.ts:257-266` returns a receipt without a `digest` when the payload is unserializable, so that case cannot be audited.
  - No readable-units formatter exists in `src/_astro/src/game/format.ts` for byte counts.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
