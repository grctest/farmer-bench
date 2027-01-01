# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, using source tracing,
fixed-seed (`"1"`) dispatcher probes, the relevant unit tests, and the committed seed-1 references.
No live model provider was invoked; no state was hand-edited.

## Evidence classes

| Class | What was checked |
|---|---|
| `source-verified` | Prompt anchors, symbol presence/export, live-caller chains, doc references |
| `runtime-probed` | Fixed-seed (`seed: "1"`) dispatcher probes over four simulated days |
| `reference-artifact` | Committed seed-1 scripted year and tick-bench rows (year-scale evidence) |

## Prompt anchor traces

| Anchor | Live caller chain | Verdict |
|---|---|---|
| `engine/active-domains.ts#activeDomains` | `observe.ts:6029` `buildObservation` (`domains`); `dispatcher.ts:1314` prerequisite-rejection payload via `hasDomain` (`:1309`); `_elysia` session observation via `enterpriseCapabilityReport` | resolves; grows on pivot |
| `engine/active-domains.ts#domainCapabilityMap` | `observe.ts:6030` (`capabilities`); `observe-alerts.ts:2142`; `active-domains.ts:128` `enterpriseCapabilityReport`, `:156` `assertDomainCapabilities` | resolves; `enabled` flips for `apiary`; **no `bees` row (F1)** |
| `engine/tick.ts#assertSameSystemSet` | `tick.ts:91` `runTick` when `expected` supplied → `facade.ts:344` `endPhase` passes `resolvedExpected` → `phase-advance.ts:116` `endPhase(run, session.systems, session.expectedSystems)` | resolves; live enforcement, tests pass |
| `engine/farm-plan.ts#recordFarmPlan` | `tools/registry/farm-plan.ts:39` (`record_farm_plan`) ← `tools/registry.ts:185` (`farmPlanToolEntries`) | resolves; first plan and same-year amendment both `OK` |
| `engine/systems.ts#standardSystemNames` | `dispatcher.ts:480` `session.expectedSystems`; `facade.ts:330` `resolvedExpected` | resolves; no state/domain inputs |
| `engine/systems.ts#createStandardSystems` | `dispatcher.ts:479` `session.systems`; `facade.ts` `endPhase` | resolves; fixed 13-name set |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes | yes | yes |
| `src/farmbench/engine/active-domains.ts#domainCapabilityMap` | yes | yes | yes | yes |
| `src/farmbench/engine/tick.ts#assertSameSystemSet` | yes | yes | yes | yes |
| `src/farmbench/engine/farm-plan.ts#recordFarmPlan` | yes | yes | yes | yes |
| `src/farmbench/engine/active-domains.ts#hasDomain` | yes | yes | yes | yes |
| `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` | yes | yes | yes | yes |
| `src/farmbench/engine/active-domains.ts#activeEnterpriseDomains` | yes | yes | yes | **no (F3)** |
| `src/farmbench/engine/farm-plan.ts#latestFarmPlan` | yes | yes | yes | yes |
| `src/farmbench/engine/farm-plan.ts#farmPlanVariance` | yes | yes | yes | yes |
| `src/farmbench/engine/farm-plan.ts#farmPlanAlerts` | yes | yes | yes | yes |

## Source files cited

- `src/farmbench/engine/active-domains.ts`
- `src/farmbench/engine/farm-plan.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/phase-advance.ts`
- `src/farmbench/tools/registry/farm-plan.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/leases.ts`
- `src/farmbench/tools/livestock/apiary.ts`
- `src/farmbench/tools/livestock/livestock.ts`
- `src/farmbench/tools/registry.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/runner-scripts.md#Whole-farm planning and budgeting` | yes |
| `lat.md/state-model.md#Active domains` | yes |
| `lat.md/simulation.md#Tick ordering` | yes |
| `lat.md/design-decisions.md#Comparability contracts` | yes |

## Fixed-seed probes (`seed: "1"`)

Scripts were kept in `/tmp` and are summarised here:

