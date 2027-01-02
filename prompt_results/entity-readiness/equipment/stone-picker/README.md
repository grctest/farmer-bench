# Stone picker (FarmBench individual-entity audit)

Audit for `prompts/plan-prompt/equipment-23-stone-picker.md`. Re-derived from the
current source tree on 2026-12-29. The audit pass read source only; the
implementation pass then edited `src/` and added
`tests/unit/entity-readiness/equipment-stone-picker-impl.test.ts`.

## Overall verdict

**Functional** (all six findings implemented and runtime-verified on
2026-12-29; see [findings-and-fixes.md](findings-and-fixes.md)).

- Technical support: **supported end to end.** Catalog identity, acquisition
  (cash/lease/used), work-order creation and capability binding, wear/breakdown/
  service, repair, lay-up/cold start, stone removal, and resale/auction are all
  wired from catalog constants through live engine callers. The working-rate
  path (`areaRateAcH` recomputed from the resolved catalog row and scaled by the
  mounted implement's condition) and the potato forecast/settlement stone parity
  are now fixed and covered by targeted regressions.
- Economic result: **not established.** No fixed-seed 365-day dispatcher run was
  performed, so stone-picker profitability, second season persistence, and guard
  recovery under a real seed remain **not re-probed**.

### Implementation status (2026-12-29)

- F-01 … F-06: **IMPLEMENTED / verified** by
  `tests/unit/entity-readiness/equipment-stone-picker-impl.test.ts` (13 pass)
  plus the potato regressions (38 pass).
- F-04 was already fixed in the shared tree (dead auction constants removed);
  verified by test.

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

No open findings remain. All six are implemented and test-verified (see the
Implementation status section of [findings-and-fixes.md](findings-and-fixes.md)).

| Id | Severity | Summary | Status |
|---|---|---|---|
| F-01 | High | Stone-pick `areaRateAcH` frozen from creation-time guess; default create-then-activate path uses ~7.1 ac/h instead of the picker's 3 ac/h | IMPLEMENTED |
| F-02 | Medium | Tractor-mounted picker condition does not scale the work rate (only `till`/`weed` do) | IMPLEMENTED |
| F-03 | Medium | Stone affects `potatoFieldCureForecast` grade but not the settled potato grade (STONE-01) | IMPLEMENTED |
| F-04 | Low | `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`, `AUCTION_HOURS_SCALE` are dead exports; live depreciation differs | ALREADY FIXED / VERIFIED |
| F-05 | Low | Leased-machine sale/auction refusals point at `terminate_lease`, which only terminates land leases | IMPLEMENTED |
| F-06 | Low | `stone_picker.working_speed_kph` is null; 3 ac/h is a hardcoded catalog override, not width×speed derived | IMPLEMENTED |
