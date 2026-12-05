# Stage 1 - Orientation

## Scope

`get_power_status`, `get_automation_status`, `get_infrastructure_status` and
`get_machinery_status` must disclose grid state, generator capacity/fuel, installed
load, rule/asset condition, service deadlines and next enabling tools.

## Trace

- `get_power_status` is one `operations` entry, phase `*`, closed schema with an
  optional `generatedKwh` (`tools/registry/operations.ts:1058-...`). It reports the
  power record, `powerAvailable`, generator kW/fuel, auto-transfer state, installed
  switch condition, low-reserve alert (`lowGeneratorReserveAlert`), export quote,
  grid export share/settlement day, outage hazard and the last Night execution log.
- `get_automation_status` (`operations.ts:969-1014`) reports installed assets with
  `wornOut`, `serviceDue` and `enablingTool`, the profile table, `totalLoadKw`,
  `backupCapacityKw`, `loadWithinBackup`, labour and service observations and
  condition alerts.
- `get_infrastructure_status` (`tools/registry/infrastructure.ts:359`) reports
  infrastructure assets and failure state; `get_machinery_status`
  (`tools/registry/machinery.ts:632`) reports machinery condition.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `get_power_status` | one operations entry, `*`, readOnly | operations handler | none | none | reads `extendedSystems.power`, assets | itself | none | `src/farmbench/tools/registry/operations.ts` (`:1061`); `src/farmbench/engine/power-system.ts#powerAvailable` | source-verified | Exposed pass; Observable pass |
| `get_automation_status` | one operations entry, `*`, readOnly | operations handler | none | none | reads `automationAssets` | itself | none | `src/farmbench/tools/registry/operations.ts` (`:972`); `src/farmbench/engine/automation-assets.ts#automationServiceObservation` | source-verified | Exposed pass |
| `get_infrastructure_status` | infrastructure entry, `*` | infrastructure handler | none | none | reads infrastructure assets | itself | none | `src/farmbench/tools/registry/infrastructure.ts` (`:359`) | source-verified | Exposed pass |
| `get_machinery_status` | machinery entry, `*` | machinery handler | none | none | reads machines | itself | none | `src/farmbench/tools/registry/machinery.ts` (`:632`) | source-verified | Exposed pass |

## Gate assessment

- **Exposed/Reachable:** pass - all four are phase `*` read tools.
- **Observable and recoverable:** pass - low reserve, service due, worn-out assets
  and enabling tools are disclosed.
- Other gates n/a for reads.
