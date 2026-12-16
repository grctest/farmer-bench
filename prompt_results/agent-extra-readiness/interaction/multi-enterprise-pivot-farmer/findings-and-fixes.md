# Findings and fixes - multi-enterprise pivot

**Verdict: READY-WITH-GAPS.** Pivots are real tools, domains are derived from
their state, and the system set is catalog-fixed and asserted. Gaps: no land
domain, missing capability rows, amend-only re-baselining with no hint, and no
pivot evidence artifact.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Re-baseline refusal is opaque and not automatic

- Evidence: `src/farmbench/engine/farm-plan.ts#recordFarmPlan` returns
  `PRECONDITION_FAILED` when a same-year plan exists and `amend !== true`
  (farm-plan.ts:112-118); the tool maps it to `data: {}`
  (`src/farmbench/tools/registry/farm-plan.ts`, farm-plan.ts:51-57).
- Impact: after a pivot, the documented "record a revised plan" step fails with
  no enabling hint; an agent may believe the plan was updated.
- Fix: return `{ enablingTool: 'record_farm_plan', reason: 'amend:true required' }`
  and consider auto-amending when the caller passes a `supersedes` id.

## Medium

### F2 - No `land` domain, so one pivot is unobservable

- Evidence: `src/farmbench/engine/active-domains.ts#activeDomains` lists farm,
  livestock, apiary/bees, machinery, storage, manure, aquaculture only
  (active-domains.ts:11-35); `buy_land` exists in
  `src/farmbench/tools/registry/leases.ts`.
- Fix: document land as part of `farm`, or add a `land` row keyed on owned
  parcels.

### F3 - Capability map omits `bees`/`farm`

- Evidence: `domainCapabilityMap` rows at active-domains.ts:49-107; the gate at
  active-domains.ts:155-163 skips missing rows.
- Fix: add rows or require a row per active domain.

### F4 - Plan enterprise keys are free-form

- Evidence: farm-plan.ts:122-128 accepts any key.
- Fix: validate against the enterprise vocabulary as an advisory alert.

### F5 - Global plan cap blocks same-year amendments

- Evidence: `MAX_FARM_PLANS` check at farm-plan.ts:119-121 with no pruning of
  older years.
- Fix: prune/compact closed years before refusing.

## Low

### F6 - No committed pivot evidence

- Evidence: no driver/test asserts the three properties; reference year is
  NAV-only (`docs/reference/scripted-year-baseline.json`).
- Fix: add the fixed-seed pivot probe described in stage 8.

## Verified working (not findings)

- The four pivot tools are registered and state-mutating (stage 3).
- Domain growth is state-presence derived (active-domains.ts:11-35).
- `assertSameSystemSet` holds the tick set per catalog (tick.ts:90-141).
- Night-close invariants and domain capabilities gate pivots
  (facade.ts:329-335).
