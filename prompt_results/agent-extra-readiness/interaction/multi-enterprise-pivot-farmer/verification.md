# Verification - multi-enterprise pivot

## What was verified (source-verified)

- Domain projection and validation: `src/farmbench/engine/active-domains.ts:6-118`;
  consumers `tools/registry.ts:955-982`, `runner/dispatcher.ts:1170-1206`,
  `engine/observe.ts:3668-3669`, `engine/facade.ts:220`, `280`, `333-339`,
  `engine/observe-alerts.ts:1723`.
- Opening state: `src/farmbench/engine/scenario.ts:119-242`, `590`, `701-740`,
  `779-785`.
- Pivot tools and handlers: `tools/livestock/livestock.ts:105-149`,
  `tools/livestock/registry-livestock.ts:3437-3470`;
  `tools/livestock/apiary.ts:46-57`,
  `tools/livestock/registry-livestock-bees.ts:250-345`;
  `tools/registry/machinery.ts:848-1290`,
  `engine/equipment-acquisition.ts:53-80`;
  `tools/registry/leases.ts:788-1030`.
- Registry inclusion: `tools/registry.ts:19-21`, `42`, `67`, `69`, `177-203`.
- Tick-set invariance: `engine/tick.ts:87-163`, `engine/systems.ts:142-231`,
  `runner/dispatcher.ts:414-447`, `runner/phase-advance.ts:116`,
  `engine/facade.ts:301-351`.
- Observation system list: `engine/observe.ts:2901`, `724-726`, `3120-3132`,
  `3670`; callers `tools/registry/observe.ts:315-350`, `runner/play.ts:175`,
  `runner/delegation.ts:126`.
- Plan baseline and re-baseline: `engine/farm-plan.ts:19-253`;
  `tools/registry/farm-plan.ts:18-121`; observation/alerts
  `engine/observe.ts:3344`, `3674`, `engine/observe-alerts.ts:2795`;
  credit use `tools/registry/finance-credit.ts:240-313`,
  `tools/registry/finance.ts:1172-1190`.
- Post-tool validity: `runner/dispatcher.ts:1530-1549`; apiary invariants
  `engine/state/invariants-livestock.ts:377-430`; realism contracts
  `engine/state/invariants-advanced-systems.ts:231-330`.
- Calendar authority: `core/calendar.ts:94-102`.
- Tests consulted (not run): `tests/unit/engine/tick.test.ts`,
  `tests/unit/engine/farm-plan.test.ts`, `tests/unit/agent-readiness-wave-h.test.ts`.

## What was not verified

- No dispatcher probe and no fixed-seed run: the batch is source-only, so runtime
  behaviour is **not re-probed**.
- No full test suite and no `lat check`.
- Post-pivot invariant pass for the exact pivot sequence was not executed; it is
  inferred from the invariant source plus the dispatcher gate.
- Profitability of the pivot over a season was not assessed.

## Queries and reads used

- `read` of `active-domains.ts`, `farm-plan.ts`, `tools/registry/farm-plan.ts`,
  `scenario.ts:700-830`, `systems.ts`, `tick.ts`, `facade.ts:280-400`,
  `dispatcher.ts:400-470`, `1500-1560`, `observe.ts:3095-3145`, `3655-3680`,
  `tools/livestock/livestock.ts:40-200`, `registry-livestock-bees.ts:250-345`,
  `registry/machinery.ts:840-1290`, `registry/leases.ts:780-1040`,
  `registry/observe.ts:300-360`, `state/invariants-advanced-systems.ts:225-330`,
  `state/invariants-livestock.ts:377-430`, `equipment-acquisition.ts:40-110`,
  `calendar.ts:90-105`.
- `grep` for `activeDomains|hasDomain|domainCapabilityMap|assertDomainCapabilities`,
  `prerequisite`, `recordFarmPlan|latestFarmPlan|farmPlanAlerts|farmPlanVariance`,
  `trafficOverride`, `buildObservation`, `systemNames`, `postLedgerEntry`,
  `buyMachine(` over `src/` and `tests/`.
- `lat.md` reads: `state-model.md` (active domains), `runner-scripts.md`
  (whole-farm planning), `simulation.md` (tick ordering), `state-seams.md`,
  `scheduler.md` (capacity), `architecture.md` (rulesets).

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Land has no domain | `active-domains.ts:11-37` | source-verified |
| Pivot tools mutate state + ledger | stage-3 table | source-verified |
| Tick set is catalog-derived and asserted exact | `systems.ts:142-231`, `dispatcher.ts:445-446`, `tick.ts:94-96` | source-verified |
| Observation `systems` is state-derived | `observe.ts:3120-3132`, `3670` | source-verified |
| `bees` lacks capability row | `active-domains.ts:17` vs `49-108` | source-verified |
| Bought field is unzoned | `leases.ts:986-1012` vs `scenario.ts:725-740` | source-verified |
| Plan amendment supersedes correctly | `farm-plan.ts:109-157`, `204-224` | source-verified |
| Only `livestock` gates tools | `registry.ts:967`, `974`; prerequisite grep | source-verified |
| Pivot probe and season NAV | not run | runtime not re-probed |
