# 01 — Orientation

**Question:** do observation tools surface the active domains, capabilities and current farm plan
before the pivot, and are the concrete pivot tools exposed?

## Contract (lat.md)

- `lat.md/state-model.md#Active domains`: `farm` is always active; livestock activates on a herd,
  apiary/bees on colonies, machinery on the machine list, storage on structures, manure on a filed
  MMP, aquaculture on pond count. `domainCapabilityMap` reports `enabled` and `present`.
- `lat.md/tool-catalog.md`: the registry is filtered by `availableToolsForState` (phase, domain
  prerequisites, state) so the advertised list is the real callable surface.

## What works (runtime-probed, seed `"1"`)

`get_observation` returns `domains`, `capabilities`, `systems` and (when filed) `farmPlan`:

- Pre-pivot observation: `domains = ["farm","livestock","machinery","storage"]`,
  `capabilities = [livestock✓, apiary✗, machinery✓, storage✓, manure✗, aquaculture✗,
  extendedSystems✓]`, 13 `systems`, `farmPlan` absent (nothing filed yet).
- `availableTools(session)` pre-pivot lists all four pivot tools plus the plan tools:
  `get_observation`, `record_farm_plan`, `get_farm_plan_status`, `get_farm_plan_variance`,
  `buy_livestock`, `manage_bees`, `buy_machine`, `buy_land` (520 tools total).
- `get_farm_plan_status` pre-plan reports `{plans: [], current: null, alerts: 1}` — the unfiled
  alert is visible, and `get_farm_plan_variance` returns `NOT_FOUND` rather than a crash.

## What is broken or missing for an AI agent

- **F1 (medium): the capability view lags the domain view for bees.** After the bee pivot,
  `domains` contains `bees` but `capabilities` (from `domainCapabilityMap`,
  `src/farmbench/engine/active-domains.ts:49`) has no `bees` row at all — it only emits
  livestock/apiary/machinery/storage/manure/aquaculture/extendedSystems. The richer
  `enterpriseCapabilityReport` (`active-domains.ts:123`) does include a `bees` row, but its only
  caller is the HTTP session view (`src/_elysia/app/src/sessions/observation.ts:5195`), not
  `buildObservation` (`src/farmbench/engine/observe.ts:6029-6030`). An agent reasoning over the
  capability list alone cannot see the bee enterprise after establishing it.
- **F2 (low): no `land` domain or capability exists at all.** `buy_land` succeeds and mutates
  tenure, but `activeDomains` never reports a land enterprise (it is core state, not an optional
  seam). An agent looking for the land domain the lens describes will never see it.
- **F3 (low): `activeEnterpriseDomains` is a published alias with zero live callers**
  (`src/farmbench/engine/active-domains.ts:38`).

## How to fix

- Add a `bees` row to `domainCapabilityMap` (`enabled: has('bees')`,
  `present: Array.isArray(state.apiary)`) or have `buildObservation` expose
  `enterpriseCapabilityReport(state)` so `domains` and `capabilities` stay in step.
- Either add an `owned-land`/`land` activation row (e.g. any parcel with
  `tenure === 'owned'`) or document explicitly in `lat.md/state-model.md#Active domains` that land
  is core state and intentionally has no activation domain.
- Remove `activeEnterpriseDomains` or route older callers through it.

## Evidence

- `source-verified`: `active-domains.ts:11` (`activeDomains`), `:49` (`domainCapabilityMap`),
  `observe.ts:6029-6030`; `registry.ts:1092` (`availableToolsForState`).
- `runtime-probed`: `/tmp/probe-pivot-full.seed1.ts`, `/tmp/probe-pivot-availability.seed1.ts`
  (seed `"1"`); outputs recorded in [verification.md](verification.md).

