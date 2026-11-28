# Stage 8: Winter lay-up and cold start — Subsoiler

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `subsoiler`, tillage, tier T1, operation(s) `till (deep_till settings)`, 150 hp tractor, 3 m, width/speed-derived (working_speed_kph 5, acres_per_hour null), 7 days lead, 900,000¢ new / 472,500¢ used / 20,250¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `lay_up_machine` sets `layUpRequested`; `applyMachineLayUp` posts 8,500¢ to `repairs`/`cash` and stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`. | `src/farmbench/tools/registry/machinery-logistics.ts; src/farmbench/engine/machinery-system.ts#applyMachineLayUp:1582-1681` | source-verified |
| Reachable | Night lay-up requires a covered, serviceable shed (`machine_shed`) and no busy order; cold exposure only spares a covered machine. | `src/farmbench/engine/machinery-system.ts#coveredShedForNightLayUp:1567-1580,#layUpCoverActive:1548-1559` | source-verified |
| Executed | `isFreezingSeason` (temperature-driven, calendar fallback) gates the pass; `MACHINE_LAID_UP` notice posted once. | `src/farmbench/engine/machinery.ts#isFreezingSeason:1248-1253; src/farmbench/engine/machinery-system.ts:1657-1666` | source-verified |
| Effective | `coldStartFailureRisk` = 0.25 for summer diesel in a freeze; `machineColdExposureLossPct` caps at 8%/night and `applyMachineColdExposure` caps 6 nights/year. | `src/farmbench/engine/machinery.ts#coldStartFailureRisk:1307-1313,#machineColdExposureLossPct:1331-1348; src/farmbench/engine/machinery-system.ts:1728-1734` | source-verified |
| Observable/recoverable | `MACHINE_COLD_EXPOSURE` and `FUEL_GELLING_RISK` notices name lay-up/winterised fuel; spring calibration is refused while `laidUp` for the year. | `src/farmbench/tools/registry/machinery-logistics.ts:162-177` | source-verified |
| Settled/durable | Lay-up cost posts once; exposure writes condition via `withRecomputedResale` and persists year/day counters. | `src/farmbench/engine/machinery-system.ts:1737-1744` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

- **SUBSOILER-S3 (Low, open):** `get_machinery_status` description contradicts its cold-exposure readout — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- None re-opened as fixed for this specific stage; see `findings-and-fixes.md` for the entity-wide resolved list.
