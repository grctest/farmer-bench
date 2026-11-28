# Stage 8: Winter lay-up and cold start — Pull-type sprayer (60 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `sprayer_pull_60ft`, sprayer, tier T1, operation(s) `spray`, 75 hp tractor, 18.3 m boom, 7 ac/h (published acres_per_hour), 7 days lead, 2,200,000¢ new / 1,155,000¢ used / 49,500¢ lease.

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

- **PULL-S-03 (Medium, open):** Boom residue drain at lay-up is keyed to an equipment-id substring, not the catalog kind — see `findings-and-fixes.md`.
- **PULL-S3 (Low, open):** `get_machinery_status` description contradicts its cold-exposure readout — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- None re-opened as fixed for this specific stage; see `findings-and-fixes.md` for the entity-wide resolved list.
