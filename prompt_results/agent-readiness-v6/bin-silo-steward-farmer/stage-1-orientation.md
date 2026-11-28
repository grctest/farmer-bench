# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status`; lot moisture, wet-holding clocks, heating/mycotoxin risk, prep state, capacity, failed assets, enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | storage/infrastructure read tools registered once. | source-verified |
| Reachable | phase `'*'` reads. | source-verified |
| Executed | read-only projections. | source-verified |
| Effective | risk readout derived from persisted lot state. | source-verified |
| Observable/recoverable | `grainStorageRiskReadout` + alerts. | source-verified |
| Settled/durable | no cash effect. | source-verified |
| Repeatable/economical | stable repeated reads. | source-verified |

## Complete trace
- **Tool/action and schema:** `get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status`.
- **Handler:** `tools/registry/observability.ts#getStorageStatus`; `tools/registry/infrastructure.ts`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `assertBinEntryState`.
- **Observation/alert:** risk readouts in `buildObservation`.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/engine/drying.ts#grainStorageRiskReadout; src/farmbench/engine/storage-logistics.ts#siloHeatingRisk:603; src/farmbench/tools/registry/observability.ts#getStorageStatus.

## Positive path
Read storage status before conditioning; see moisture, prep and heating risk.

## Negative / guard path
Read an empty bin; assert no risk and no enabling-tool leak.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