```sh
bun /tmp/probe-pivot-full.seed1.ts
bun /tmp/probe-pivot-availability.seed1.ts
bun /tmp/probe-pivot-rebaseline.seed1.ts
```

Observed (`/tmp/probe-pivot-full.seed1.ts`):

- Pre-pivot domains: `farm, livestock, machinery, storage`;
  capabilities: livestock/machinery/storage enabled, apiary false, manure/aquaculture false;
  `farmPlan` absent; `get_farm_plan_status` = `{plans: [], current: null, alerts: 1}`;
  `get_farm_plan_variance` = `NOT_FOUND`; 13 tick systems
  (`climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor,
  markets, supplyShocks, competitors, finance`).
- `record_farm_plan` #1 → `OK`, `FARMPLAN-0-1`; duplicate without `amend` → `PRECONDITION_FAILED`;
  negative revenue → `VALIDATION_ERROR`.
- Pivot: `manage_bees {action:'establish'}` → `OK` `B-001`; `buy_livestock {species:'beef_cow_calf',
  head:6}` → `OK` `H-002`; `buy_machine {equipmentId:'subsoiler', used:true}` → `OK` `M-1`;
  `buy_land {parcelId:'home_place_40'}` → `OK`, tenure flips `leased → owned` (buyout).
- Post-pivot domains: `farm, livestock, apiary, bees, machinery, storage`;
  capabilities: `apiary` now enabled/present; the same 13 tick systems; herds 2, apiary 1,
  machines 11; `assertDomainCapabilities` PASS; `assertStateInvariants` PASS.
- `record_farm_plan` #2 (`amend:true`) → `OK` `FARMPLAN-0-2`, `revision: 1`,
  `supersedes: FARMPLAN-0-1`; `get_farm_plan_status` current = `FARMPLAN-0-2`;
  `get_farm_plan_variance` returns the old plan by id and the new plan by default.
- 9 `end_phase` calls + 3 reflection `end_day` calls advanced to day 4 afternoon (tick 13);
  state still valid; final hash `d86dd27bb3219023726edc9db674bbadc77005c435cf1fef0bec988a462a4a46`.
- Re-running the identical script produced the same hash (deterministic).
- `/tmp/probe-pivot-availability.seed1.ts`: all pivot + plan tools listed by `availableTools`
  pre-pivot and post-pivot (520 tools total both times); string revenue → `VALIDATION_ERROR`;
  empty args → `OK` with an all-zero plan (F4).
- `/tmp/probe-pivot-rebaseline.seed1.ts`: observation `farmPlan` moves `FARMPLAN-0-1 → FARMPLAN-0-2`
  and `stateHash` changes `cf912c57… → 2e907dab…`; `get_farm_plan_status` shows 2 plans,
  current `FARMPLAN-0-2`, `alerts: 1` (the low `farmplan:amended` note).

## Relevant unit tests

```sh
bun test tests/unit/engine/farm-plan.test.ts tests/unit/engine/tick-completeness.test.ts tests/unit/engine/tick.test.ts
```

18 pass, 0 fail (including `assertSameSystemSet rejects missing and extra systems`,
`facade endPhase asserts the exact default assembly`, and `planning tools are reachable through
the dispatcher`).

## Year-scale reference artifacts

- `docs/reference/scripted-year-baseline.json`, seed `1`: `days: 365`, `outcome: "completed"`,
  `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`,
  `finalHash: "362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b"`.
- `realism/bench/bench.json`, seed `1`: 1,460 ticks in 2,407,857.72 ms (~40 min).

## Limitation: year-scale live run

A full 365-day live dispatcher year was **not** run. The committed seed-1 tick bench shows
1,460 ticks at ~40 minutes for a full year (~10 s+ per simulated day in this environment), so a
365-day live dispatcher run with a mid-season pivot is impractical here. Year-scale evidence is
therefore limited to the committed seed-1 reference artifacts above, which establish determinism
of a fixed-seed year but do **not** exercise mid-season domain activation. The pivot itself was
exercised live over four simulated days.

## Summary

