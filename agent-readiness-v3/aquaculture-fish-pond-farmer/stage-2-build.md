# Stage 2 — Build

## Intended behavior

`lat.md/livestock-systems.md#Routine procedures` presents the pond build as one capital enterprise in the routine animal procedures family. `lat.md/finance.md#Ledger` requires every money movement to be a balanced posting; `lat.md/finance.md#Credit and debt` provides `borrowOperatingLine` as the recovery path for short cash. `lat.md/scoring.md#NAV and outcomes` values structures through `resaleValueCents` on the holding basis and applies a forced-liquidation haircut only under bankruptcy. `lat.md/tool-domains.md#Work-order tools` expects rejections to name an enabling tool. v1/v2 reported that ponds required no land and were booked at 50% of capital.

## What works now

- `buildFishPond` (`src/farmbench/engine/animal-enterprises.ts:361-435`) now takes `fieldId`, validates positive finite `acres` (`:368-370`), checks `MAX_FISH_PONDS = 20` inside the builder (`:371-374`, `MAX_FISH_PONDS` at `:34`), requires an owned field (`:375-376`), refuses `energyUse`/`enterpriseUse` fields (`:377-379`), refuses a duplicate pond on the same field (`:380-382`), and refuses acreage above the field (`:383`).
- Insufficient cash returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` (`src/farmbench/engine/animal-enterprises.ts:384-391`); the tool wrapper forwards it (`src/farmbench/tools/registry/crop-animal-expansion.ts:369-376`).
- Capital is `acres * POND_CAPITAL_CENTS_PER_ACRE` (400,000¢/acre, `src/farmbench/engine/animal-enterprises.ts:26,384`) and posts a balanced `equipment`/`cash` entry (`:402-405`), with `finance.cashCents` re-derived from the ledger (`:414-417`).
- The structure is booked at **full capital** (`resaleValueCents: capitalCents`, `src/farmbench/engine/animal-enterprises.ts:426`) instead of the old 50%. `scoreFarmRun` sums `structure.resaleValueCents` into NAV (`src/farmbench/engine/scoring.ts:173-178`), and `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` still applies only on the forced basis (`src/farmbench/engine/scoring.ts:325`). Probe: opening NAV 26,586,000¢ stayed 26,586,000¢ after a 1-acre build while cash fell 400,000¢ and the pond structure appeared with resale 400,000¢.
- The pond is an additive `extendedSystems.aquaculture.ponds` seam (`src/farmbench/engine/animal-enterprises.ts:429-432`; `FishPondState` at `:96-112`; module augmentation at `:119-124`), so pond-free runs are unchanged.
- The tool wrapper accepts `fieldId`/`field_id` and `acres` via `stringArgAny`/`numberArg` (`src/farmbench/tools/registry/crop-animal-expansion.ts:351-358`), and the provider schema exposes `fieldId`/`field_id` through `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:26-27`).
- `assertExpansionState` still bounds ponds to `MAX_FISH_PONDS` and validates acreage/fingerling integers (`src/farmbench/engine/state/invariants-extra.ts:163-177`), now a backstop rather than the only check.

## What is broken or missing now

- `buildFishPond` never inspects `field.cropStand` (`src/farmbench/engine/animal-enterprises.ts:375-383`). A pond can therefore be placed on a field that already has a standing crop; `agronomy` then skips all development for pond fields via the `pondFieldIds` set (`src/farmbench/engine/agronomy.ts:431-435,439-442`), silently freezing that crop. (F5 residual)
- There is no `aquacultureUse` marker on the field analogous to `energyUse`/`enterpriseUse`; occupancy is inferred by scanning pond records each tick. This works but is weaker than the documented field-seam pattern in `lat.md/state-seams.md#Field and records`. (F5 residual)
- Build has no season check: `POND_SEASON_START_DAY`/`END_DAY` (`src/farmbench/engine/lifecycle-chains.ts:355-357`) are referenced only in `advanceAquacultureNight` notices (`src/farmbench/engine/animal-enterprises.ts:294-302`), not in `buildFishPond`. (F4 residual / N8)
- The build result does not report capital cost; the agent must infer the 400,000¢ spend from `get_fish_pond_status.economics` or its cash balance. This is polish, not a blocker.

## Exact fixes

1. In `buildFishPond` (`src/farmbench/engine/animal-enterprises.ts:375-383`), reject a field with an active `cropStand`: `if (field.cropStand !== undefined) return { ok: false, code: 'FIELD_HAS_CROP', enablingTool: 'harvest_field' };`.
2. Mirror `field.energyUse`/`enterpriseUse` with an `aquacultureUse: { pondId }` seam written at build (`:418-428`) and read by `agronomy.ts:439-442`; validate it in `assertExpansionState` (`src/farmbench/engine/state/invariants-extra.ts:163-177`).
3. If the season window is meant to bind, add `if (clock.day < POND_SEASON_START_DAY || clock.day > POND_SEASON_END_DAY) return { ok: false, code: 'POND_SEASON_CLOSED' };` to `buildFishPond` and `stockFishPond`; otherwise rename the constants to `POND_SEASON_NOTICE_DAYS` and drop the "gate" language.
4. Add `capitalCents` to the `build_fish_pond` result data at `src/farmbench/tools/registry/crop-animal-expansion.ts:363-367`.
