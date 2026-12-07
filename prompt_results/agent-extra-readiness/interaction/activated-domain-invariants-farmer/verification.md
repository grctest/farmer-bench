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
