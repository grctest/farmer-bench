# Verification - activated-domain invariants

## What was verified (source-verified)

- Domain projection and capability gate:
  `src/farmbench/engine/active-domains.ts:6-118`; readers
  `tools/registry.ts:955-982`, `runner/dispatcher.ts:1170-1206`,
  `engine/observe.ts:3668-3669`, `engine/facade.ts:220`, `280`, `338`,
  `engine/observe-alerts.ts:1723`.
- Invariant hub and per-domain validators:
  `src/farmbench/engine/state/invariants.ts:122-211`;
  `invariants-livestock.ts:328-430`; `invariants-foundation.ts:46`, `279-330`,
  `542-580`; `invariants-extra.ts:206-244`; `invariants-advanced-systems.ts:211-226`;
  `manure-invariants.ts`; `invariants-sensing-marketing-water.ts:164-170`.
- Opportunities: `src/farmbench/engine/profit-opportunities.ts:20-370`,
  `445-475`, `507-660`, `772-1010`, `1010-1048`; callers
  `engine/observe-views.ts:4679`, `providers/prompt.ts:357`,
  `tools/registry/profit-levers.ts:31`; observation projection
  `engine/observe.ts:647-667`, `3641-3654`.
- Automations: `src/farmbench/engine/automation.ts:498-560`; caller
  `engine/scheduler/index.ts:2236-2240`; rule kinds
  `engine/state/advanced-systems-state.ts:374-381`; assets
  `engine/automation-profiles.ts:65-177`; tools
  `tools/registry/operations.ts:387`, `673`.
- Domain-specific night passes: `engine/animal-enterprises.ts:807-812`
  (aquaculture), `engine/finance-system.ts:198` (manure storage),
  `engine/finance/lending-night.ts:171` (waste), apiary system
  `engine/bees.ts:1066-...` (phase branch at `1174`).
- Activation writers: `tools/livestock/livestock.ts:105-149`,
  `tools/livestock/registry-livestock-bees.ts:273-345`,
  `tools/registry/machinery.ts:848`, `tools/registry/compliance.ts:65-100`,
  `200-235`, `482-520`, `tools/registry/crop-animal-expansion.ts:473`.

## What was not verified

- No dispatcher probe and no fixed-seed run: source-only batch, runtime
  behaviour is **not re-probed**.
- No full test suite and no `lat check`.
- No 365-day settlement comparison.

## Queries and reads used

- `grep` for `hasDomain|activeDomains(|domainCapabilityMap(|assertDomainCapabilities(`,
  `trafficable`, `prerequisite`, `visibleProfitOpportunities|PROFIT_OPPORTUNITIES`,
  `manure` in `profit-opportunities.ts`, `runNightAutomations`,
  `advanceAquacultureNight|advanceWasteNightTick|advanceManureStorageNight`,
  `initialFiledAt`, `AUTOMATION_RULE_KINDS`, `aquaculture|apiary|machine` in
  `state/invariants*.ts`.
- `read` of `active-domains.ts`, `invariants.ts:1-260`, `560-640`,
  `invariants-advanced-systems.ts:205-330`, `invariants-livestock.ts:340-430`,
  `invariants-extra.ts:195-245`, `profit-opportunities.ts:1-500`, `760-1067`,
  `automation.ts:498-560`, `automation-profiles.ts:60-190`,
  `advanced-systems-state.ts:370-410`, `bees.ts:1066-1310`, `animal-enterprises.ts:800-830`,
  `compliance.ts:60-100`, `200-235`, `scenario.ts:700-800`.
- `lat.md` reads: `invariants.md`, `state-model.md` (active domains),
  `tools.md`, `scheduler.md` (standing night automations, capacity),
  `simulation.md`, `state-seams.md`.

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Every real domain has a validator | `invariants.ts:122-211` + per-domain modules | source-verified |
| Opportunities refresh from state | `profit-opportunities.ts:1031-1048` | source-verified |
| No apiary/aquaculture automation seam | `advanced-systems-state.ts:374-381`, `automation-profiles.ts:65-177` | source-verified |
| `bees`/`farm` lack capability rows | `active-domains.ts:11-37` vs `49-108` | source-verified |
| Manure has no opportunity | `profit-opportunities.ts` grep | source-verified |
| Capability gate cannot detect a system-without-domain | `active-domains.ts:49-118` | source-verified (derived) |
| Probe and season settlement | not run | runtime not re-probed |
