# 02 — Slice inventory

## Contract

`src/farmbench/engine/observe.ts#Observation` is the single agent-visible
contract; `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`)
assembles it from `FarmState` plus `ObservationOptions`.
`lat.md/tools.md#Observations` promises fields, herds, owner capability when an
injury is active, a 14-day payable/cash-runway view, work orders, alerts,
deadlines, notices, postings, previous-day result, a bounded `opportunities`
list and a compact `readiness` view. `lat.md/runner-internals.md#Observation and
result caching` describes how that view is cached.

Probe 01 calls `get_observation` on seed 1 at day 1 morning tick 0. The
interface declares **82** top-level fields; **57** are present on that run
(the tool payload has 62 keys, including the dispatcher/tool wrapper keys
`stateHash`, `navBasis`, `evidenceStatusSummary`, `rumours`, `phaseLocks`). The other 20 are
conditional on the relevant state seam.

## Full field table

| Field | Seed-1 start | Actionable? | Enabling tool hint |
|---|---|---|---|
| `yearIndex`, `day`, `phase`, `tick`, `date` | yes | no (clock) | — |
| `cashCents` | yes | read-only summary | `get_finance` (not named on the scalar) |
| `opportunities` | yes | yes | per row `tool`/`enablingTool` |
| `sales` | yes | yes | per row `enablingTool` |
| `welfareCertification` | yes | yes | yes (`enablingTool`) |
| `grassFedCertification` | no (conditional) | yes | — |
| `parlourCrew` | no (conditional) | yes | per row `enablingTool` |
| `flowerEnterprise` | no (conditional) | yes | — |
| `flowerCooler` | no (conditional) | yes | per row `enablingTool` |
| `domains` | yes | no (read-only) | — |
| `capabilities` | yes | no (read-only) | — |
| `systems` | yes | no (read-only) | — |
| `carryover` | no (conditional) | yes | — |
| `manureReadiness` | no (conditional) | yes | nested `enablingTool` |
| `lender` | no (conditional) | yes | — |
| `farmPlan` | no (conditional) | yes | — |
| `lineage` | no (conditional) | read-only | — |
| `capacity` | yes | yes (queue depth) | — |
| `allowExternalLabor` | yes | no (policy) | — |
| `rounds` | yes | no (budget) | — |
| `crewHired`, `crewHint` | yes | yes (hint) | — |
| `fieldCount`, `workOrderCount`, `noticeCount` | yes | no (counts) | — |
| `settlementBasis`, `advisoryProjection` | yes | no (metadata) | — |
| `notices` | yes | yes | per row `enablingTool` |
| `noticesDropped`, `noticesShown`, `actionableNotices` | no (conditional) | no (counts) | — |
| `storage` | yes | yes | nested `enablingTool` |
| `tmrMixing` | no (conditional) | yes | `enablingTool` |
| `workOrderIds` | yes | no (ids) | — |
| `cashFlow` | yes | yes | **none** (finding F-04) |
| `pendingInputs` | yes | yes | **none** (finding F-04) |
| `finance` | yes | yes | — |
| `fields` | yes | yes | per-row `enablingTool` |
| `herds` | yes | yes | per-row `enablingTool` |
| `poultryNextActions` | yes | yes | per-row `enablingTool` |
| `speciesChoreView` | yes | yes | per-row `enablingTool` |
| `perennialPayback` | yes | yes | per row `enablingTool` |
| `apiary` | no (conditional) | yes | **none on slice** (finding F-04) |
| `ponds` | no (conditional) | yes | **none on slice** (finding F-04) |
| `coop` | no (conditional) | yes | `enablingTool` |
| `reputation` | yes | read-only | — |
| `regulatorStanding` | yes | yes | `nextEnablingTool` |
| `info` | no (conditional) | yes | `enablingTool` |
| `marketReport` | yes | yes | `enablingTool` |
| `v6` | yes | yes (mixed) | many nested hints |
| `catalogues` | yes | yes | `enablingTool` |
| `wildlife` | yes | yes | `enablingTool` |
| `diversified` | yes | yes | — |
| `waterRights` | no (conditional) | yes | — |
| `weather` | yes | yes | — |
| `climate` | yes | read-only | — |
| `infrastructure` | yes | yes | — |
| `externalities` | yes | yes | — |
| `contractor` | yes | yes | — |
| `readiness` | yes | yes | `herdCare` row has `enablingTool`; `crew` rows do **not** |
| `foremanAllowlist`, `foremanBlockedOperations`, `taskKindMinSkill` | yes | read-only (gate) | — |
| `reviewBacklog` | no (conditional) | yes | — |
| `owner` | yes | yes | — |
| `valueAdded` | no (conditional) | yes | — |
| `tax` | yes | yes | — |
| `labourComplianceView` | yes | yes | `enablingTool` |
| `labourReserveView` | yes | yes | `enablingTool` |
| `protected`, `postharvest`, `transplants` | no (conditional) | yes | — |
| `workOrders` | yes | yes | **none on slice** (finding F-04; alerts carry it) |
| `alerts` | yes | yes | per row `enablingTool` |
| `deadlines` | yes | yes | per row `enablingTool` |
| `yesterday` | no (conditional) | read-only | — |
| `activity` | yes | read-only | — |
| `observability` | no (conditional) | no (metadata) | — |

