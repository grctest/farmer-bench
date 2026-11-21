# Stage 6 — Exit

## Intended behavior

An established block should be removable, with its NAV-bearing asset released and sunk capital recovered as cash before the horizon ends. `lat.md/crops#Orchard and perennial husbandry`: "or removed to release the capital"; `lat.md/enterprise-economics#Upkeep, insurance, and lending` and `lat.md/scoring#NAV and outcomes` frame capital recovery and NAV.

## What works now

- `removeBlock` (`src/farmbench/engine/perennial-blocks.ts:493-549`) is exposed as `remove_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:219-237`). It validates the field/block/crop, strips `field.perennialBlock`, removes the `PERENNIAL-<fieldId>` structure, and posts a balanced `cash` debit / `equipment` credit for salvage (`:508-527`).
- **FIXED since v2 (N-02):** salvage is now the full undepreciated book value (`perennialBlockValueCents`, `:507`), so removal is NAV-neutral: the structure (-book value) is offset by cash (+book value). Probe (credit-funded apple block, day 10): `remove_perennial_block -> OK`, `salvageValueCents:72,000,000`, `removedStructureId:'PERENNIAL-F-001'`, NAV `26,586,000¢ -> 26,586,000¢`. v2's "removal removes a full-value structure and credits only 25-50% cash" is gone.
- `get_perennial_status` publishes `salvageValueCents` and `costVsRealizableValue` so the agent can see the exit value before deciding (stage 1). `plant_field` on a block points at `remove_perennial_block` as the enabling tool (`src/farmbench/tools/registry/field-work.ts:162`).

## What is broken or missing now

- **Misleading published salvage (V3-01, Medium).** As detailed in stages 1/2, `get_perennial_status` multiplies salvage by `trainingSystemCostFactor` (`:318-325`), while `removeBlock` does not. Probe (vertical_shoot): status `75,600,000¢` vs actual `72,000,000¢`. An agent comparing status to the removal result will see a 5% shortfall; for `pergola` it is 18%. The published factor has no settlement effect.
- Capital recovery does not make the persona profitable. Because establishment is funded by an `equipment_term` loan whose repayments continue, removing the block returns book value as cash but the season still ends in the red (stage 7). Exit is recoverable in NAV terms, not a profit engine.
- There is no partial exit / sale-to-third-party of a standing block; removal at book value is the only exit. This is acceptable for the boundary test and is disclosed via `salvageValueCents`.

## Exact fixes

1. (Medium) Unify salvage calculation: have `get_perennial_status` call the same `perennialBlockValueCents` helper used by `removeBlock`, or make `removeBlock` honour `trainingSystemCostFactor`; add a test asserting status `salvageValueCents === removeBlock data.salvageValueCents` for every training system.
2. (Low, optional) Publish an age-based salvage schedule in `get_perennial_profiles` if future work makes salvage depreciate; today it is flat book value, so a single figure is correct.
3. (Info) No fix needed for removal wiring, structure release, or ledger balance; all are implemented and probe-verified.
