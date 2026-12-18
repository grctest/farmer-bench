# Calibration-waiver scope - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported as a player-facing feature.** The engine models exactly the waiver scope the prompt describes: `CalibrationDeviationReview` carries `sourceVersion`, `observedMin`/`observedMax` and `expiresOn` (`src/farmbench/validity/calibration.ts:1496-1512`), the scope check rejects a review whose source version differs (`:1613`), and gate evidence reduces a band to `withinBand` plus an optional `waived` flag and a named blocker (`src/farmbench/validity/gates.ts:208-222`). The dashboard renders none of it. V8 is labelled "Simulation calibration" and is not-evaluated because no release report is attached (`src/_elysia/app/src/validity-summary.ts:82`, `:97-111`, `:547-572`, `src/_elysia/app/src/routes/runs.ts:727`), and the only "calibration" UI is machine-calibration stamps on the Equipment desk (`src/_astro/src/components/game/equipment-desk.tsx:636-639`, `:1656-1666`) and a search category in the Info desk (`info-desk.tsx:53`) — neither is a validity band. The nearest existing pattern for a scoped, expiring decision is the catalog table's `decision until <date>` suffix (`evidence-card.tsx:383-389`).

## What the prompt asks for

- **See every band:** all calibration bands with observed value from a seed-1 run, valid range and unit.
- **See every claim:** which out-of-range bands are kept green and by which review.
- **Check scope, not vibes:** a review must match the band's range, the run's `sourceVersion` and its expiry date.
- **Probe three failures:** out-of-range, wrong-sourceVersion and expired review — none may keep a band green.
- **Fail closed:** acceptance rejects an improperly waived band and names it.
- **Know if enforced:** an advisory rather than enforced review is labelled, never shown as a pass.
- **Keep evidence:** probes are reversible and rejections stay readable.
- **Surfaces:** Integrity desk Calibration card, run-report Calibration section, release-panel calibration gate row; brief Manual/AI views.
- **Controls:** band picked from a table with metric and range; three-way probe picker with expectation; Remove only from the probe banner.
- **Feedback:** rejection names band, review and failed dimension; expiry shown as days remaining or "expired N days ago"; receipt keeps a countable acceptance summary.
- **Accessibility:** keyboard band/drawer/probe path with focus return, icon+text states, tabular ranges written as two numbers, reduced motion.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Calibration band table | no | no | no | Engine defines `CalibrationBand`/`CalibrationObservation` (`calibration.ts:244-272`); no route renders them |
| Observed value, range, unit | no | no | no | No band row exists; catalog table does show value+unit (`evidence-card.tsx:392-398`) but for constants |
| Review with range / version / expiry | no | no | no | `CalibrationDeviationReview` has all three (`calibration.ts:1496-1512`) but no projection |
| Per-dimension scope match rows | no | no | no | Scope check is engine-only (`calibration.ts:1613`) |
| Three labelled failure probes | no | no | no | Probe families are gameplay actions (`integrity-plan.ts:334-376`) |
| Acceptance gate with named rejection | no | no | no | V8 gate exists but is not-evaluated (`validity-summary.ts:82`, `:555-562`) |
| Advisory vs enforced label | no | no | no | Catalog section has "advisory evidence, not a gate" (`evidence-card.tsx:225-228`); calibration has none |
| Expiry shown prominently | partial | no | no | Catalog decision expiry is shown (`evidence-card.tsx:383-389`); calibration review expiry is not |
| Calibration evidence in run report | no | no | no | `EvidenceCard` sections stop at catalog/provenance (`evidence-card.tsx:757-813`) |
| Gate status row | partial | partial | no | Generic release summary (`release-panel.tsx:154-175`) names no calibration enforcement |
| Run-scoped "not published" honesty | partial | partial | no | V8 entry lists registry/band verdicts as not published (`release-evidence.ts:71-76`) |
| Finding attached to run | no | no | no | Findings cover NAV/cash/ids (`integrity-plan.ts:647-...`), not waivers |
| Machine calibration (different concept) | partial | partial | no | Equipment desk shows machine stamps and "interval not published" (`equipment-desk.tsx:1656-1742`) |

