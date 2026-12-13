# Calibration-waiver scope - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - no calibration band or waiver surface exists in the dashboard, and the existing scope check fails open on a review with no expiry or sourceVersion while judging expiry against a frozen date, so a waiver drawer built today would show green where the evidence is unverifiable.

## What the prompt asks for

- See every calibration band with its observed value, valid range and unit.
- See every claim: which out-of-range bands are kept green, and by which review.
- Check scope, not vibes: the review must match the band's range, the run's sourceVersion and its own expiry date.
- Probe the three failures - out-of-range review, wrong-sourceVersion review, expired review - and none may keep a band green.
- Fail closed: acceptance rejects any improperly waived band and names it.
- Know whether the waiver is enforced or advisory - never a pass for an advisory review.
- Keep probes reversible and every rejection readable.
- Guided Farm: Calibration card on the Integrity desk, Calibration section in the run report, gate row on the release panel.
- Manual: brief forms to inspect a band and a review.
- AI cockpit: a job detail listing bands evaluated and reviews consulted.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Calibration card on the Integrity desk | no | no | no | `IntegrityDesk` has chain, NAV-residual, duplicate-id, collateral, insurance and futures cards only (`src/_astro/src/components/game/integrity-desk.tsx:190`); the only "Calibration" section in the game is machine maintenance (`src/_astro/src/components/game/equipment-desk.tsx:979-1010`) |
| Band table: observed, range, unit, state, review id | no | no | no | `CalibrationBandResult` holds those fields (`src/farmbench/validity/calibration.ts:274-288`) but `DeskViews` has no calibration slice (`src/_elysia/app/src/protocol.ts:931-962`) |
| Waiver drawer: range, sourceVersion, issued/expiry, reason | no | no | no | `CalibrationDeviationReview` holds them (`calibration.ts:1473-1489`); nothing renders it |
| Per-dimension scope rows (match / mismatch / not recorded) | no | no | no | `deviationReviewFor` returns a review or null with no dimension breakdown (`calibration.ts:1578-1611`) |
| Probe a bad review (wrong range, wrong version, expired) | no | no | no | No probe state or validity action exists in the game UI |
| Acceptance gate that rejects and names the band | no | no | no | `calibrationAcceptanceGate` returns blockers (`calibration.ts:1409-1462`) but is CLI-only |
| Enforced vs advisory gate row | no | no | no | No release panel; V8 only carries `withinBand` and `waived` (`src/farmbench/validity/gates.ts:171-177`) |
| Expiry prominence ("expired N days ago") | no | no | no | No view exists; `expiresOn` is compared only inside `deviationReviewFor` (`calibration.ts:1605-1607`) |
| Honest "cannot be validated" for missing metadata | no | no | no | The check skips an undefined sourceVersion, bounds or expiry, so missing metadata is treated as unconstrained (`calibration.ts:1587-1607`) |
| Empty state for a run with no calibration evidence | no | no | no | No calibration component can render one |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No calibration evidence reaches the client: `DeskViews` (`src/_elysia/app/src/protocol.ts:931-962`) has no calibration slice and `TurnContext` carries only farm-state projections (`protocol.ts:1191-1219`).
- `deviationReviewFor` fails open on missing metadata: an undefined `sourceVersion`, `observedMin`/`observedMax` or `expiresOn` skips its check entirely (`calibration.ts:1587-1607`), where the prompt requires "not recorded - cannot be validated".
- Expiry is judged against the frozen constant `CALIBRATION_REVIEW_AS_OF = '2026-11-14'` (`calibration.ts:1567`), not the run date or today - a review can be expired in reality and still waive.
- The version check compares the review's `sourceVersion` to the module constant `CALIBRATION_REVIEW_SOURCE_VERSION = 'packet-v1'` (`calibration.ts:1569`), not to the run's actual source version as the prompt demands.
- `calibrationAcceptanceGate` attaches the blocker registry and reconciliation but never consults them to decide `ok` (`calibration.ts:1422-1462`) - a band waived by a review that is not in the registry can still be accepted.
- `calibrationEvidence` merges physics truth (`withinBand`) and governance (`waived`) into one metric list (`calibration.ts:1657-1668`); V8 consumes it as a single verdict (`gates.ts:514-517`, `gates.ts:906-917`), so no UI can show which review waived which band.
- The run report's validity summary has no calibration row at all (`src/_elysia/app/src/validity-summary.ts:138-152`).
- The word "Calibration" already means two unrelated things in the game UI - machine maintenance (`equipment-desk.tsx:979`) and sensor accuracy hints (`src/_astro/src/components/game/info-desk.tsx:46`) - so a benchmark calibration card needs a distinct name and a glossary entry.
- No probe, restore or finding affordance exists, so the prompt's "attach a bad review and watch the green fall off" loop cannot be played.

## Proposed UX

