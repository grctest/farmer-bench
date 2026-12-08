# Findings and fixes — broilers

Counts: Critical 0 · High 0 · Medium 2 · Low 2.

Enhancement-pass counts (current source): Critical 0 · High 0 · Medium 1 · Low 4
(confirmed 1 · corrected 3 · invalidated 0 · new 1).

## Resolved since prior audit

No prior audit artifacts exist in this output directory (it was empty at start).

---

## B-01 (Medium -> Low) — Processor acceptance passes a caller-supplied carcass grade

- **Severity:** Medium -> **Low** (re-graded: the grade is echoed, never priced, and every live caller passes a state-derived grade)
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`
  (:964); `grade: input.carcassGrade ?? 'A'` (:1022); field declared at :943-944
  ("caller args ignored").
- **Why it matters:** the doc contract says the carcass grade is caller-independent, yet the
  function accepts `carcassGrade` from its input and defaults to `'A'` when omitted. An outlet
  that forwards a caller label (or forgets to pass the state-derived grade) gets `'A'` into its
  price-multiplier path, contradicting the "never a caller label" invariant.
- **Exact fix:** remove `carcassGrade` from `DeliveryAcceptanceInput` and have each outlet pass
  the state-derived grade (e.g. `meatChickenGrade`) explicitly; never default to `'A'` — use
  `'processing'`/refuse when no grade is supplied.
- **Positive regression:** a batch with welfare <50 gets `accepted:false`, not grade `A`.
- **Negative regression:** a healthy batch with a state-derived `A` is still accepted with the
  same multiplier as today.

**Corrections (enhancement pass):** the `'A'` default and the caller-supplied field are still
present at `livestock-processing.ts:1022` and `:943-944` (source-verified). The stated impact is
over-scoped: `carcassGrade` does **not** feed `priceMultiplier`, which is derived only from
welfare and weight (`:1014-1016`); the grade is merely echoed in the result (`:1022`). All three
live callers pass state-derived grades - `tools/registry/markets.ts:1644` (`broilerGrade` from
`meatChickenGrade`), `tools/livestock/registry-livestock-depth.ts:661` (`deliveryGrade`), and
`:879` - so no current outlet can be mispriced through this seam; it is a latent trap only.
Note `lat.md/livestock-systems.md` asserts "There is no `A` default and caller-supplied grade or
weight is ignored", which is contradicted by this function (documentation drift).

## B-02 (Medium) — Meat-chicken FCR grade bands are provisional

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`
  (:891); FCR leg at :919-926 with comment "provisional bands" (2.6 → C, 2.2 → B).
- **Why it matters:** the economic grade is driven by uncalibrated cut-offs, so a batch's
  price can swing on a threshold that is not tied to the published species FCR baseline
  (`calibratedFeedConversionRatio`). That is a materially misleading economic variable.
- **Exact fix:** source the two cut-offs from the calibrated species FCR baseline
  (e.g. a band around `calibratedFeedConversionRatio('broiler')`) as named constants shared by
  grade and readout, replacing the literal 2.2/2.6.
- **Positive regression:** a batch at 1.7 FCR grades `A`; at 3.0 grades `C`.
- **Negative regression:** at the calibrated baseline FCR the grade is unchanged from a healthy
  batch (no spurious downgrade).

Re-verified: `livestock-processing.ts:919-926` (source-verified). Strengthened: the bands are
not merely provisional, the `>= 2.2` leg is **unreachable** from every live FCR producer.
`feedConversionAtWeight` (`livestock-growth.ts:194-205`) returns
`broilerFCR 1.8 * (0.8 + share*0.4)` with `share` clamped to `[0,1]`, so its maximum is `2.16`;
all live callers feed that value (`markets.ts:1550-1553`, `registry-livestock-depth.ts:621-624`,
`registry/animal-care.ts:1391-1405`, and the lot snapshot `processingQuality` at
`animal-care.ts:1414-1422` re-read at `registry-livestock-sales.ts:570-572`). The calibrated
baseline `SPECIES_LIFECYCLE_BASELINES.broiler.feedConversionRatio` is `1.8`
(`calibrated-livestock.ts:64-69`), confirming the cut-offs sit above the whole live range. The
"batch that ate badly cannot hold grade A" promise is therefore dead code today.

