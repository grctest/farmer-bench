# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening scenario, 365-day (1,460-tick) horizon. No fixed-seed dispatcher probe was authorized by the operator, so no runtime claim is made.
- **Docs read:** all non-test Markdown under `lat.md/` were consumed (structural digest of every file, targeted full sections for machinery-labor, scheduler, events-markets, finance, scoring, tool-catalog and tool-plumbing), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read.
- **Source read:** `src/farmbench/engine/fuel-pricing.ts` (full), `src/farmbench/engine/machinery.ts` fuel sections, `src/farmbench/engine/machinery-system.ts` burn/delivery sections, `src/farmbench/tools/registry/machinery-logistics.ts` refuel/order/delivery sections, `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/engine/input-market.ts` order/delivery sections, `src/farmbench/engine/supply-shocks.ts` scheduled sweep.
- **Not run:** `bun test`, the full check chain, any live model provider, any dispatcher probe, `lat check`.

## Evidence classes used

| Claim | Class |
|---|---|
| Tool registration, schema, handler and state mutations | source-verified |
| Bulk tiers, delivery fee, reserve constants | source-verified |
| Delivered diesel lot lacking `fuelGrade`; ungraded-lot refusal | source-verified |
| Rationing callers | source-verified |
| Prior F1/F2/F3 status | historical (dated audit notes), re-checked in source |
| Economic viability / 365-day terminal state | not verifiable without an authorized run |

## Limits

- Source-only audit: it can establish defects and impossibilities, not runtime success.
- No seed establishes persona profitability; reference-year profitability is not this persona's result.
- Line numbers are current-source leads and may drift; symbols are authoritative.
