# Findings and fixes

Re-derived on 2026-12-29 for
`prompts/extra-prompts/interaction/10-activated-domain-invariants-farmer.md`.
Evidence: source-verified live-caller chains plus fixed-seed `--seed 1` dispatcher probes
(`probes/probe-01..03`). Each finding cites either a file/symbol + live caller or a probe result.

## Severity-ranked findings

### F1 — HIGH — `manure` domain has no profit-opportunity lever (stored but invisible)

- **What**: `activeDomains` returns `manure` once an MMP is filed
  (`src/farmbench/engine/active-domains.ts:11`, trigger at `:27-31`), and the domain is
  validated (`compliance`, `manure storage`, `manure storage mass conservation` in
  `src/farmbench/engine/state/invariants.ts` hub) and Night-active
  (`advanceManureStorageNight`, `src/farmbench/engine/finance-system.ts:184`). But
  `PROFIT_OPPORTUNITIES` has **no** manure entry, and neither `opportunityAvailable` nor
  `opportunityRelevance` has a manure case
  (`src/farmbench/engine/profit-opportunities.ts`).
- **Live caller chain**: `get_observation` → `buildObservation` (`observe.ts`) →
  `visibleProfitOpportunities` (`profit-opportunities.ts:1045`) → filtered list has no manure
  row. Probe 01: after `manage_manure register` + `file_report mmp`, the domain list gains
  `manure` while the opportunity list is byte-identical, and `get_profit_levers` has no
  manure lever either.
