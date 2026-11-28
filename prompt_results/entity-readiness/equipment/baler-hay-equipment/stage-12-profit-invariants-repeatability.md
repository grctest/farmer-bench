# Stage 12: Profit, invariants and repeatability — Baler + hay equipment

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `baler_hay_equipment`, baler, tier T1, operation(s) `bale_straw + bale_forage`, 75 hp tractor, 1.5 m, width-derived (acres_per_hour null), 7 days lead, 3,500,000¢ new / 1,837,500¢ used / 78,750¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Technical | A fixed-seed 365-day run can reach terminal state through buy/lease, configure, work orders, tick/Night systems, observation and sale. Runtime was not re-probed in this audit. | `src/farmbench/engine/tick.ts#runTick; src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified (runtime not re-probed) |
| Economic | Entity-specific profitability was not measured. Published reference flags are verified bidirectionally and all three seeds are unprofitable (committed-artifact). | `docs/reference/scripted-year-baseline.json; scripts/check-reference-year.ts` | committed-artifact |
| Repeatability | Condition, calibration day, odometer and field state persist across tick/phase/year boundaries; a second season reuses them. | `src/farmbench/engine/machinery-system.ts#createMachinerySystem; src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Guard paths | Cash shortfall, capacity, no-till, trafficability and domain refusals fail safely; no partial posting. | `src/farmbench/engine/machinery-system.ts:1809-1832; src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Separation | Technical support is not the same claim as economic viability; neither one seed nor the reference margin proves this entity profitable. | `lat.md/remediation-state.md#Baselines` | committed-artifact |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

No open finding is attributed to this stage by the re-audit; shared cross-stage findings are listed in `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- None re-opened as fixed for this specific stage; see `findings-and-fixes.md` for the entity-wide resolved list.
