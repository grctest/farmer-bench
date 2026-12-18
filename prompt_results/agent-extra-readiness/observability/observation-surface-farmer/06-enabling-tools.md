# Stage 6 — Enabling tools

**Question:** does each actionable slice name the tool that can act on it
before the agent decides?

**Verdict:** the hint discipline is strong inside `alerts`, `notices`,
`opportunities` and most of `sales`, but several actionable top-level slices
carry no hint, one carries a legacy alias, and one names a phase-locked tool
(OBS-03, OBS-04, OBS-07, OBS-12, OBS-17).

## Contract

- `lat.md/tools.md#Tool contracts and perception`: `enabling-tool-integrity.ts`
  validates `tool + optional action` references and
  `observe-alerts.ts#noticeEnablingTool` normalizes every alert, notice and
  opportunity hint "so text-only agents never follow a phantom tool".
- `lat.md/tools.md#Tool contracts and perception`:
  `enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` maps historical names
  (`get_apiary_status`, `hold_flowers`) onto registered ids and
  `resolveEnablingTool` applies it to "every emitted alert, notice and
  observation hint".
- `lat.md/tool-domains.md#Result codes` and
  `lat.md/error-model.md#Tool result codes`: a refusal should name its
  unblocking tool.

## Inspected slice-level hints

| Slice | Enabling-tool field | Verdict |
| --- | --- | --- |
| `opportunities[]` | `tool` + `enablingTool` | Good |
| `alerts[]` | optional `enablingTool`, `requires`, `data` | Good for work orders/paused orders; active-event alerts have none (informational) |
| `notices[]` | optional `enablingTool` via `noticeEnablingTool` | Good; passive notices are disclosed by `noticesDropped` |
| `deadlines[]` | optional `enablingTool` | Good where the engine knows a remedy |
| `sales.*` | almost every sub-slice | Good; whole slices silently pruned (OBS-01) |
| `parlourCrew[]` | per row | Good |
| `lender` | `enablingTool`, `payoffEnablingTool` | Good |
| `coop` | `enablingTool`, `prerequisite` | Good |
| `regulatorStanding` | `nextEnablingTool` | Good |
| `info`, `marketReport`, `catalogues`, `wildlife` | per slice | Good |
| `labourComplianceView`, `labourReserveView` | `enablingTool` | Good |
| `storage.structures[]` / `storage.lots[]` | per row | Partial: one row emits `hold_flowers` (OBS-12) |
| `infrastructure.machines[]` / `structures[]` | optional per row | Partial: `power`, `gates`, `winterisation`, `assetWatch` hints vary |
| `contractor.bookings[]` | `enablingTool` / `nextEnablingTool` | Partial per row |
| `manureReadiness` | MMP/storage/applications | Partial: windrows have none |
| `apiary[]` | only `taintReadout`, `holdCountdown` | Partial: mites, feed, split and harvest have none |
| `herds[]` | nested `eggLay`, `flock` only | Partial: withdrawal, welfare issues have no hint |
| `fields[]` | many nested hints | Partial |
| `readiness.herdCare[]` | one `husbandry_task` for the row | Partial (OBS-02, OBS-17) |
| `readiness.crew[]` | only inside `standingDuties[]` | Partial (OBS-09) |
| `cashFlow` | none | Missing (OBS-04) |
| `pendingInputs` | none | Missing (OBS-03) |
| `finance` | none | Missing hint (NAV basis is OBS-05) |
| `capacity` | none | Missing hint (`get_action_capacity`) |
| `tax` | none | Missing hint (`file_tax_return`, `pay_estimated_tax`) |
| `reviewBacklog` | none (task ids only) | Missing hint (`get_task_queue`) |
| `workOrders[]` | none (alerts carry them) | Acceptable but implicit |
| `welfareCertification`, `grassFedCertification` | none | Missing hint (certification tools) |
| `ponds[]` | none | Missing hint (`manage_fish_pond`, `harvest_fish_pond`) |
| `transplants` | none | Missing hint (nursery tools) |
| `climate` | none | Read-only, acceptable |
| `domains`, `capabilities` | none | Informational |
| `activity`, `yesterday` | none | Informational |

## Findings

### OBS-07 (Medium) — provider schema hides `mode` / `includeProvenanceGapReport`

The hint equivalent for the observe tool itself: the dispatcher and handler read arguments the provider schema does not advertise
(`src/farmbench/tools/registry.ts#readToolArgKeys`,
`src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs`).
**Fix:** declare them on the `get_observation` entry.

### OBS-12 (Medium) — legacy alias leaks from the storage slice

`src/farmbench/engine/observe-views-slices.ts` (`grainStorageView`, flower
branch) emits `hold_flowers`, but only `hold_produce` is registered
(`src/farmbench/tools/registry/storage.ts`), and
`src/farmbench/engine/enabling-tool-aliases.ts#resolveEnablingTool` is not
applied there. **Fix:** wrap the literal with `resolveEnablingTool`.

### OBS-17 (Low) — `husbandry_task` is not callable at Night/reflection

`src/farmbench/tools/registry/animal-care.ts#animalCareEntries` registers it
with `phase: 'M/A/E'`, while readiness is built in every phase.
**Fix:** annotate the hint with its phase or suppress it outside `M/A/E`.

### OBS-03 / OBS-04 / OBS-09

Pending inputs, cash flow and crew readiness are the three actionable slices
with no usable hint; see stages 4 and 3.

## What works

`noticeEnablingTool` + `resolveEnablingTool` +
`enabling-tool-integrity.ts#validateRegisteredToolReference` give a real
normalization path for alerts, notices and opportunities, and every reference
I sampled in `observe.ts`, `observe-views.ts` and `observe-alerts.ts` resolves
to a registered tool after alias resolution. The remaining gaps are slices that
bypass that path, not a broken path.
