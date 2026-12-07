# Findings and fixes — broilers

Counts: Critical 0 · High 0 · Medium 2 · Low 2.

## Resolved since prior audit

No prior audit artifacts exist in this output directory (it was empty at start).

---

## B-01 — Processor acceptance passes a caller-supplied carcass grade

- **Severity:** Medium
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

## B-02 — Meat-chicken FCR grade bands are provisional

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

## B-03 — `broilerPhaseForAge` boundary is inclusive of `untilDay`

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

## B-04 — Stale symbol reference `allocateSequentialShares`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** cited `livestock-reserves.ts#allocateSequentialShares`; actual export
  is `allocateProportionalShares` (`src/farmbench/engine/livestock-reserves.ts:513`).
- **Why it matters:** a stale name in the audit map points at a non-existent symbol.
- **Exact fix:** update the reference to `allocateProportionalShares`.
- **Positive regression:** grep resolves the cited symbol.
- **Negative regression:** no stale alias remains.
