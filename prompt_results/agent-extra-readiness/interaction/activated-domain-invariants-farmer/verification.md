# Verification

## What was verified

- Domain activation is derived from state, not stored: `activeDomains`
  (engine/active-domains.ts:11-34) covers farm, livestock, apiary, bees,
  machinery, storage, manure and aquaculture.
- Domains and capabilities are in observations (engine/observe.ts:3240-3241;
  runner/dispatcher.ts:1185).
- Invariant hub validates each real domain: livestock, apiary, storage, manure,
  aquaculture, machinery seams (engine/state/invariants.ts:117-203;
  invariants-extra.ts:205-229).
- Opportunities are recomputed per call and tool-validated
  (engine/profit-opportunities.ts:924-948).
- Night automation is only called at Night (engine/scheduler/index.ts:2100-2107)
  and is rule/asset driven (engine/automation.ts:492-812).

## What was not verified

- No dispatcher probe, `bun test`, model provider or lat CLI. A fixed-seed run
  was not executed.
- Whether domain-specific night work happens in other Night passes outside
  `runNightAutomations` was not exhaustively traced; 10-F1 is scoped to that
  seam.

## Queries run

- grep `activeDomains|assertStateInvariants|visibleProfitOpportunities|runNightAutomations`
  over `src/farmbench`.
- grep `aquaculture` over `src/farmbench/engine/state`.
- File reads of active-domains.ts, invariants.ts, automation.ts,
  profit-opportunities.ts, scheduler/index.ts, observe.ts,
  invariants-extra.ts.

## Evidence summary

- `activeDomains` -> engine/active-domains.ts:11
- `assertStateInvariants` -> engine/state/invariants.ts:117
- `visibleProfitOpportunities` -> engine/profit-opportunities.ts:924
- `runNightAutomations` -> engine/automation.ts:492
- Night caller -> engine/scheduler/index.ts:2102
- Observation domains -> engine/observe.ts:3240

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.

## Enhancement pass

Re-verified on the current tree, with no bash, no test run and no dispatcher probe.

- Re-verified `activeDomains` and `domainCapabilityMap` (`engine/active-domains.ts:11-35,49-107`): the capability map still omits `farm` and `bees`, and `assertDomainCapabilities` is live from `engine/facade.ts:220,280,338` and the observation (`engine/observe.ts:3241`).
- Re-verified the opportunity catalog (`engine/profit-opportunities.ts:22-413,415-479,481-500`): no manure entry, and the module-load coverage assertion ties entries to availability cases.
- Re-traced night ownership: `advanceManureStorageNight` is called from `engine/finance-system.ts:197-198`, `advanceAquacultureNight` from `engine/systems.ts:124`, forage/predation/species chores from `engine/labor-system.ts:502,505,514`, and the apiary system is registered at `engine/systems.ts:16`. `runNightAutomations` (`engine/automation.ts:492-812`) is therefore the automation-rule/asset seam, not the owner of domain Night effects; 10-F1 was corrected from Medium to Low and its fix marked Wrong target.
- Found one new gap: `activeDomains` reports `manure` only on a filed MMP, ignoring `extendedSystems.manureStorage` (NEW-01).
- Could not verify: a fixed-seed probe, actual domain activation at runtime, or settlement. All claims remain `source-verified`.

Queries used in this pass:

- `read src/farmbench/engine/active-domains.ts`
- `read src/farmbench/engine/automation.ts` (480-609)
- `read src/farmbench/engine/profit-opportunities.ts` (1-80, 290-519)
- `grep domainCapabilityMap|assertDomainCapabilities|activeDomains src/farmbench/**/*.ts`
- `grep advanceManureStorageNight|advancePredationNight|advanceForageNight|advanceStoragePestsNight|advanceAdviceNight|advanceLandEnterpriseNight|advanceDelegationNight src/farmbench/**/*.ts`
- `grep advanceAquacultureNight|advanceSpeciesChoresNight|advanceHerdWorkNight|advanceSprayStandingDuties src/farmbench/**/*.ts`
- `grep Night|night src/farmbench/engine/**/*.ts`
- `grep prerequisite: 'manure'|... src/farmbench/tools/**/*.ts`
- `read lat.md/enterprise-economics.md`

Evidence classes: all re-verified claims are `source-verified`; none is `runtime-probed` or `committed-artifact`.
