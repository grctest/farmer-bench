# Calibration-waiver scope - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine already scopes a waiver by band, source, source version, observed range and expiry and fails closed otherwise (`src/farmbench/validity/calibration.ts:1604-1632`), but the dashboard shows only one V8 gate row; there is no band table, waiver drawer, probe or acceptance summary anywhere.

## What the prompt asks for

- See every calibration band with its observed value, valid range and unit from a seed-1 run.
- See which out-of-range bands are kept green and by which review.
- Check scope, not vibes: range, sourceVersion and expiry must each match.
- Probe the three failures - out-of-range review, wrong-sourceVersion review, expired review - and none may keep a band green.
- Fail closed: acceptance rejects an improperly waived band and names it.
- Label an advisory review rather than showing it as a pass.
- Keep probes reversible and every rejection readable.
- Guided Farm: a Calibration card on the Integrity desk, a Calibration section in the run report, a calibration gate row on the release panel.
- Manual: brief forms to inspect a band and a review; AI cockpit: a job detail listing bands evaluated and reviews consulted.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Band table (metric, observed, range, unit, state, review) | no | no | no | The Integrity desk has no calibration card (`src/_astro/src/components/game/integrity-desk.tsx:1346-1352`, `:1399-1699`); machine calibration on the Equipment desk is a different concept (`src/_astro/src/components/game/equipment-desk.tsx:1664-1750`) |
| Waiver drawer with per-dimension scope rows | no | no | no | `CalibrationDeviationReview` carries range, sourceVersion, issue and expiry (`calibration.ts:1493-1510`) but no component reads it |
| Probe reviews (range, sourceVersion, expired) | no | no | no | No probe state exists in the dashboard; `deviationReviewFor` is engine-only (`calibration.ts:1604-1632`) |
| Acceptance gate that names the offending band | partial | no | no | `calibrationAcceptanceGate` returns blockers and a reason (`calibration.ts:1413-1485`); only the resulting V8 row reaches the UI, as pass/fail with a one-line evidence string (`src/_elysia/app/src/validity-summary.ts:562-568`) |
| Advisory-versus-enforced label | no | no | no | The release panel shows the V8 state badge but no "enforced/advisory" chip (`src/_astro/src/components/play/release-panel.tsx:71-75`) |
| Gate status row | partial | no | no | V8 appears as one row in the V1-V13 ladder with "1 evidence item not published" (`release-panel.tsx:59-64`; `src/_astro/src/game/release-evidence.ts:69-75`) |
| Expiry shown beside every review | no | no | no | Expiry exists only in engine data (`calibration.ts:1505`, `:1620-1622`); nothing renders "expires on" or "expired N days ago" |
| Reversible probes and readable rejections | no | no | no | No probe UI exists; the nearest reversible pattern is the Integrity "Try it" drawer (`integrity-desk.tsx:1877-1950`) |
| Empty state | no | no | no | No calibration component exists |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No calibration data crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:2385-2481`) has no calibration slice, and `ValiditySummaryView` carries only generic gate rows, security, baselines and completeness (`protocol.ts:412-419`).
- The V8 evidence reaches the dashboard only as `CalibrationMetricEvidence` with `withinBand` and `waived` (`src/farmbench/validity/gates.ts:200-210`), collapsed into one gate row; the observed value, range, unit, review id and scope dimensions are dropped.
- The acceptance decision is not projected: `calibrationAcceptanceGate` returns `blockers`, `blockerRegistry` and `blockerReconciliation` (`calibration.ts:1413-1485`), but neither `ValiditySummaryView` nor the release panel exposes them.
- Waiver scope metadata - `observedMin`, `observedMax`, `sourceVersion`, `expiresOn` (`calibration.ts:1493-1510`) - never appears in any player-facing string, so a player cannot tell why a band is green.
- The release panel's V8 row is `not-evaluated` whenever no release report is stored (`validity-summary.ts:551-560`), and the not-published entry says only that registry and band verdicts are not persisted (`release-evidence.ts:69-75`).
- `calibrationEvidence` already produces `documented`, `accepted` and `rejected` lists plus the blocker reconciliation (`calibration.ts:1661-1718`), and no UI consumes any of them.
- V8 passes waived metrics in `evaluateCalibration` (`gates.ts:973-1000`), so a waived band and a genuinely in-range band look identical in the evidence string.
- `scripts/calibration-report.ts` is the only calibration report surface, and it writes a file, not a dashboard view.
- The glossary has no entry for "band", "deviation review", "sourceVersion" or "waiver" (`src/_astro/src/game/glossary.ts`), and the hints file has no calibration hint (`src/_astro/src/game/hints.ts`).

## Proposed UX

- **Calibration card on the Integrity desk, Boundaries tab:** a one-line summary - "Calibration · 42 bands · 4 out of range · 2 waived · gate enforced" - with a state chip and an "Open bands" button. It earns its place because a green band and a waived band must never look the same.
- **Band table:** band id in a secondary line, metric and observed value leading each row, with range, unit, state (in range / out of range / waived / rejected) and the review id keeping it green. Filter chips for each state with the total always visible.
- **Waiver drawer:** a labelled dialog with review id, the range it covers, sourceVersion, issued and expiry dates, the reason, and three scope rows - range, sourceVersion, expiry - each marked match, mismatch or not recorded.
- **Probe card:** a three-way picker (range, sourceVersion, expired) that attaches a clearly marked test review to one band, states "the band must stop passing", and shows what a pass would mean ("a finding"). A probe banner offers Remove in one action.
- **Acceptance summary:** "4 bands out of range, 2 properly waived, 1 improperly waived - acceptance rejected: B-7 (range)" with each waived band and its review id listed, and the rejected band linked.
- **Gate status row on the release panel:** "Calibration gate: enforced at release" or "Calibration gate: advisory - does not gate", with the acceptance state beside it.
- **Empty state:** "No calibration evidence for this run. Finish a seed-1 season to evaluate the bands."
- Primary flow: (1) the card shows counts and whether the gate is enforced; (2) the player opens a band and reads observed, range and unit; (3) opens its review and sees which scope dimension matches; (4) attaches an expired probe and watches the band stop passing; (5) runs acceptance and reads the rejection naming band and dimension; (6) removes the probe, re-runs acceptance, and files a finding if the bad waiver had been accepted.

## Data and server needs

- Add a `CalibrationEvidenceView` to `ValiditySummaryView` (`protocol.ts:412-419`) carrying per-band `{ id, metric, observed, unit, min, max, withinBand, state, reviewId }`, per-review `{ id, bandId, range, sourceVersion, issuedOn, expiresOn, decision, reason }`, the three scope verdicts, the acceptance `{ ok, status, reason, blockers }` and the gate `{ enforced, reason }`.
- Project `calibrationEvidence()` (`calibration.ts:1661-1718`) and `calibrationAcceptanceGate()` (`calibration.ts:1413-1485`) server-side; never recompute a scope match in Astro.
- Add `GET /api/runs/:runRef/calibration` beside the report and release routes (`src/_elysia/app/src/routes/runs.ts:684-704`), plus a probe endpoint that attaches a review to a copy and returns the re-evaluated bands.
- Keep probe reviews server-owned and removable; a reload must not leave a phantom review.
- Carry the review's scope fields into the V8 evidence string so the existing gate row can name the failing dimension even before the full card ships (`gates.ts:973-1000`).
- Surface `calibrationBlockers` that `publish-gate.ts:95`, `:118-121` already carries additively, so the acceptance reason can reach the release panel.
- Route a calibration finding through the existing ledger (`integrity-plan.ts:686-780`) or an `InboxEntryView` (`protocol.ts:3256`).

## Accessibility

- Keyboard path: Integrity tab (`office-dialog.tsx:193-196`) -> Calibration card -> band row -> waiver drawer -> probe dialog; Escape closes and returns focus to the band row.
- In-range, out-of-range, waived, expired and rejected use icon plus text, never colour alone.
- Values, ranges and dates are tabular with units; a range is always written as two numbers, never a glyph.
- The acceptance summary is a live region (`aria-live="polite"`) so a rejection is announced, and the waiver drawer is a labelled dialog.
- Reduced motion: no count-up on the acceptance summary; final counts appear directly.
- 360 px: the band table becomes cards, and a range wraps as two numbers instead of overflowing.

## Player mental model and learnability

- **Prerequisites:** a band is a numeric range for a metric; a value outside it fails; a deviation review is a scoped exception, not a permanent green.
- **Likely misconception:** "A review is attached, so the band is waived." The review counts only while range, sourceVersion and expiry all match.
- **First success:** open one out-of-range band and see exactly which scope dimension its review fails.
- **Teaching order:** band -> observed versus range -> review -> scope dimensions -> expiry -> acceptance.
- **Safe practice:** probe reviews are labelled, attached to one band, and removable in one action.

## Usability risks

- **A review for a different range keeps the band green** - prevention: each scope dimension is its own match row; recovery: remove or replace the review.
- **An expired review is overlooked** - prevention: "expired 12 days ago" sits beside the review id in the band row; recovery: remove or renew, and the band returns to failing.
- **The aggregate hides an improperly waived band** - prevention: the summary expands to band rows and the rejection names band and dimension; recovery: open the named band.
- **An advisory waiver is read as enforced** - prevention: the gate status row says "advisory"; recovery: file a finding.
- **A missing expiry or sourceVersion is read as a pass** - prevention: "not recorded - cannot be validated" and the band does not count as waived; recovery: request the missing metadata.
- **A disabled Check acceptance with no reason** - prevention: the button runs and reports, or the reason is written under it; recovery: the rejection names the band and dimension.

## Emotional experience and pacing

- **Before:** skepticism - a waived band is a promise, not a proof.
- **During:** diligence with a detective-like pull as each scope dimension turns out to match or not.
- **After:** confidence when every waiver is in scope; focused concern when one is not.
- **Peak and ending:** the peak is catching an expired review that was keeping a band green; the ending is a clean acceptance or a filed finding.

## Juice and feedback moments

- **A band evaluates in range** (level 1): the row settles with its value and range; reduced motion: instant settle; sound: none.
- **A bad waiver is rejected** (level 2): a calm amber card naming the band and failed dimension; reduced motion: static card; sound: one low note, opt-in.
- **Calibration accepted at release** (level 1 on the release panel, level 3 only as a Guided Farm milestone): a static stamp beside the gate row - evidence surfaces stay at ledger level (`theories/juice-theory.md:284`); reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students ever see calibration bands and reviews, or is this operator-only?
- Who may issue a deviation review, and should that authority be visible on the review?
- How long may a review last before renewal, and should an expired review be auto-removed or kept as history?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every band shows its observed value, range and unit from the run.
- [ ] A review's range, sourceVersion and expiry are each shown as match, mismatch or not recorded.
- [ ] An expired, out-of-range or wrong-sourceVersion review cannot keep a band green.
- [ ] The acceptance gate rejects an improperly waived band and names it.
- [ ] An advisory waiver is labelled and never counted as passing.
- [ ] Missing scope metadata reads "cannot be validated", and the band does not count as waived.
- [ ] Bands lead with metric and observed value; band and review ids appear in the drawer, not as row titles.
- [ ] The gate row says "enforced at release" or "advisory - does not gate".
- [ ] At 360 px no horizontal overflow, and axe is clean with a probe review attached.

## Core dependencies (out of scope)

- The calibration bands, their ranges, band evaluation and deviation reviews are validity authority (`src/farmbench/validity/calibration.ts`).
- Scope enforcement for a review - range, sourceVersion, expiry - lives in the calibration module; the UI displays the result.
- The release gate consumes the acceptance decision; the UI shows the verdict and its reasons.