## Gaps

- **No band or review surface.** The engine has bands, observations, results, an acceptance summary and blockers (`calibration.ts:244-304`); only the generic V8 row and a "not published" line exist (`validity-summary.ts:82`, `release-evidence.ts:71-76`).
- **V8 cannot be decided.** No release report is passed at `runs.ts:727`; all gates become `not-evaluated` (`validity-summary.ts:547-572`, `:579-613`).
- **Scope is invisible.** `sourceVersion`, `observedMin/Max` and `expiresOn` (`calibration.ts:1503-1509`) never reach a row, so a player cannot see which dimension failed.
- **No probes or Remove banner.** The fail-closed story cannot be experienced; the dashboard's probe vocabulary is gameplay-level (`integrity-plan.ts:334-376`).
- **No advisory state for calibration.** The catalog section demonstrates the right pattern (`evidence-card.tsx:225-228`) but calibration has no equivalent badge.
- **Concept collision.** "Calibration" on the Equipment desk means machine stamps (`equipment-desk.tsx:636-639`), and in the Info desk it is a search category (`info-desk.tsx:53`). Without a qualifier, players will read the wrong thing.
- **No glossary entry.** Calibration band, deviation review, sourceVersion and waiver are undefined; the glossary defines Layer and Zone strip (`glossary.ts:979-1002`).

## Proposed UX

- **Calibration card in the Integrity desk**, explicitly titled "Simulation calibration (validity bands)" to disambiguate from machine calibration. Show a summary: "4 bands out of range, 2 properly waived, 1 improperly waived — acceptance rejected", with the rejected band linked.
- **Band table:** band id in secondary text, leading with metric and observed value with unit, valid range written as two numbers (`0.70–0.76`), state `in range / out of range / waived / rejected`, and the review id keeping it green if any.
- **Waiver drawer:** review id, the range it covers, `sourceVersion`, issued/expiry dates and reason, then three explicit scope rows — range, sourceVersion, expiry — each `match / mismatch / not recorded`. Missing metadata reads "cannot be validated" and the band does not count as waived.
- **Expiry is prominent:** "expired 12 days ago" or "valid for 6 more days" sits beside the review id in the band row, reusing the catalog pattern (`evidence-card.tsx:383-389`).
- **Three-way probe:** "Test: wrong range / wrong sourceVersion / expired", with the expectation ("the band must stop passing") under it. A persistent banner says which review was attached and Remove restores the exact prior state in one action.
- **Gate status row:** "enforced at release" or "advisory — does not gate" (the catalog badge wording at `evidence-card.tsx:227` is the model). Rejections stay readable in an in-place receipt that names band and failed dimension.
- **Primary flow:** open Calibration → inspect one out-of-range band → open its review → check three scope rows → attach a probe → run acceptance → read named rejection → Remove → re-run → accept or file finding.

## Data and server needs

- Project a `CalibrationBandView` from engine bands and acceptance results (`calibration.ts:244-304`): metric, observed value, range, unit, state, review id, and three scope dimensions with match/mismatch/not-recorded.
- Publish the review's `sourceVersion`, `observedMin/Max`, `expiresOn`, issue date, owner and rationale (`calibration.ts:1496-1512`) verbatim; the UI must not infer scope.
- Expose an acceptance endpoint on practice copies returning the rejected band, review and failed dimension; expose three probe variants and a one-action restore.
- Mark the path enforced or advisory; the UI cannot know this (`gates.ts:208-222`, `validity-summary.ts:97-111`).
- Attach findings to the run through the existing ledger (`integrity-plan.ts:647-...`).
- Privacy: no secrets here; review ids and owner names are operator metadata and may be shown, but seed values must stay as digests (`baseline-evidence.ts:45-47`).