## What works

- The observation is broad and state-derived: `buildObservation` returns the
  clock, finance, fields, herds, capacity, work orders, alerts, notices,
  deadlines, readiness, v6 and the opportunity/sales slices from live state.
- `fields` and `herds` are keyed to persisted ids and carry per-row enabling
  tools; all rows are truncated at the same id sets the omitted-record paths
  filter (`src/farmbench/runner/observability.ts#applyObservability`).
- `settlementBasis` labels persisted vs projection ids so an agent can tell
  which numbers can settle (`Observation.settlementBasis`).

## What is broken or missing for an AI agent

1. **Actionable state is not equally discoverable.** The observation is huge
   (57 Observation slices on day 1) yet several actionable slices have no
   machine-readable tool hint: `cashFlow`, `pendingInputs`, `workOrders`,
   `capacity`, `apiary`/`ponds` (conditional), and `readiness.crew`. Probe 06
   measured 7 of 15 sampled top-level slices with no tool hint anywhere in
   their subtree.
2. **Conditional slices only appear after their seam is populated**, which is
   correct, but there is no `capabilities` explanation for the `domains` list's
   `bees` entry (only `apiary` appears in `domainCapabilityMap`). An agent
   reading `domains: ['farm','livestock','apiary','bees',...]` cannot map
   `bees` to a capability row (`src/farmbench/engine/active-domains.ts#domainCapabilityMap`).
3. **Observation shape is not identical between the prompt and the tool.**
   `get_observation` omits `transcript`/`navCents` (the prompt path passes
   them); `rounds` is patched in by the dispatcher
   (`src/farmbench/tools/tool-codes.ts#withObservationRounds`). An agent that
   compares the two surfaces sees different activity data.

## How to fix

- Add a `tool`/`enablingTool` field to `cashFlow`, each `pendingInputs` row,
  each `workOrder` row (defaulting to `activate_work_order` / 
  `get_work_order_resume`), `capacity`, and the `apiary`/`ponds` rows — same
  pattern as `herdCare` (`validateRegisteredToolReference(...)`).
- Add capability rows for every value returned by `activeDomains(state)`
  (derive rows from the same list instead of hand-maintaining
  `domainCapabilityMap`).
- Give `get_observation` the same `ObservationOptions` as
  `buildDayPrompt` (see 01-tool-exposure.md).

## Evidence

- Interface + fields: `src/farmbench/engine/observe.ts#Observation`
  (`82` declared top-level fields), `buildObservation` at
  `src/farmbench/engine/observe.ts:5509`.
- Seed-1 present set: `probes/probe-01-start-surface.seed1.out`
  (`observationKeys` list).
- Missing tool hints: `probes/probe-06-enabling-tool-resolve.seed1.out`
  (`sliceToolHint`).