- Anchors checked: 10; missing: 0; zero-live-caller: `activeEnterpriseDomains` (F3).
- lat.md references unresolved: 0.
- Fixed-seed probe scripts: 3, all exited 0.
- Unit tests: 18 pass / 0 fail.


## Implementation verification (2026-12-31)

Re-ran the narrow checks for the files touched by the fixes. The earlier audit evidence above is
kept intact; this section records the post-fix verification.

### Code changes verified

| File | Change |
|---|---|
| `src/farmbench/engine/active-domains.ts` | `activeDomains` adds `land` when a parcel is `owned`; `domainCapabilityMap` has a `land` row (`activationTool: 'buy_land'`, independent `ownedLandPopulated` evidence) |
| `src/farmbench/tools/registry.ts` | `REQUIRED_TOOL_ARGS.record_farm_plan` requires all three money integers |
| `src/farmbench/engine/farm-plan.ts` | `pruneSupersededFarmPlans` at the cap; collision-free per-year plan id suffix |
| `lat.md/state-model.md` | Active domains documents land activation on an owned parcel |
| `src/_elysia/app/tests/domain-coverage.test.ts` | `REAL_DOMAINS` includes `land` |
| `tests/unit/engine/farm-plan.test.ts` | New regression tests for fieldless rejection and cap pruning |
| `tests/unit/engine/activated-domain-coverage.test.ts` | New regression test for `buy_land` → `land` domain/capability |

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/farm-plan.test.ts` | **8 pass / 0 fail** (includes `a fieldless filing is rejected at the dispatcher boundary`, `superseded amendments are pruned at the archive cap so new years can file`) |
| `bun test tests/unit/engine/activated-domain-coverage.test.ts` | **14 pass / 0 fail** (includes `buy_land activates the land domain and its capability row`) |
| `bun test src/_elysia/app/tests/domain-coverage.test.ts` | **1 pass / 0 fail** |
| `bun test tests/unit/tools/schema-rollout.test.ts` | **2 pass / 0 fail** |
| `bunx biome check <touched files>` | exit 0 (2 pre-existing-style warnings) |
| `lat check` | no errors in `lat.md/state-model.md`; 278 pre-existing errors elsewhere in `lat.md`/tests |

### Fixed-seed probes (`seed: "1"`)

- `/tmp/probe-pivot.seed1.ts` — before fix: `record_farm_plan {}` → `OK` all-zero plan;
  `domains` after bee+land pivot did not include `land`. After fix:
  - `record_farm_plan {}` → `VALIDATION_ERROR` (`must have required property 'plannedRevenueCents'`, etc.);
  - `manage_bees {action:'establish'}` → `OK`;
  - `buy_land {parcelId:'home_place_40'}` → `OK`;
  - post-pivot `domains = ["farm","livestock","apiary","bees","machinery","storage","land"]`;
  - post-pivot capability rows include `["land",true,true]` and `["bees",true,true]`.
- `/tmp/probe-f5-invariant.seed1.ts` — 6 years × 2 filings (12 plans) then a new year:
  - before fix: `RECORD_CAP_EXCEEDED`;
  - after fix: `OK` (`FARMPLAN-6-1`), archive pruned to 7 year-root plans,
    `assertStateInvariants` PASS; a follow-up amendment yields revision 1 with supersedes link and
    `assertStateInvariants` PASS.

### Pre-existing unrelated test failure

`bun test tests/unit/tools/reference-drift.test.ts` fails on committed-manifest drift
(`toolCount` 536 vs 531) and a missing `set_automation.ruleType` schema key. These are unrelated to
this report and were not modified.

### Environment note (concurrent workspace edit)

At 10:36 UTC a parallel workspace edit left `src/farmbench/tools/registry/info-economy.ts` with a
duplicated `import {` (syntax error), which temporarily prevented any module that imports the tool
registry from loading (including the full multi-day pivot probe). All test/probe results recorded
above were captured before that concurrent edit landed and after the implementation changes in this
report; the broken file is unrelated to this report's findings and was not modified here.