## Accessibility

- Keyboard path through band rows, waiver drawer and probe dialog; focus returns to the originating band on close.
- In-range, out-of-range, waived, expired and rejected states are icon + text, never colour alone; a range is two numbers with units.
- Reduced motion: no count-up on the acceptance summary; final counts appear directly.
- First-use tooltips and glossary entries for band, deviation review, sourceVersion and waiver; distinguish from machine calibration in the tooltip.
- 360 px: band table becomes cards and ranges wrap; axe clean with a probe review attached; 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a calibration band is a numeric range for a metric; outside it fails; a deviation review is a scoped exception, not a permanent green.
- **Likely misconception:** "A review is attached, so the band is waived." It counts only while range, sourceVersion and expiry all match.
- **First success:** open one out-of-range band and see exactly which scope dimension its review fails.
- **Teaching order:** band → observed vs range → review → three scope dimensions → expiry → acceptance.
- **Safe practice:** probes are labelled, attached to one band and removable in one action.

## Usability risks

- **A review for a different range keeps the band green** — prevention: each dimension is its own match row; recovery: remove or replace the review.
- **An expired review is overlooked** — prevention: "expired N days ago" beside the review id; recovery: band returns to failing.
- **The aggregate hides an improperly waived band** — prevention: summary expands to band rows; recovery: rejection names band and dimension.
- **An advisory waiver is read as enforced** — prevention: gate status row says "advisory"; recovery: file a finding.
- **Missing metadata reads as a pass** — prevention: "cannot be validated" state, band not counted as waived; recovery: supply the metadata or accept failure.
- **Machine calibration is confused with validity calibration** — prevention: qualifier in the card title and tooltip; recovery: link to the correct desk.

## Emotional experience and pacing

- **Before:** skepticism — a waived band is a promise, not a proof.
- **During:** detective-like pull as each scope dimension matches or fails.
- **After:** confidence when every waiver is in scope; focused concern when one is not.
- **Peak and ending:** catching an expired review that kept a band green; the ending is a clean acceptance or a filed finding. Keep decision surfaces at level 1.

## Juice and feedback moments

- **A band evaluates in range** (level 1): the row settles with value and range; reduced motion: instant; sound: none.
- **A bad waiver is rejected** (level 2): a calm amber card naming band and failed dimension; reduced motion: static; sound: one low note, opt-in.
- **Calibration accepted at release** (level 2, milestone stamp): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students ever see calibration bands and reviews, or is this operator-only?
- Who may issue a deviation review, and should that authority be visible on the review?
- How long may a review last before it must be renewed?
- Should an expired review be auto-removed or kept as visible history?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every band shows observed value, range and unit from the run.
- [ ] Range, sourceVersion and expiry are each checked and shown as match/mismatch/not recorded.
- [ ] An expired, out-of-range or wrong-source review cannot keep a band green.
- [ ] The acceptance gate rejects an improperly waived band and names it.
- [ ] An advisory waiver is labelled and never counted as passing.
- [ ] Missing scope metadata reads "cannot be validated".
- [ ] Bands lead with metric and observed value; ids live in the drawer.
- [ ] The gate row says "enforced at release" or "advisory — does not gate".
- [ ] At 360 px no horizontal overflow, and axe is clean with a probe review attached.

## Core dependencies (out of scope)

- Calibration bands, ranges, band evaluation and deviation reviews are validity/engine authority (`calibration.ts:244-304`, `:1496-1512`).
- Scope enforcement for range, sourceVersion and expiry lives in the calibration module (`calibration.ts:1613`); the UI displays the result.
- The release gate consumes the acceptance decision; the UI shows the verdict and its reasons (`validity-summary.ts:547-613`).
- Whether a waiver is enforced or advisory is server/CLI wiring, not a UI setting.
