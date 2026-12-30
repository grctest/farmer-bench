# Stone picker (FarmBench individual-entity audit)

Audit for `prompts/plan-prompt/equipment-23-stone-picker.md`. Re-derived from the
current source tree on 2026-12-29. No source, tests, catalogs, config or `lat.md/`
files were modified.

## Overall verdict

**Partially functional** (source-verified; runtime not re-probed).

- Technical support: **supported for most of the loop.** Catalog identity,
  acquisition (cash/lease/used), work-order creation and capability binding,
  wear/breakdown/service, repair, lay-up/cold start, stone removal, and
  resale/auction are all wired from catalog constants through live engine
  callers. Two material gaps were found in the working-rate path and the
  potato forecast/settlement parity, plus lower-severity constant/hint drift.
- Economic result: **not established.** No fixed-seed 365-day dispatcher run was
  performed (no operator authorization), so stone-picker profitability, second
  season persistence, and guard recovery under a real seed are marked
  **not re-probed**.

## Persona and probe parameters (declared, not executed)

- Seed: `farmbench` (default `OPENING_SEED`, `src/farmbench/engine/scenario.ts`)
- Ruleset: `realism_v1` (the only `RulesetId`, `src/farmbench/engine/state/advanced-systems-state.ts`)
- Opening scenario: default `buildStartingState` opening (utility tractor 75 hp and 150 hp row-crop tractor in the starting fleet)
- Horizon: 365 days / four phases per day
- Probe status: **not run**. Every runtime-behaviour claim below is marked
  `source-verified` or `committed-artifact`; none is `runtime-probed`.

## Evidence classes used

- `source-verified` — current `src/` or `lat.md/` read directly in this pass.
- `committed-artifact` — checked-in catalog JSON or documentation.
- `runtime-probed` — **none** in this pass.
- `historical` — prior audit findings referenced only as context.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition-cash-lease-used.md](02-acquisition-cash-lease-used.md)
- [03-work-enabled-compatibility.md](03-work-enabled-compatibility.md)
- [04-field-conditions.md](04-field-conditions.md)
- [05-settings-calibration.md](05-settings-calibration.md)
- [06-operation-capacity-refuel.md](06-operation-capacity-refuel.md)
- [07-wear-service-breakdown.md](07-wear-service-breakdown.md)
- [08-repair-parts.md](08-repair-parts.md)
- [09-winter-layup-cold-start.md](09-winter-layup-cold-start.md)
- [10-enterprise-interaction.md](10-enterprise-interaction.md)
- [11-resale-auction-nav.md](11-resale-auction-nav.md)
- [12-failure-modes-recovery.md](12-failure-modes-recovery.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)

## Closed findings from earlier passes (verified resolved in current source)

- COMMON-06: `buy_machine` closed schema admits `recommendationId` via
  `DEALER_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`.
- COMMON-08: `lay_up_machine` is provider-visible
  (`src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`) and
  returns explicit `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` codes plus
  one 8,500¢ ledger post.
- Post-invoke invariants: `src/farmbench/runner/dispatcher.ts` calls
  `assertStateInvariants` on post-invoke state.
- Odometer: `applyMachineOdometer` runs on every phase (not only Night).
- `BELOW_STONE_CEILING` refusal is present in `createOperationWorkOrder`.

## Summary of open findings

| Id | Severity | Summary |
|---|---|---|
| F-01 | High | Stone-pick `areaRateAcH` frozen from creation-time guess; default create-then-activate path uses ~7.1 ac/h instead of the picker's 3 ac/h |
| F-02 | Medium | Tractor-mounted picker condition does not scale the work rate (only `till`/`weed` do) |
| F-03 | Medium | Stone affects `potatoFieldCureForecast` grade but not the settled potato grade (STONE-01) |
| F-04 | Low | `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`, `AUCTION_HOURS_SCALE` are dead exports; live depreciation differs |
| F-05 | Low | Leased-machine sale/auction refusals point at `terminate_lease`, which only terminates land leases |
| F-06 | Low | `stone_picker.working_speed_kph` is null; 3 ac/h is a hardcoded catalog override, not width×speed derived |
