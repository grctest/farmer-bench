# Sharded parity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/06-sharded-parity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already compares the reference and sharded Night close and emits a `GRID_SHARD_PARITY` notice with both values and shard metadata (`grid-tick.ts:1084-1123`, `:1191-1198`), and the validity harness publishes a two-implementation verdict with digests at 1/2/4/8 shards (`performance.ts:194-210`, `:435-467`), but the dashboard has no Night close check card, no fingerprint comparison, no shard note, no verdict banner and no report pinning.

## What the prompt asks for

- The player knows what is compared: two Night-close implementations on the same input, not a farm feature and not a worker-count experiment.
- Both fingerprints - reference digest and parallel digest - side by side in a copyable form.
- The shard count is stated, with its limitation, instead of implying multi-worker parity.
- The scope is stated: the check is a benchmark computation and does not change the farm.
- A verdict, not a number: match, differ or insufficient evidence - never a bare timing figure.
- A difference can be pinned to the season report and filed with both values.
- A season report entry showing what was compared, at what shard count, with what result.
- Season summary Night close check badge, Records Integrity desk, comparison card and a pinnable report entry.
- Manual: the validity and performance tool form with the `grid_night_close` sample read.
- AI cockpit: job detail with both close paths, fingerprints, shard count and verdict.
- Comparison card with two columns, "Reference" and "Parallel (N shard)", an input id and the verdict beneath.
- Fingerprint row: a short grouped hash with copy, and a "match" or "differ" stamp.
- Scope note: "This check compares two implementations on the same input. It does not change your farm."
- Shard note wherever the result appears.
- Verdict banner: green "Night close matches" or amber "Night close differs" with the finding action.
- Empty state: "No night-close check for this season yet. It appears after a full day closes."
- Before commitment the card states what will be compared and on which input; after, the verdict, fingerprints and shard count.
- Warnings for a single-shard result and for benchmark-only scope; never hide a difference.
- Progression: no card at first, card after the first full day close, pinning and filing later.
- Recovery for a check that did not run, differing fingerprints, a single-shard path and a timing-only result (mark it insufficient).
- Automation may pin a matching check but never hides a difference or upgrades a single-shard result into a parity claim.
- Accessibility: monospace grouped hashes with a readable prefix and copy shortcut, icon plus word for match/differ, keyboard column navigation, reduced motion, and a first-use explanation of "shard".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-implementation comparison exists | partial | partial | partial | In-season check at Night (`grid-tick.ts:1084-1123`); harness sample with digests (`performance.ts:435-467`) |
| Both fingerprints side by side | no | no | no | The notice carries numeric values only (`grid-tick.ts:1106-1122`); the harness has digests but no UI reads them (`performance.ts:443-451`) |
| Shard count and limitation stated | partial | partial | partial | The notice message says "at 4 shards" (`grid-tick.ts:1109`, `GRID_SHARD_PARITY_SHARD_COUNT` at `:161`); the UI only shows the raw alert text |
| Scope note: does not change the farm | no | no | no | Nothing in the dashboard says it; the check runs inside the grid tick but writes only a notice (`grid-tick.ts:1191-1198`) |
| Verdict match / differ / insufficient | no | no | no | The notice encodes `bitIdentical` in metadata (`grid-tick.ts:1112-1122`); no UI renders a verdict |
| Pin to report / file a finding | no | no | no | The season recap has no parity entry (`season-recap.ts:295-303`) |
| Evidence detail (input id, digests, run state) | no | partial | partial | `NightCloseParity` has shard counts, values, digests and worker counts (`performance.ts:194-207`) but is release-tooling data (`scripts/validity-gates.ts:358-400`) |
| Timing never published as parity | partial | partial | partial | The notice publishes values, not timing; the harness publishes p95 beside the parity verdict (`performance.ts:217-232`, `:460-467`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No comparison card exists. The Integrity desk has NAV residual, duplicate ids, collateral, insurance, futures and link-chain cards (`integrity-desk.tsx:246-584`) but no Night close section.
- The in-season parity result is a notice, not a receipt: it surfaces as plain alert text through `observe-views.ts:4527-4578` with no match/differ stamp, no fingerprints and no copy action.
- The harness's rich parity data never reaches the player. `NightCloseParity` (digests, worker counts, bit-identical, pass) is produced by `runPerformanceProfile` (`performance.ts:435-467`) and consumed only by release tooling (`scripts/validity-gates.ts:358-400`).
- The premise "the parallel path runs one shard" is stale: the in-season check uses four shards (`grid-tick.ts:161`), and the harness exercises 1, 2, 4 and 8 (`performance.ts:210`). The report must state the real count and not repeat a single-shard claim.
- `nightCloseShardedInline` runs no threads; the threaded fan-out lives in the bench scripts (`pool.ts:1-12`, `:66-103`). A "multi-worker" claim would be false, and the UI must say so.
- The validity gate list has no spatial or parity row: it is manifest, archive, ranking, outcome and provenance (`validity-summary.ts:141-147`), rendered by `evidence-card.tsx:53-97`.
- There is no empty state, no pin action and no finding flow.

## Proposed UX

- **Night close check card** on the season summary and the Records Integrity desk, shown after the first full day close: two columns, "Reference" and "Parallel (4 shards)", each with a grouped monospace fingerprint (first 8 characters prominent, rest one layer down) and a copy button. A verdict stamp sits between them: "match", "differ" or "insufficient evidence".
- **Scope note** in the card footer: "This check compares two implementations on the same input. It does not change your farm."
- **Shard note** directly under the columns: "The parallel path ran 4 shards. This is not proof of multi-worker parity." When a count is unknown: "shard count unavailable".
- **Verdict banner.** Green "Night close matches" with a pin action; amber "Night close differs" with "File a finding" that pre-fills both fingerprints and the input id.
- **Details drawer.** Input id, both full digests, run-state note, and the note that a timing figure alone is not evidence. A timing number, if shown, is labelled "timing, not parity".
- **Pin to season report.** A pinned entry appears in the recap with the date, shard count, verdict and fingerprints; unpinning is possible until the season seals.
- **Empty state.** "No night-close check for this season yet. It appears after a full day closes." with the day it will appear.
- **AI cockpit.** A job detail row for the check when the job is a validity run: both paths, fingerprints, shard count and verdict, read-only.

Primary flow: finish a day → see the badge on the season summary → open the card → read both columns → copy a fingerprint → read the verdict and the shard note → pin it, or file a finding when they differ → read the pinned entry in the recap.

## Data and server needs

- Publish the parity notice as a typed view: input id, reference and sharded values, digests, shard count, worker/fallback counts and verdict. The notice metadata already carries most of it (`grid-tick.ts:1112-1122`); the digests are missing.
- Reuse `NightCloseParity` (`performance.ts:194-210`) as the wire shape rather than duplicating it, and expose the `grid_night_close` sample through a route or report section.
- Add a `parity` entry to `RunReportView` and to `SeasonRecap` (`season-recap.ts:19-40`) so a pinned check survives the season.
- Do not expose a worker-count control: the shard count is fixed per run (`grid-tick.ts:161`) and the harness's counts are release-tooling inputs (`performance.ts:210`).
- Keep digests in the redacted payload; they are hashes of values, not seeds (`redact.ts:21-40`).
- If the engine cannot provide a digest for an in-season check, show "fingerprint unavailable" rather than a truncated number.

## Accessibility

- Hashes are monospace, grouped in fours, with a short readable prefix and a copy shortcut; the full value is available without a pointer.
- Match and differ carry an icon and a word, not only color.
- Keyboard moves across columns and rows; the pin and finding actions are reachable in tab order.
- Reduced motion keeps the stamps static; sound is opt-in.
- The verdict is announced politely once per day, not on every re-render.
- "Shard" is explained on first use as "a slice of the night computation".

## Player mental model and learnability

- **Prerequisites:** the student knows the same calculation can be done two ways and that a fingerprint identifies a result.
- **Likely misconception:** "Parallel and reference are different math." The correction is the verdict: they must produce the same result, and this check is what proves it.
- **First success:** seeing two fingerprints match.
- **Teaching order:** what the Night close is → two implementations → the fingerprint → the shard limit → the verdict.
- **Safe practice:** the check is read-only; there is nothing to break, and the card says so.

## Usability risks

- **"Match" is read as "the farm is correct"** - prevention: the scope note says it compares two implementations only; recovery: link back to the season report and the other validity rows.
- **A four-shard result is read as multi-worker proof** - prevention: the shard note appears wherever the result does; recovery: the details drawer states that threaded fan-out is a bench capability.
- **Trust risk: a timing number is published as parity** - prevention: only fingerprints and a verdict count as evidence; recovery: mark it insufficient.

## Emotional experience and pacing

- **Before:** skepticism about the invisible Night.
- **During:** comparing two columns and noticing the shard count.
- **After:** confidence when they match; concern when they do not.
- **Peak and ending:** the verdict stamp is the peak; the ending is a pinned check or a filed finding. Remove blind trust.

## Juice and feedback moments

- **Fingerprints match** (level 2): both columns stamp "match" and a soft line joins them; reduced motion: static stamp; sound: one clean tone.
- **Fingerprints differ** (level 2): an amber split line and a "file finding" chip; reduced motion: static; sound: a low note, opt-in.
- **Pinned to report** (level 1): the card snaps into the report list; reduced motion: instant; sound: none.

## Open questions

- Should players ever see hashes, or only the verdict?
- Is a single-shard comparison worth showing at all once the harness covers 1/2/4/8?
- Who acts on a mismatch in a single-player season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The check compares two implementations on the same input and shows both fingerprints.
- [ ] The verdict is match, differ or insufficient - never a bare timing number.
- [ ] The shard count and its limitation are stated wherever the result appears.
- [ ] The card states that the check does not change the farm.
- [ ] A difference can be pinned and filed with both values.
- [ ] No worker-count control is shown or implied.

## Core dependencies (out of scope)

- The Night-close kernels, shard keys and the fingerprint function are engine-owned (`kernels.ts`, `shards.ts`, `pool.ts`).
- The harness and the publication of its sample are validity-owned (`performance.ts`); the UI displays the result.
- Multi-worker parity beyond the inline sharded path is an engine/bench capability, not a UI choice.
- In-season digests need engine support if the card is to show more than numeric values.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - No comparison card exists. The Integrity desk has NAV residual, duplicate ids, collateral, insurance, futures and link-chain cards (`integrity-desk.tsx:246-584`) but no Night close section. - likely addressed - verify (Night desk)
  - The in-season parity result is a notice, not a receipt: it surfaces as plain alert text through `observe-views.ts:4527-4578` with no match/differ stamp, no fingerprints and no copy action.
  - The harness's rich parity data never reaches the player. `NightCloseParity` (digests, worker counts, bit-identical, pass) is produced by `runPerformanceProfile` (`performance.ts:435-467`) and consumed only by release tooling (`scripts/validity-gates.ts:358-400`).
  - The premise "the parallel path runs one shard" is stale: the in-season check uses four shards (`grid-tick.ts:161`), and the harness exercises 1, 2, 4 and 8 (`performance.ts:210`). The report must state the real count and not repeat a single-shard claim.
  - `nightCloseShardedInline` runs no threads; the threaded fan-out lives in the bench scripts (`pool.ts:1-12`, `:66-103`). A "multi-worker" claim would be false, and the UI must say so.
  - The validity gate list has no spatial or parity row: it is manifest, archive, ranking, outcome and provenance (`validity-summary.ts:141-147`), rendered by `evidence-card.tsx:53-97`. - likely addressed - verify (spatial evidence card)
  - There is no empty state, no pin action and no finding flow.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the season recap now has a Spatial evidence section with strip reconcile pass/fail rows (`season-recap.tsx:114-121`, `season-recap.ts:700-737`) and the day recap has a Night close section (`day-recap-dialog.tsx:139`); the validity gate list still carries only manifest/archive/ranking/outcome/provenance (`validity-summary.ts`).
