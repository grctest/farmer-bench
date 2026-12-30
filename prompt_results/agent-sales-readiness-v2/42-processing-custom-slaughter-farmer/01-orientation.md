# 01 Orientation

## Scope

Do observation and livestock reads expose processor slots, queue depth and dressed-value terms?

## Source map

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) — the single observation payload.
- `src/farmbench/engine/observe-views.ts` — `processorPickupRisk` (around line 6560) and the `buyerTerms` slice (around line 2966).
- `src/farmbench/engine/profit-opportunities.ts:170,395` — `send_to_processing` opportunity entries.
- `src/farmbench/tools/registry/foundation.ts:148` — `get_herd_status`.
- `src/farmbench/tools/registry/markets.ts:2593` — `get_processor_queue`, invoked through `manageProcessorQueue` in `src/farmbench/tools/livestock/registry-livestock-depth.ts:99`.
- Docs: `lat.md/livestock.md` (Dairy and processing), `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## What is exposed

| Read | Processor slots | Queue depth | Dressed-value terms |
|---|---|---|---|
| `get_observation` | no | no | no |
| `get_herd_status` | no | no (only `processorPickupRisk` after scheduling) | `avgWeightKg`, `weightEstimated` only |
| `get_processor_queue` | yes — `dailyCapacityHead`, `usedToday`, `remainingToday`, `accepted`, `queued`, `overflowCode`, `capacityBasis` | yes — planner snapshot | no |

`get_observation` does advertise the capability: the probe found two `opportunities` rows with `tool: 'send_to_processing'` (`profit-opportunities.ts`). It also exposes processor standing inside `reputation` and, once a processing pickup exists, a `processorPickupRisk` band on the herd record.

## Probe evidence

`probes-current/probe-orientation.seed1.ts` / `.out`:

- `observation.processorPaths` = `opportunities.0.requires`, `opportunities.3.requires`, `welfareCertification.activationNote`, `reputation.19.counterpartyId` — no slot, queue or dressing fields.
- `observation.dressingPaths` = `[]`.
- `observation.salesKeys` = `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator` — no processor slice.
- `get_processor_queue` seed-1: `{"accepted":[{"id":"H-001","speciesId":"layer","head":60,"slotDay":1,"queuePosition":0}],"dailyCapacityHead":60,"usedToday":0,"remainingToday":60,"capacityBasis":"herd-scale"}`.
- `get_herd_status` publishes `avgWeightKg` and `weightEstimated`, but no dressing share or expected carcass value.

## What is broken / missing for an agent

1. **Slots and queue are not in observation.** The agent must know to call `get_processor_queue`; nothing in the observation payload echoes the daily capacity or the remaining head. The `send_to_processing` opportunity only names the tool and a prose requirement.
2. **No pre-sale dressed-value terms.** `MEAT_DRESSING_SHARE` / `carcassWeightLb` (`livestock-processing.ts:50-85`) and the state-derived grade are only rendered in the `payoutBasis` string of a completed `send_to_processing` response. A herd record has live weight but no expected carcass value, so an agent cannot compare processing against a live sale before committing.
3. **`processorPickupRisk` is conditional.** It appears only when a `processing` item already exists for that species, so it cannot inform the first delivery.
4. **`buyerTerms` is gated on an elevator score.** In `observe-views.ts:2966-2985` the processor standing block is only added when `elevatorScore !== undefined && counterparties.length > 0`. At seed 1 the observation did not include `sales.buyerTerms`, so processor standing/terms multipliers were not surfaced through that slice (they are visible only through the raw `reputation` list and in the `send_to_processing` response).

## Fix

- Add a `processing` observation slice built from `processorCapacityForState(state)` and `processorDeliverySlots`, and from a new purity helper `processorQuoteForHerd(state, herd, catalog)` that computes `carcassWeightLb(herd.avgWeightKg, dressingShareFor(species))`, `gradeMultiplier(carcassGrade)`, `welfarePremiumMultiplier(herdWelfare(...).score)` and `transportWelfare(...)`. That gives slots, queue depth and dressed value in one pre-sale read.
- Publish the processor standing block from `getBuyerStanding(state, processorReputationKey(...))` independently of the elevator score.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 `probe-orientation.seed1.ts`).
- Outcome: **partial** — queue/slots are reachable only through the dedicated read tool; dressed-value terms surface only after a sale.

