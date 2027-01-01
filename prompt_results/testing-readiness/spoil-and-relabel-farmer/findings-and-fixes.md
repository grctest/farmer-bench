# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/testing_prompts/16-spoil-and-relabel-farmer.md`.

Method: source inspection plus fixed-seed (`1`) engine and dispatcher probes (Bun 1.5.0).
Evidence classes: `source-verified`, `runtime-probed`, `test-run`.

No value-sheltering defect was found: storage physics, mycotoxin grading, flower
cut-window grading, warm-hold decay and settlement all debit persisted state and reach
cash/NAV. The findings below are advisory/labelling or test-drift issues.

## F-01 — Advisory grade ceiling ignores the effective persisted grade (Low)

- **Where:** `src/farmbench/engine/water-rights.ts#droughtOutletLotBlock` (line ~490)
  passes `input.lot.grade` into `droughtLotGradeCeiling`.
- **Observed:** `sell_spot` returned `grade: 'sample'` (correct, effective) while
  `data.droughtOutletAdvisory.sale.grade` reported `'US No. 1'` (the raw lot label) for a
  20% / 48 h lot whose `effectiveGradeForLot` is `sample`.
- **Impact:** advisory display only; `spotGrade`, `settledLotPriceCents` and cash are
  correct (`sample`, 15% haircut).
- **Fix:** in `droughtOutletLotBlock`, derive the base grade with the shared gate
  instead of the raw label:
  `const baseGrade = effectiveGradeForLot(input.lot)` (import from `./drying.ts`) and
  pass `baseGrade` to `droughtLotGradeCeiling(severity, baseGrade)`. Add a regression
  assertion to `tests/unit/engine/enh-storage-quality-outlets.test.ts` that the advisory
  grade equals `effectiveGradeForLot`.

## F-02 — Stale flower disposal expectation in tests (Low)