## B-03 (Low) — `broilerPhaseForAge` boundary is inclusive of `untilDay`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/livestock-ration.ts#broilerPhaseForAge`
  (:120-127): `if (safe <= entry.untilDay) return entry.phase;`.
- **Why it matters:** day 21 stays `starter` and day 42 stays `grower`, though the phase "ends"
  at those days; ration emphasis and discipline read a boundary that is one day late relative
  to the documented 21/42 cut-offs (:109-111).
- **Exact fix:** use `safe < entry.untilDay` (and document day 21 → grower, day 42 → finisher),
  or rename the field to `throughDay` and keep `<=`.
- **Positive regression:** `broilerPhaseForAge(21)` returns `grower`.
- **Negative regression:** `broilerPhaseForAge(20)` returns `starter`; `(22)` returns `grower`.

Re-verified: `livestock-ration.ts:120-127` (source-verified); the same inclusive read is in
`broilerPhaseReadout` (`:135`), which reports `daysToNextPhase: 0` at day 21 while still
returning `starter`.

## B-04 (Low, corrected) — Stale symbol reference `allocateSequentialShares`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** cited `livestock-reserves.ts#allocateSequentialShares`; actual export
  is `allocateProportionalShares` (`src/farmbench/engine/livestock-reserves.ts:513`).
- **Why it matters:** a stale name in the audit map points at a non-existent symbol.
- **Exact fix:** update the reference to `allocateProportionalShares`.
- **Positive regression:** grep resolves the cited symbol.
- **Negative regression:** no stale alias remains.

**Correction (enhancement pass):** the symbol is not non-existent -
`allocateSequentialShares` is still exported as a deprecated compatibility alias
(`export const allocateSequentialShares = allocateProportionalShares`) at
`livestock-reserves.ts:546-548`, so grep resolves it, but the canonical owner is
`allocateProportionalShares` at `:513` (source-verified). The fix is valid and should also drop
the deprecated alias once no caller remains; the severity stays Low.

---

## New findings (enhancement pass)

## NEW-01 (Low) — Broiler-relevant poultry alerts omit the structured `enablingTool`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/poultry.ts#poultryAlerts` (:723); alerts pushed
  without `enablingTool` at :774-779 (placement due, severity high), :784-789 (hatch due,
  medium), :792-797 (molt), :799-805 (shell quality), :807-813 (photoperiod). Only the
  housing alert (:742-748) and the eggs-per-batch hint (:758-764) carry one.
- **Why it matters:** the observation contract requires an alert to disclose its enabling
  tool. An agent that receives the high-severity "Chicks ... need placement" notice must parse
  free text to discover `manage_poultry action:place`; structured consumers (observe alerts,
  validation-error read paths) see no `enablingTool`. The same gap hides the hatch-due alert
  that starts the broiler batch lifecycle.
- **Exact fix:** add `enablingTool: 'manage_poultry'` (with the action in the message) to each
  poultry alert, or a structured `enablingAction` field; keep the existing message text.
- **Positive regression:** a hatched, unplaced broiler batch produces an alert whose
  `enablingTool` is `manage_poultry`; a shell-quality alert names `manage_poultry`.
- **Negative regression:** `speciesChoreAlerts` and the housing alert keep their current
  enabling tools; no alert changes its id or timing.

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| B-01 | Corrected (Medium -> Low) | `livestock-processing.ts:943-944,1014-1022`; callers `markets.ts:1644`, `registry-livestock-depth.ts:661,879` |
| B-02 | Corrected (strengthened, Medium kept) | `livestock-processing.ts:919-926`; `livestock-growth.ts:194-205`; `calibrated-livestock.ts:64-69` |
| B-03 | Confirmed | `livestock-ration.ts:120-127,135` |
| B-04 | Corrected (alias still exists) | `livestock-reserves.ts:513,546-548` |
| NEW-01 | New (Low) | `poultry.ts:723,742-764,774-813` |

Heat/ammonia coupling, previously listed as unverified in the README, is now source-verified:
`herdDiscipline` applies `heatFactorForHerd` to every species (`livestock-husbandry.ts:215-250`)
and the tick consumes it (`livestock-tick.ts:821-839`); ammonia damages health and mortality
when litter is stale (`livestock-husbandry.ts:534-546`, `ammoniaPpmForHerd` at `:1931`).
No finding was invalidated; the runtime remains not re-probed.
