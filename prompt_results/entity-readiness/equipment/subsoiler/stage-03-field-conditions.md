# Stage 3: Best and worst field conditions — Subsoiler

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `subsoiler`, tillage, tier T1, operation(s) `till (deep_till settings)`, 150 hp tractor, 3 m, width/speed-derived (working_speed_kph 5, acres_per_hour null), 7 days lead, 900,000¢ new / 472,500¢ used / 20,250¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `get_field_status`/observation publish soil temperature, moisture and `trafficabilityReason` before an order is committed. | `src/farmbench/tools/registry/observability.ts; src/farmbench/engine/soil.ts#soilTrafficabilityReason` | source-verified |
| Reachable | Trafficability/work-window gate at order creation; forced work needs a disclosed `trafficOverride`. | `src/farmbench/tools/registry-work-orders.ts:415-430; src/farmbench/engine/soil.ts#isTrafficable:630` | source-verified |
| Executed | `workWeatherContext` derives water fraction/temperature/override from persisted field + weather for the tick's wear/fuel pass; a field that freezes mid-order is paused (`FROZEN_GROUND`). | `src/farmbench/engine/machinery-system.ts#workWeatherContext:114-157,#createMachinerySystem:234-266,492-503` | source-verified |
| Effective | `weatherWearMultiplier` = mud ×2.5, frozen ×1.6, forced ×1.5 (product); cold-season `wearFactor` 2 vs 0.5 in mild conditions. | `src/farmbench/engine/machinery.ts#weatherWearMultiplier:152-175; src/farmbench/engine/machinery-system.ts:387` | source-verified |
| Observable/recoverable | `FROZEN_GROUND`, `MACHINE_GROUNDED` notices name `get_field_status`/`repair_machine`; no partial wear is charged on a paused order. | `src/farmbench/engine/machinery-system.ts:492-515` | source-verified |
| Settled/durable | Wear is written through `withRecomputedResale`; condition/hours persist across ticks. | `src/farmbench/engine/machinery.ts#applyMachineWear:232-255` | source-verified |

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
