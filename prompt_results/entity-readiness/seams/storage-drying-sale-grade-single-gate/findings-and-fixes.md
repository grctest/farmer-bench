# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Runtime not re-probed. Counts: Critical 0 · High 1 · Medium 0 · Low 2.

---

## F1 (High, scope corrected) — `settle_specialty_contract` bypasses the single sale-grade and hold gate

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/markets-specialty.ts:1261-1265`
  (grade from `lot.grade`), `:1272-1305` (pricing), tool at `:811`
  (`settle_specialty_contract`). Compare the shared gate
  `src/farmbench/engine/drying.ts:970-1064` and
  `src/farmbench/engine/market-system.ts:1403` (was `:1414` before the refactor).
- Why it matters: the seam's core claim is that every outlet reads one
  persisted grade truth. This outlet uses `lot.grade` directly and never calls
  `effectiveGradeForLot` or `lotGradeHoldQuarantineBlock`. Correction from the
  enhancement pass: the outlet does pass `lotQualityPricingInputs` into
  `settledLotPriceCents` (`markets-specialty.ts:1302-1304`), which docks or
  refuses on DON, germination, bruise, severe moisture and the crop refusal
  matrix (`src/farmbench/engine/market-sale-paths.ts:474-594`), so the
  high-mycotoxin half of the original claim is already mitigated. Still
  missing are the bin-heating/co-storage risk (`drying.ts:1055-1063`), the
  chilling ceiling (`drying.ts:1049-1054`) and the hold/quarantine/unsound
  gate (`src/farmbench/engine/food-safety.ts:547-582`): a held or quarantined
  lot, or one that spot and the elevator grade `sample` for heating, can still
  settle here. That is an economic exploit and a compliance gap.
  Re-verified: `markets-specialty.ts:1261-1305` (source-verified).
- Exact fix: before pricing, compute
  `const gated = effectiveGradeForLot(lot);` and refuse or downgrade when
  `gated === 'sample'`; also run `lotGradeHoldQuarantineBlock(lot, state.clock)`
  and return its code/enabling tool. Use `gated` (not `lot.grade`) as the
  `grade` input to `settledLotPriceCents`.
- Positive regression: a lot with `moisturePct` above the wet threshold or a
  high `donRiskPct` is refused at `settle_specialty_contract` with the same code
  as `sell_spot`, and a clean lot still settles.
- Negative regression: a caller-supplied `grade`/`gradeLabel` argument is
  ignored and echoed, never priced.
- Fix assessment (enhancement pass): **valid as written**, but land it as part
  of the corpus-wide canonical lot-settlement reader (synthesis
  `02-cross-report-conflicts.md` item 5) rather than as a second grade
  computation - do not duplicate the DON/bruise/moisture math that
  `settledLotPriceCents` already applies. The added value here is the hold gate
  and the heating/chilling dimensions.

---

## [INVALIDATED] F2 (Low) — `dryingFeePaidCents` is accumulated on the lot but never read

- Invalidated (enhancement pass): a live reader now exists at
  `src/farmbench/tools/registry/logistics.ts:1601-1618` - it reads
  `dryingFeePaidCents` and sets
  `dryingFeeCents = max(0, rawDryingFeeCents - dryingFeeAlreadyPaidCents)`, which
  is exactly the fix this finding asked for. The field is still written at
  `drying.ts:480-498` and carried at `crop-haul.ts:643-645`. The original text
  below is kept for history; the unbounded-growth remark stands only as a
  minor hygiene note since the value is now credited at settlement.

- Evidence: **source-verified**.
- Location: written at `src/farmbench/engine/drying.ts:480-498`, carried at
  `src/farmbench/engine/crop-haul.ts:643-645`; no consumer was found.
- Why it matters: the field looks like the mechanism that would stop a second
  drying charge at sale, but nothing reads it. A field with no live caller is
  not an implemented loop, so the "a second dry pass cannot double-charge"
  guarantee rests only on the zero-points-to-zero-cost estimate, not on this
  stamp. It also grows unbounded across passes.
- Exact fix: either consume it at the elevator/settlement to offset
  `dryingFeeCents`, or remove it. If kept, assert it is monotonic and bounded.
- Positive regression: after on-farm drying to safe moisture, the elevator
  `drying_charge` line is 0 (or reduced by the already-paid amount).
- Negative regression: drying a lot that was never dried still charges the
  elevator fee once.

---

## F3 (Low) — Dryer cash update bypasses the ledger balance

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/storage.ts:1040-1043` (and the
  partial path `:1187-1195`), after the ledger postings at `:1011-1033`.
  The same pattern also appears in bin prep: `storage.ts:646` sets
  `cashCents: state.finance.cashCents - BIN_PREP_COST_CENTS` after the ledger
  postings at `:614-629`, so the fix should cover all three sites.
  Re-verified: `storage.ts:646`, `:1042`, `:1194` (source-verified).
