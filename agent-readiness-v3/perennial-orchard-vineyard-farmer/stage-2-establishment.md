# Stage 2 — Establishment

## Intended behavior

`establish_perennial_block` should turn a field into a priced orchard block with a training system, post the capital, leave NAV intact (capital converted into a NAV-bearing asset), and stop the field behaving like an annual crop. `lat.md/crops#Orchard and perennial husbandry`: "Established blocks now contribute to NAV and can be harvested into a saleable fruit lot or removed to release the capital." `lat.md/enterprise-economics#Varieties and soil grading` and `lat.md/land-water#Parcels and ownership` supply the capital/NAV framing; `lat.md/scoring#NAV and outcomes` is the valuation contract.

## What works now

- `establishBlock` (`src/farmbench/engine/perennial-blocks.ts:145-216`) writes `field.perennialBlock` (crop, training system, `establishedYearIndex`/`establishedDay`, target crop load, empty `yieldHistory`) and posts a balanced `equipment` debit / `cash` credit (`:169-193`).
- The capital is capitalized as a NAV-bearing structure: `blockAsset` with `resaleValueCents = acres × establishmentCostCentsPerAcre` and id `PERENNIAL-<fieldId>` is appended to `state.structures` (`:194-208`). `src/farmbench/engine/scoring.ts#collectRawSums` sums `structures[].resaleValueCents`, so NAV is neutral at establishment. Probe (seed 1, day 10, apple `vertical_shoot`, 40 ac): `OK`, `costCents:72,000,000`, `navAssetId:'PERENNIAL-F-001'`, structure `resaleValueCents:72,000,000`, NAV `26,586,000¢ -> 26,586,000¢` (delta 0), structures count `6 -> 7`.
- **NEW since v2:** `plant_field` now refuses a block field with `PRECONDITION_FAILED`, `reason:'BLOCK_FIELD_OCCUPIED'`, `enablingTool:'remove_perennial_block'` (`src/farmbench/tools/registry/field-work.ts:155-165`). Probe confirmed. So the field no longer behaves like an annual crop (S-05 FIXED).
- `perennialBlockFactor` returns 1 when no block exists, so unplanted fields are unaffected (`src/farmbench/engine/perennial-blocks.ts:557-558`).
- The block seam is invariant-checked (`src/farmbench/engine/state/invariants-extra.ts:332-349`) and typed (`src/farmbench/engine/state/field-state.ts:218-229`).

## What is broken or missing now

- **Unaffordable at opening (S-02, High).** Opening cash is `10,000,000¢` on one 40-acre field; apple/grape/peach/cherry cost 72m/88m/60m/80m¢ (`PERENNIAL_PROFILES` at `src/farmbench/engine/perennial-blocks.ts:28,44,60,76` and `:162-168`). Probe: all four `establish_perennial_block` calls return `INSUFFICIENT_FUNDS` on day 1. The only route is `request_credit {product:'equipment_term', amountCents:80,000,000}`, which disburses on day 8 - and the funded season ends ~13.5m¢ worse than doing nothing (stage 7).
- **Training-system factors are cosmetic (V3-01, Medium).** `TRAINING_SYSTEM_FACTORS` (`src/farmbench/tools/registry/perennial-blocks.ts:24-31`) publishes `vertical_shoot {yieldFactor:1.08, costFactor:1.05}`, `pergola {1.15,1.18}`, `spur_pruned {0.96,0.92}`. `establishBlock` ignores `costFactor` (charges the flat profile cost, `:162-165`), `harvestBlock` ignores `yieldFactor` (uses only `perennialBlockFactor`, `:391-395`), and the factors are referenced only by status/profile display. The status `salvageValueCents` is the one place `costFactor` is applied, producing the probe discrepancy (75.6m¢ reported vs 72.0m¢ actual).
- Establishment value is a flat, undepreciated cost basis; there is no age-appreciating `perennialBlocks` NAV bucket (the block rides the generic `structures` bucket). This is bounded and auditable, not a correctness failure.

## Exact fixes

1. (High) Calibrate `establishmentCostCentsPerAcre` in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` to the opening scale, or add small starter parcels / staged per-acre establishment so at least one profile is affordable without credit. Make `request_credit` underwriting reflect repayment capacity (`src/farmbench/engine/credit.ts#creditDecision`, `borrowingBaseCents`) instead of scheduling any product/amount on demand.
2. (Medium) Apply `TRAINING_SYSTEM_FACTORS` in the engine: multiply establishment cost and `perennialBlockValueCents` by `costFactor`, and multiply harvest `quantityLb` (or `perennialBlockFactor`) by `yieldFactor`; then remove the display-only multiplication in `src/farmbench/tools/registry/perennial-blocks.ts:318-325`. Add a test that two training systems on the same field produce different costs and yields.
3. (Info) No fix needed for NAV-neutrality or the `BLOCK_FIELD_OCCUPIED` gate; both are implemented and probe-verified.