- **Calibration card, Integrity desk:** a compact card - "Calibration · 42 bands · 5 waived · 3 out of range" - with a state chip (pass, documented, blocked) and a gate chip "Enforced at release" or "Advisory - does not gate". One button: "Open bands". This is the only place the player can see that a waiver exists at all.
- **Band table:** filter chips (In range, Out of range, Waived, Rejected, Missing observation) with a sticky header that always reads "Showing 6 of 42 - total 42", so a filter never hides the total. Each row: band id, metric, observed value with unit, range as two numbers, state icon + word, and the review id keeping it green if any.
- **Waiver drawer:** opens from a waiver chip and shows the review id, the range it covers, its sourceVersion beside the run's sourceVersion, issued and expiry dates, the reason, and three scope rows - Range, Source version, Expiry - each marked match, mismatch or not recorded, each icon + text. Expiry reads "expires in 48 days" or "expired 12 days ago", never hidden in a detail.
- **Probe card:** choose one failure kind (wrong range, wrong version, expired); the card states "the band must stop passing" and "if it still passes, that is a finding". The probe review is clearly marked as a test on one band, and a "Remove probe" banner restores the exact prior state.
- **Acceptance summary:** "4 bands out of range, 2 properly waived, 1 improperly waived - acceptance rejected", with the rejected band linked. No count-up.
- **Gate row:** "Calibration acceptance: enforced at release" or "Advisory - does not gate", never an ambiguous checkmark.
- **Empty state:** "No calibration evidence for this run. Finish a seed-1 season to evaluate the bands."
- Primary flow: (1) notice the card's waived and out-of-range counts; (2) open a band and read observed, range and unit; (3) inspect the review that claims to cover it; (4) read the three scope rows and the expiry; (5) attach one probe failure and see the band stop passing; (6) run acceptance and read the named rejection; (7) remove the probe, re-run acceptance, and file a finding if a bad waiver was ever accepted.

## Data and server needs

- Add `CalibrationBandView` and `CalibrationReviewView` with observed value, unit, min/max, state, review id, and per-dimension scope states; add an optional `calibration?:` field to `RunReportView` (`src/_elysia/app/src/protocol.ts:262-268`) or a `validity` slice in `DeskViews` (`protocol.ts:931`).
- Add `GET /api/runs/:runRef/calibration` beside the report route (`src/_elysia/app/src/routes/runs.ts:551-631`), projecting `calibrationEvidence`, `calibrationAcceptanceGate` and `deviationReviewFor` results rather than re-evaluating in Elysia.
- The payload must state its `asOf` date and the run's `sourceVersion` explicitly, so a scope row can compare review versus run instead of review versus a module constant.
- Missing review metadata must map to a `not-recorded` scope state that never waives; this requires the validity authority to fail closed first.
- Probe endpoints are server-owned (create and remove) so a reload cannot leave a phantom probe, and a probe can never edit the committed evidence or a real review.
- A finding is an `InboxEntryView` (`protocol.ts:1179-1189`) with the band or review id in primitive details.
- Gate status must come from the acceptance gate's result, and an advisory waiver must be labelled from the server, not inferred in the component.

## Accessibility

- Keyboard path: Integrity tab -> Calibration card -> band table (arrow keys, Home/End) -> waiver drawer -> probe dialog; Escape returns focus to the originating band.
- In-range, out-of-range, waived, expired and rejected states use icon + text, never colour alone.
- Values, ranges and dates are tabular with units; a range is always written as two numbers, never a glyph.
- Reduced motion: no count-up on the acceptance summary - final counts appear directly.
- "Band", "deviation review", "sourceVersion" and "waiver" get a first-use tooltip.

## Player mental model and learnability

- **Prerequisites:** a calibration band is a numeric range for a metric; a value outside it fails; a deviation review is a scoped exception, not a permanent green.
- **Likely misconception:** "A review is attached, so the band is waived." The review only counts while its range, sourceVersion and expiry all match.
- **First success:** open one out-of-range band and see exactly which scope dimension its review fails.
- **Teaching order:** band -> observed versus range -> review -> scope dimensions -> expiry -> acceptance.
- **Safe practice:** probe reviews are labelled, attached to one band, and removable in one action.

## Usability risks

- **A review for a different range keeps the band green** - prevention: each scope dimension is its own match row; recovery: remove or replace the review.
- **An expired review is overlooked** - prevention: expiry is prominent and the state reads "expired"; recovery: the band returns to failing.
- **The aggregate hides an improperly waived band** - prevention: the summary expands to band rows; recovery: the rejection names the band and the dimension.
- **An advisory waiver is read as enforced** - prevention: the gate chip says "advisory"; recovery: file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a waived band is a promise, not a proof.
- **During:** diligence with a detective-like pull as each scope dimension turns out to match or not.
- **After:** confidence when every waiver is in scope; focused concern when one is not.
- **Peak and ending:** the peak is catching an expired review that was keeping a band green; the ending is a clean acceptance or a filed finding.

## Juice and feedback moments

- **A band evaluates in range** (level 1): the row settles with its value and range; reduced motion: instant settle; sound: none.
- **A bad waiver is rejected** (level 2): a calm amber card naming the band and the failed dimension; reduced motion: static card; sound: one low note, opt-in.
- **Calibration accepted at release** (level 3): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students ever see calibration bands and reviews, or is this operator-only?
- Who is allowed to issue a deviation review, and should that authority be visible on the review?
- How long may a review last before it must be renewed?
- Should an expired review be auto-removed, or kept visible as history?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every band shows its observed value, range and unit from the run.
- [ ] A review's range, sourceVersion and expiry are each checked against the band and the run and shown as match, mismatch or not recorded.
- [ ] An expired, out-of-range or wrong-sourceVersion review cannot keep a band green.
- [ ] The acceptance gate rejects an improperly waived band and names it.
- [ ] An advisory waiver is labelled and never counted as passing.
- [ ] Missing scope metadata shows an honest "cannot be validated" state rather than a default pass.

## Core dependencies (out of scope)

- The calibration bands, their ranges, band evaluation and deviation reviews are validity authority.
- Scope enforcement for a review - range, sourceVersion, expiry, and fail-closed handling of missing metadata - lives in the calibration module; the UI displays the result.
- The release gate consumes the acceptance decision; the UI shows the verdict and its reasons.