- Why it matters: `cashCents: state.finance.cashCents - totalCents` is used
  instead of `accountBalanceCents(ledger, 'cash')`. If opening cash ever drifts
  from the ledger account, the two diverge and the drying cost is misstated.
- Exact fix: set `cashCents` from the posted ledger balance, matching other
  handlers.
- Positive regression: after drying, `finance.cashCents` equals the ledger cash
  balance.
- Negative regression: an insufficient-funds request leaves both unchanged
  (`:1001-1010`).

---

## New findings (enhancement pass)

## NEW-01 (Low) — Dryer fuel stock is checked but never consumed, and `NO_DRYER_FUEL` names a recovery that cannot refill it

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/storage.ts:983-997` and `:1086-1100`
  (`enablingTool: 'refuel_generator'`); `refuel_generator` handler
  `src/farmbench/tools/registry/infrastructure.ts:699-780`; the tank field is
  declared at `src/farmbench/engine/state/types.ts:546`.
- Why it matters: no source ever writes `dryer.fuelGallonsAvailable` (only unit
  tests construct it), the drying handlers never decrement it after a batch
  (`storage.ts:1034-1045`), and the only registered refuel tool raises
  `extendedSystems.power.generatorFuelL` (`infrastructure.ts:769`), not the
  dryer tank. If a saved dryer ever carries a metered tank, `NO_DRYER_FUEL` is
  a dead end whose named enabling tool cannot clear it; in the standard
  scenario the gate simply never fires because the field is never initialised.
- Exact fix: decrement `dryer.fuelGallonsAvailable` by `fuelGallons` in both
  dry paths and let `refuel_generator` (or a dedicated dryer-refuel action)
  top it up; if the tank is not modelled, delete the gate fields instead of
  advertising an unreachable recovery.
- Positive regression: a dryer seeded with 5 gal and a batch needing 10 gal
  returns `NO_DRYER_FUEL`; after adding dryer fuel the same batch succeeds and
  the tank drops by the gallons burned.
- Negative regression: a dryer with no tank field still dries and charges the
  per-batch fuel expense exactly once.
- Note: this duplicates the canonical dryer-lifecycle finding in
  `prompt_results/consequences/equipment/06-grain-storage-and-drying/findings-and-fixes.md`
  (and `entity-readiness/automation/grain-dryer-controller`); fix it once in
  the dryer owner.

---

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F1 | **Corrected** - High kept; scope narrowed to the hold/quarantine, heating and chilling gates because `settledLotPriceCents` already applies DON/bruise/moisture docks; stale `market-system.ts:1414` -> `:1403`. |
| F2 | **Invalidated** - `dryingFeePaidCents` is now consumed at `logistics.ts:1601-1618`. |
| F3 | **Confirmed** - `storage.ts:1042`, `:1194`; same pattern at `:646`. |
| NEW-01 | **New** - dryer fuel tank never consumed; `NO_DRYER_FUEL` recovery dead (canonical report: consequences/equipment/06-grain-storage-and-drying). |

Counts: confirmed 1 · corrected 1 · invalidated 1 · new 1. No runtime was
probed; every disposition above is source-verified.
