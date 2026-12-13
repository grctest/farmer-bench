# Stage 1 - Orientation

**Verdict: Exposed and Effective in source; runtime not re-probed.**

Before touching a bin the steward can read lot moisture and wet-holding clocks, heating/mycotoxin risk, prep state, capacity, failed assets and enabling tools through `get_storage_status`, `get_infrastructure_status` and `get_bin_safety_status`.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_storage_status` | `src/farmbench/tools/registry/observability.ts#getStorageStatus` | source-verified |
| Exposed | `get_infrastructure_status` | `infrastructure.ts:391` | source-verified |
| Exposed | `get_bin_safety_status` | `infrastructure.ts:481` | source-verified |
| Reachable | no prerequisite | read-only, phase `*` | source-verified |
| Executed | risk readout | `grainStorageRiskReadout` (`drying.ts`) | source-verified |
| Effective | wet-holding clock is persisted lot state | `wetHoldingHours` (`storage-logistics.ts:809-...)` | source-verified |
| Effective | heating risk from persisted moisture/hours | `siloHeatingRiskLots` (`storage-logistics.ts:1080-1105`) | source-verified |
| Effective | prep state and freshness | `binPrepStatus` (`storage.ts:983-...)`, `binPrepFreshDaysRemaining` (`storage-logistics.ts:726-756`) | source-verified |
| Effective | capacity/failed assets visible | `storageCapacityAvailable` (`:775-780`), `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1205-1233`) | source-verified |
| Observable | enabling tools in payload | `getStorageStatus` readout | source-verified (entry) |
| Settled | n/a | no mutation | source-verified |
| Repeatable | pure reads | same state, same output | source-verified |
| Runtime | a season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Prep freshness is published with the same window the Night reads | `binPrepFreshDaysRemaining` shares `BIN_PREP_FRESH_DAYS = 180` (`storage-logistics.ts:343`, `:744-755`) | source-verified |
| Heating risk is a pure predicate over moisture/temp/hours | `siloHeatingRisk` (`:1050-1073`) | source-verified |
| Failed bins raise spoilage at readout and Night | `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1205-1233`) | source-verified |

## Gaps

- None established.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
