# Verification

## What was verified (source-verified)

- `activeDomains` derives livestock/apiary/bees/machinery/storage/manure/aquaculture from state and never reads `state.land` (`active-domains.ts:11-35`).
- `domainCapabilityMap` rows and the `assertDomainCapabilities` gate (`active-domains.ts:49-118`).
- Observation publishes `domains` and `capabilities` (`observe.ts:3240-3241`).
- `recordFarmPlan` files/amends and `latestFarmPlan` resolves supersession (`farm-plan.ts:94-224`).
- `assertSameSystemSet` is called only from `runTick` (`tick.ts:94-96`) and systems are assembled from immutable options (`systems.ts:163`, `dispatcher.ts:410`, `434-435`).
- The four concrete tools exist: `buy_livestock` (`livestock.ts:100`), `manage_bees` (`apiary.ts:46`), `buy_machine` (`machinery.ts:820`), `buy_land` (`leases.ts:738`).

## What was not verified

- No seeded 365-day pivot run was executed; domain growth, system-set invariance and re-baselining at settlement are not measured end-to-end. Runtime **not re-probed**; no dispatcher probe or model provider was used.

## rg/grep queries used (scoped to src/farmbench and lat.md)

- `activeDomains|domainCapabilityMap|activeEnterpriseDomains` in `src/farmbench/**/*.ts`
- `assertSameSystemSet` in `src/farmbench/**/*.ts`
- `prerequisite:` in `src/farmbench/**/*.ts`
- `name: 'buy_land'|name: 'buy_livestock'|name: 'buy_machine'|name: 'manage_bees'|name: 'record_farm_plan'` in `src/farmbench/tools/**/*.ts`
- `animals:|createStandardSystems\(|standardSystemNames\(` in `src/farmbench/**/*.ts`

## Evidence summary

| ID | Severity | Class | Symbol |
|---|---|---|---|
| MEP-M1 | Medium | source-verified | `active-domains.ts:11-35` |
| MEP-M2 | Medium | source-verified | `active-domains.ts:16-18` vs `54-106` |
| MEP-L1 | Low | source-verified | `tick.ts:94-96` |

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime not re-probed.

## Enhancement pass

Re-verified against the current tree:

- `activeDomains` still ignores `state.land` (`active-domains.ts:11-35`) while
  `buy_land` mutates parcels/tenure (`leases.ts:738`, `:893-914+`).
- `domainCapabilityMap` still has no `bees` (or `land`) row
  (`active-domains.ts:54-106`).
- `assertSameSystemSet` is still called only from `runTick`
  (`tick.ts:94-96`), whose only caller is `facade.ts:344`; systems are still
  assembled from immutable options (`systems.ts:163-231`).
- `recordFarmPlan`/`latestFarmPlan` still amend and supersede
  (`farm-plan.ts:94-224`).

Queries/reads used: grep `activeEnterpriseDomains`, `assertSameSystemSet`,
`runTick\(`, `capacityResourcesForState`; reads of `engine/active-domains.ts`,
`engine/tick.ts`, `engine/systems.ts`, `engine/farm-plan.ts`,
`tools/registry/leases.ts`.

Could not re-verify: a seeded 365-day pivot run (no dispatcher probe
authorized; runtime not re-probed).

Evidence-class summary: all enhancement claims **source-verified**; none
runtime-probed. Counts: confirmed 3, corrected 0, invalidated 0, new 0.