- **Impact**: contradicts `lat.md/tools.md#Observations` ("newly active domains rotate into
  view"); the agent gets no discovery hint to use the manure domain it just activated.
- **Fix** (exact):
  1. In `src/farmbench/engine/profit-opportunities.ts`, add to `PROFIT_OPPORTUNITIES`:
     `{ id: 'manure', label: 'Manage manure storage, compost and applications', tool: 'manage_manure', requires: 'a filed MMP or manure storage facility' }`.
  2. Add `case 'manure':` to `opportunityAvailable` returning
     `state.extendedSystems?.compliance?.manureManagementPlan?.initialFiledAt !== undefined || (state.extendedSystems?.manureStorage?.facilities?.length ?? 0) > 0`.
  3. Add `case 'manure':` to `opportunityRelevance` returning e.g. `manureActive ? 27 : 0`.
  4. Add `'manure'` to both `AVAILABILITY_CASE_IDS` and `RELEVANCE_CASE_IDS` (the module-load
     coverage asserts would otherwise throw).

### F2 — MEDIUM — aquaculture's only lever is crowded out of the observation slice

- **What**: after a pond exists, `visibleProfitOpportunities` contains `pond` (relevance 25)
  but the 8-slot observation slice does not (`selectObservedOpportunities`,
  `src/farmbench/engine/observe.ts:970`; `MAX_OBSERVED_OPPORTUNITIES = 8`, `observe.ts:197`).
  `pond` ties at 25 with `herd`/`health`/`bootstrap_herd`, which have earlier catalog indices.
- **Live caller chain**: `get_observation` → `buildObservation` → `selectObservedOpportunities`
  → slice of 8. Probe 01 final observation: `['sell_structure','bees','poultry','crop',
  'livestock_processing','herd','health','bootstrap_herd']` — no `pond`, while
  `get_profit_levers` does return `pond`.
- **Impact**: the doc's "newly active domains rotate into view" does not hold for aquaculture;
  an agent relying on the observation never learns the pond lever exists.
- **Fix**: in `opportunityRelevance`, raise the pond relevance while the domain is live
  (e.g. `case 'pond': return pondCount > 0 ? 30 : 0;`), and/or in
  `selectObservedOpportunities` reserve at least one slot per active optional domain
  (`activeDomains(state)` → pick its highest-relevance lever).

### F3 — MEDIUM — no per-domain coverage / last-Night status in the agent's status view

- **What**: `get_observation` exposes `domains` (`observe.ts:6029`) and a bounded
  `opportunities` slice, plus domain detail views (`apiary`, `ponds`, `manureReadiness`), but
  never which validators ran, which domain levers exist, or the last Night's automation
  execution (`extendedSystems.lastAutomationNight`). `get_automation_status`
  (`src/farmbench/tools/registry/operations.ts:940`) reports rules/assets/profiles/load but not
  the last execution log. The richer `domainCoverageView`
  (`src/_elysia/app/src/sessions/observation.ts:5152`) is dashboard-only.
- **Impact**: an agent cannot detect an invisible domain or confirm a Night rule fired from
  the status surface; it learns only from a rejected call or a bounded notice.
- **Fix**: project a compact `domainCoverage` block on the observation (active, hasValidator
  from `stateInvariantVerdicts`, opportunityCount, nightCapable) and add
  `lastAutomationNight` to `get_automation_status` data.

### F4 — LOW — `machinery` domain has no surfaced opportunity lever

- **What**: the only machinery lever is `bootstrap_machine` at relevance 8
  (`profit-opportunities.ts`, relevance case `bootstrap_crew|bootstrap_land|bootstrap_machine`
  → 8). It never enters the top-8 observation slice (probe 01).
- **Fix**: add a fleet-maintenance lever (e.g. `repair_machine` / `schedule_maintenance` with
  relevance ~24 when serviceable machines are below capacity) or raise `bootstrap_machine`
  relevance when `state.machinery.machines.length` is low.

### F5 — LOW — `activeEnterpriseDomains` is an unused exported alias

- **What**: `src/farmbench/engine/active-domains.ts:38` (`export const activeEnterpriseDomains
  = activeDomains;`) has zero callers in `src/`, `tests/` or `scripts/`; the doc claims it
  "exists for older callers". It is not re-exported from any public barrel.
- **Fix**: remove the alias, or route a compatibility caller through it; either way the doc
  statement should match the tree.

### F6 — LOW — `observation.capabilities` omits `farm` and `bees`

- **What**: `get_observation.capabilities` is `domainCapabilityMap(state)`
  (`observe.ts:6030`, rows in `active-domains.ts:49`), which enumerates
  livestock/apiary/machinery/storage/manure/aquaculture/extendedSystems but not `farm` or
  `bees`, while `get_observation.domains` includes them.
- **Fix**: add `farm` ("base enterprise, always active") and `bees` ("served by apiary")
  rows, or rename the field to `optionalSeamCapabilities` and document the omission.

### F7 — LOW — `assertDomainCapabilities` cannot fail on derived state

- **What**: `domainCapabilityMap` derives `enabled` from `activeDomains(state)` and `present`
  from the same state field (`active-domains.ts:49-153`), so `enabled && !present` is
  unreachable for derived state. Its live callers are `facade.ts:223,283,338,388`.
- **Fix**: compare a persisted capability/feature flag against state, or delete the guard and
  rely on `hasDomain` + handler prerequisites.

### F8 — INFO — aquaculture activation is capital-infeasible at day 1 on seed 1

- **What**: pond capital is 400,000 c/acre and a pond reserves the entire owned field
  (`src/farmbench/engine/animal-enterprises.ts:1196-1224`). Cheapest parcel + 35-acre pond is
  ~20.4M c against 10.0M opening cash + 5.0M operating line. Probe 01 had to sell five core
  machines (combine, two headers, planter, sprayer) to fund it; selling all machines would
  drop the `machinery` domain.
- **Impact**: not a wiring defect, but the "activate every real domain early" loop is not
  feasible at day 1 without liquidating the fleet; the domain ends up ignored early.
- **Fix (optional, product-level)**: document the capital ramp, or add a cheaper small-pond
  path / lease-to-own; at minimum surface an explicit "aquaculture requires owned land"
  activation hint in `domainCapabilityMap.note`.

## What is confirmed working (no finding)

- `activeDomains` is pure and live (`dispatcher.ts:1306,1314`; `observe.ts:6029`).
- The invariant hub runs all 85 checks unconditionally; every new domain is validated
  (probe 02: 7/7 corruptions fail fast in the owning verdict).
- `visibleProfitOpportunities` recomputes per call (no freeze); apiary's `bees` lever jumps to
  the top of the slice immediately (probe 01).
- `runNightAutomations` is reached on the live Night tick (`scheduler/index.ts:2326`) and logs
  executions (probe 03), and all eight domains have a Night pass.

## Probe index

- `probes/probe-01-domain-activation-orientation.seed1.ts` / `.out`
- `probes/probe-02-invariant-coverage.seed1.ts` / `.out`
- `probes/probe-03-night-automation-coverage.seed1.ts` / `.out`

## Implementation status (2026-12-31)

All findings below were implemented and verified against the current tree. Fresh
fixed-seed probe output is stored beside the original evidence as
`probes/*.seed1.after.out`; the original `.seed1.out` files are untouched.

### F1 — HIGH — `manure` domain has no profit-opportunity lever

- **Status**: Implemented and verified.
- **Files/symbols changed**:
  `src/farmbench/engine/profit-opportunities.ts` — added the `manure` row to
  `PROFIT_OPPORTUNITIES`, a `case 'manure'` in `opportunityAvailable`
  (filed MMP `initialFiledAt` or a registered manure facility) and in
  `opportunityRelevance` (30 when active, 0 otherwise), and added `manure` to
  `AVAILABILITY_CASE_IDS` / `RELEVANCE_CASE_IDS`.
- **Evidence**: `probes/probe-01-domain-activation-orientation.seed1.after.out`
  now shows `manure` in `final.opportunities` and in the bounded observation
  slice after `manage_manure register` + `file_report mmp`;
  `tests/unit/engine/activated-domain-coverage.test.ts` (`manure has a profit
  lever once the domain activates`) passes.
- **Behavior change**: the manure domain now advertises a lever once active.

### F2 — MEDIUM — aquaculture lever crowded out of the observation slice

- **Status**: Implemented and verified.
- **Files/symbols changed**: `src/farmbench/engine/profit-opportunities.ts` —
  `pond` relevance raised from 25 to 30 when `pondCount > 0`; added a
  `pond_care` lever (`manage_fish_pond`, available whenever ponds exist,
  relevance 30) so an active aquaculture domain always has a management lever
  even when no free owned field remains; `AVAILABILITY_CASE_IDS` /
  `RELEVANCE_CASE_IDS` updated. `src/farmbench/engine/domain-coverage.ts` maps
  `aquaculture` to `pond` + `pond_care`.
- **Evidence**: `probe-01...seed1.after.out` observation slice is
  `[sell_structure, bees, machinery_service, poultry, crop, pond_care, manure,
  apply_eqip_preapproval]`; `tests/unit/engine/activated-domain-coverage.test.ts`
  (`aquaculture has a surfaced lever once a pond exists`) passes.

### F3 — MEDIUM — no per-domain coverage / last-Night status in status view

- **Status**: Implemented and verified.
- **Files/symbols changed**: new
  `src/farmbench/engine/domain-coverage.ts#domainCoverageReport` (joins
  `activeDomains`, per-domain hub verdict labels from `stateInvariantVerdicts`,
  available levers from `visibleProfitOpportunities`, Night capability and the
  last Night stamp); `src/farmbench/engine/observe.ts` publishes
  `Observation.domainCoverage`. `get_automation_status`
  (`src/farmbench/tools/registry/operations.ts`) already returned `lastNight`
  in the current tree (verified present at `lastNight:` in the tool data), so
  no further change was needed there.
- **Evidence**: `tests/unit/engine/activated-domain-coverage.test.ts`
  (`observation publishes per-domain coverage and the last Night stamp`,
  `domain coverage report includes the stamped night count`) passes.
- **Behavior change**: every observation now carries a compact per-domain
  coverage block and the latest Night automation summary; the read-only
  validator digest is recomputed from state (it never repairs state).

### F4 — LOW — `machinery` domain has no surfaced opportunity lever

- **Status**: Implemented and verified.
- **Files/symbols changed**: `src/farmbench/engine/profit-opportunities.ts` —
  added `machinery_service` (`repair_machine`, available when the fleet has a
  machine below 80% condition and cash > 0, relevance 32 when service is due);
  case-id sets updated.
- **Evidence**: `probe-01...seed1.after.out` observation slice contains
  `machinery_service`; `tests/unit/engine/activated-domain-coverage.test.ts`
  (`machinery has a surfaced service lever when a machine is worn`) passes.

### F5 — LOW — `activeEnterpriseDomains` is an unused exported alias

- **Status**: Implemented and verified.
- **Files/symbols changed**: removed the alias from
  `src/farmbench/engine/active-domains.ts`; updated
  `lat.md/state-model.md#Active domains`.
- **Evidence**: `rg -n "activeEnterpriseDomains" src tests lat.md` returns no
  matches; `bun run lat-coverage` reports no coverage error for
  `active-domains.ts`.
- **Behavior change**: dead export removed; `activeDomains` remains the single
  definition.

### F6 — LOW — `observation.capabilities` omits `farm` and `bees`

- **Status**: Implemented and verified.
- **Files/symbols changed**: `src/farmbench/engine/active-domains.ts` —
  `domainCapabilityMap` now returns `farm` and `bees` rows; the interface gained
  an optional `activationTool` field.
- **Evidence**: `probe-01...seed1.after.out` `capabilities` includes `farm` and
  `bees`; `tests/unit/engine/activated-domain-coverage.test.ts`
  (`contract covers farm and bees and names activation tools`) passes.

### F7 — LOW — `assertDomainCapabilities` cannot fail on derived state

- **Status**: Implemented and verified (already removed in the current tree).
- **Evidence**: `rg -n "assertDomainCapabilities" src tests lat.md` returns no
  matches and the symbol is absent from `active-domains.ts`; the derived map is
  documented in `lat.md/state-model.md` as an observational report.

### F8 — INFO — aquaculture activation is capital-infeasible at day 1

- **Status**: Implemented and verified (activation hint surfaced; the capital
  cost itself is unchanged product calibration).
- **Files/symbols changed**: `src/farmbench/engine/active-domains.ts` —
  `aquaculture` capability row now carries
  `activationTool: 'buy_land then build_fish_pond'` and a note that an owned
  field and ~400k cents/acre pond capital are required; every optional row now
  names its activation tool.
- **Evidence**: `tests/unit/engine/activated-domain-coverage.test.ts`
  (`contract covers farm and bees and names activation tools`) passes.

### Additional corrective items from the stage reports

- **Stage 03 — pond validation attributed to `expansion`**: Implemented and
  verified. `src/farmbench/engine/state/invariants-extra.ts` now exports
  `assertAquacultureState` (the pond seam moved out of `assertExpansionState`)
  and `src/farmbench/engine/state/invariants.ts` registers the `aquaculture`
  hub entry. `probe-02...seed1.after.out` reports `hubDomainCount: 87` and the
  corrupted pond now fails under `aquaculture`, not `expansion`.
- **Stage 05 — silent Night pass with no rules**: Implemented and verified.
  `src/farmbench/engine/automation.ts#runNightAutomations` now always stamps
  `extendedSystems.lastAutomationNight` (with `executions: []` when none ran),
  making "Night pass ran with no rules" distinguishable from "never ran".
  `probe-03...seed1.after.out` records the stamp; stale tests
  `tests/unit/engine/automation-rules.test.ts` and
  `tests/unit/engine/enh-slice-27b.test.ts` were updated to the new contract.
- **Reference/golden artifacts**: the unconditional `lastAutomationNight` stamp
  changes canonical state hashes after the first Night. Golden/reference
  artifacts were **not** regenerated (per task limits):
  `docs/reference/scripted-year-baseline.json`,
  `docs/reference/climate-regime-multi-year-baseline.json`,
  `docs/reference/consequence-wheat-730d-baseline.json`,
  `docs/reference/canonical-replay-fixture.json`,
  `realism/bench/bench.json`, and `tests/golden/*` hashes are expected to be
  stale for runs that cross a Night. The behavior change is intentional and
  documented here for a future reference refresh.

### New regression tests

- `tests/unit/engine/activated-domain-coverage.test.ts` (8 tests, all passing).
- lat section: `lat.md/tests/unit-engine.md#activated domain coverage`.
