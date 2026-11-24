# Stage 5 — Sale gates

Withdrawal and quarantine gates on animal sales, inspection defects on grain, and failed-test consequences must hold.

## Intended behavior

`lat.md/livestock-systems#Disease and health`, `lat.md/marketing-channels` describe hard withdrawal/quarantine gates and inspection reveal at sale.

## What works now (source-verified)

- Withdrawal and quarantine hard-block processing and milk; elevator inspection defect reveal settles dockage; grade discounts pay settled lot value (v3 verified; current symbols present).
- `FinishedGoodSaleBlock` (`src/farmbench/engine/food-safety.ts:206-222`) gives a typed withdrawal/traceability block contract.

## What is broken or missing now

- **FS-4:** `RESIDUE_REJECTED` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:424` precedes `QUARANTINE_BLOCK` at `:456`.
- **FS-6:** no proactive `quarantine` action in `registry-livestock-followups.ts` (only data at `:225`).
- **FS-8:** egg/meat withdrawal blocks remain probabilistic, requiring self-enforcement.

## Exact fixes

1. Reorder quarantine before residue; add `quarantine`/`release_quarantine` actions; hard-block withdrawal-active species before the draw (or document sampling).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