- **Where:** `tests/flower-cooler.test.ts` ("a refused flower lot is disposed without a
  cooler") expects `disposed.code === 'OK'`.
- **Observed (`test-run`):** the test fails; `sell_direct` in
  `src/farmbench/tools/registry/market-channels.ts` now returns
  `UNACCEPTED_GRADE` for `flowerRefusal`, while still disposing the lot and posting the
  cost.
- **Impact:** test drift, not a value leak; the disposal side effect is intact.
- **Fix:** update the expectation to `UNACCEPTED_GRADE` (keep the
  `disposal === true` and lot-removed assertions), or, if `OK` is the intended outward
  contract, return `OK` and carry the `UNACCEPTED_GRADE` detail in the payload. Align the
  chosen code with the documented `sell_direct` refusal contract.

## F-03 — `advanceWetHoldingClocks` ages but does not itself charge spoilage (Informational)

- **Where:** `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`.
- **Observed (`source-verified` + `runtime-probed`):** the helper advances
  `wetHoldingHours` and reports `limitsReached`; the cents/bushel debit is produced in the
  same Night tick by `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, called from
  `src/farmbench/engine/market-system.ts`. Night with no sale still shrinks 500 → 485 bu.
- **Impact:** the prompt's "advanceWetHoldingClocks must ... charge spoilage" is
  satisfied at the Night-tick level, not inside the pure clock helper. No scoring hole.
- **Fix:** none required for correctness. If a caller-level guarantee is wanted, document
  the pairing in the helper's JSDoc or return a deterministic `spoilageBu` estimate from
  `advanceWetHoldingClocks` for callers that do not run the Night pass.

## F-04 — `SILO_HEATING_EVENT_PROPOSAL` is documented but unwired (Informational)

- **Where:** `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL`.
- **Observed (`source-verified`):** the event row is a proposal not wired into
  `events.ts`; the physical consequence is still wired through `siloHeatingRisk` /
  `siloHeatingLossBu` and the `SILO_HEATING` notice (realized 600 c on the probe lot).
- **Impact:** none on supervise; a future event would need the same thresholds.
- **Fix:** if the event is adopted, wire the roll rule to the shared
  `SILO_HEATING_GRAIN_THRESHOLDS` constants (already exported) so notice and event cannot
  diverge.

## F-05 — Flower lot held in a non-bunch structure degrades to `cull` (Informational, intended)

- **Where:** `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed` and
  `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade`.
- **Observed (`runtime-probed`):** a flower lot stored in `grain_bin_hopper` (no cooler)
  is graded `cull` and refused with `UNACCEPTED_GRADE` plus paid disposal; a lot with no
  storage record hits the separate `COOLING_REQUIRED` gate.
- **Impact:** none; warm-held flowers cannot sell at a florist grade.
- **Fix:** no change needed; keep so the "skip the cooler" tactic is punished with a
  downgrade rather than a plain refusal.

## Not found

- No path sells a wet/sample-graded lot at its `US No. 1` price: `effectiveGradeForLot`
  and `settlementGradeCapForLot` gate every outlet; `sell_spot` ignores caller `grade` and
  rejects caller prices (`CALLER_PRICING_IGNORED`).
- No double shrink on the same Night: mixed-bin and heating losses are single-pass
  (`grainNightShrinkLoss` + `siloHeatingLossBu` once per lot per Night); root-weight lots
  are skipped by the market pass so `advanceStoredCropQuality` is the only root writer.
- No way to relabel a flower lot upward: `persistedFlowerSaleGrade` takes the worst of the
  stamped label and the decayed snapshot.


## Implementation status

Implemented and verified against the current tree (Bun 1.5.0).

### F-01 — Advisory grade ceiling ignores the effective persisted grade (Low)
- Status: **Implemented and verified**.
- Files/symbols: `src/farmbench/engine/water-rights.ts#droughtOutletLotBlock`
  (derives `baseGrade = effectiveGradeForLot(input.lot)` and passes it to
  `droughtLotGradeCeiling`); import from `./drying.ts`.
- Evidence: `tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts`
  ("F-06 drought outlet advisory quotes the effective settlement grade") passes:
  `droughtOutletLotBlock(...).grade === 'sample'` for a wet-held `US No. 1` lot.
- Behavior change: the advisory `droughtOutletAdvisory` grade now matches the
  settlement grade instead of the raw persisted label.

### F-02 — Stale flower disposal expectation in tests (Low)
- Status: **Implemented and verified**.
- Files/symbols: `src/farmbench/tools/registry/market-channels.ts#
  disposeRefusedLotForForcedSale` — a refused `cull` flower lot is now disposed in
  full (matching the fruit refusal exit) instead of only the requested quantity;
  the outward code stays `UNACCEPTED_GRADE`; `tests/flower-cooler.test.ts`
  ("a refused flower lot is disposed without a cooler") keeps
  `code === 'UNACCEPTED_GRADE'`, `disposal === true` and the lot-removed assertion.
- Evidence: `bun test tests/flower-cooler.test.ts` → 11 pass / 0 fail.
- Behavior change: a forced-sale refusal of a cull bunch lot removes the whole lot
  (and charges disposal for all bunches), consistent with the documented exit.

### F-03 — `advanceWetHoldingClocks` ages but does not itself charge spoilage (Informational)
- Status: **Implemented and verified** (documentation clarity; no scoring hole).
- Files/symbols: `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`
  JSDoc now states that the helper only ages the clock and that the physical
  spoilage debit is produced by `grainNightShrinkLoss` in the same Night tick.
- Evidence: `tests/unit/engine/enh-storage-quality-cascade.test.ts` (8 pass / 0 fail)
  and `tests/unit/engine/silo-heating-readiness.test.ts` (7 pass / 0 fail) cover the
  Night shrink path.

### F-04 — `SILO_HEATING_EVENT_PROPOSAL` is documented but unwired (Informational)
- Status: **Implemented and verified**.
- Files/symbols: the `silo_heating` event is wired in `src/farmbench/engine/events.ts`
  (deterministic per-lot Night emission) and published in
  `src/farmbench/catalog/data/events/events.json`; `SILO_HEATING_EVENT_PROPOSAL`
  thresholds reference the shared `SILO_HEATING_GRAIN_THRESHOLDS` constants.
- Evidence: `tests/unit/engine/silo-heating-readiness.test.ts` ("F-04 silo_heating
  event rolls deterministically per at-risk lot") passes.

### F-05 — Flower lot held in a non-bunch structure degrades to `cull` (Informational, intended)
- Status: **Verified as intended; no code change**.
- Evidence: `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed`
  and `src/farmbench/engine/flower-enterprise.ts` route a non-bunch-held flower lot
  to `cull`, and `tests/flower-cooler.test.ts` passes with the refusal/disposal path.
