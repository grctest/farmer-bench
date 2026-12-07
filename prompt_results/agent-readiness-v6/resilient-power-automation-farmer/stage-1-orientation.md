# Stage 1 — Orientation

`get_power_status`, `get_automation_status`, `get_infrastructure_status`,
`get_machinery_status`: grid state, generator capacity/fuel, installed load, rule/asset
condition, service deadlines, next enabling tools.

## Tools / symbols

- `src/farmbench/tools/registry/operations.ts#operationsToolEntries`
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
- `src/farmbench/engine/power-system.ts#powerLoadSheddingPolicy`,
  `#lowGeneratorReserveAlert`, `#installedAutomationLoadKw`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | status tools registered once | source-verified |
| Reachable | read-only | source-verified |
| Executed | handlers project persisted power/asset state | source-verified |
| Effective | reports gridUp, generatorKw/FuelL, autoTransfer, outage days | source-verified |
| Observable | low-reserve alert names `refuel_generator` (`power-system.ts:776-798`) | source-verified |
| Settled/durable | reads only | source-verified |
| Repeatable | deterministic | source-verified |

## Trace

- **Power status:** `PowerState` (`power-system.ts:24-49`) is projected by the status tool.
- **Installed load:** `installedAutomationLoadKw` sums `AUTOMATION_POWER_KW` over assets with
  `conditionPct > 0` (`:155-162`).
- **Next enabling tool:** `powerLoadSheddingPolicy` publishes `skip_all` load shedding with
  enabling tools `get_power_status`, `refuel_generator` (`:741-756`).
- **Low reserve:** alert when fuel covers < 2 nights (`:95,776-798`).

## Assessment

**Functional (source).** Grid, generator, load and reserve state are readable and name the
resolving tools.
