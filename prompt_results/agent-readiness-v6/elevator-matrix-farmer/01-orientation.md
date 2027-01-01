# Stage 1 — Orientation

> **Run context:** seed not run; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon 365 days. Evidence class: `source-verified` throughout; no runtime probe.

**Stage verdict: Fully functional** (technical support), with low-severity observability gaps recorded as EM-08 and EM-10.

## Calls the agent must make before hauling

| Surface | Public tool/action | Domain / phase | Exposed schema keys | Availability predicate | Handler → engine read |
|---|---|---|---|---|---|
| Buyer matrix | `get_elevator_matrix` (`action: preview_haul_destinations`) | `logistics`, phase `*`, `readOnly: true`, order 54.25 | `action, lot_id, crop, quantity, bushels, quantity_bu, dest, destination` (hand-written, closed) | No `available` predicate; phase `*`; `availableToolsForState` admits it in every phase | `logisticsToolEntries` → `rankHaulDestinations` → `elevatorBuyerAlternatives`, `unifiedReceivingQueue`, `buildSettlementTicket`, `destinationRealizedPriceCents`, `receivingDestinationCapacities` |
| Storage risk | `get_storage_status` | `observe`, phase `*`, `readOnly: true`, order 1.4 | generated read schema over `lot_id`/`grainLotId`/`inventoryLotId`/paging/date filters | No predicate; all phases | `observability.ts` → `preSaleStorageRiskView`, `lotBinTemperatureC`, `mycotoxinRiskIndex`, `aerationEquilibriumMoisturePct`, `weatherForRead` |
| Field status | `get_field_status` | `observe`, phase `*`, `readOnly: true`, order 1.5 | `field_id`, `field_ids[]`, `include_zones`, paging/date | No predicate; all phases | `observability.ts` → `buildFieldStatus` (stand, water budget, seven-day harvest moisture via `predictedHarvestMoistureFor`) |
| Inventory lots | `get_inventory` | `observe`, phase `*`, `readOnly: true`, order 2 | `cursor`, `limit` (1..25) | No predicate; all phases | `observe.ts` → `optionalPage(state, input, state.inventory)` |
| Profit levers | `get_profit_levers` | `finance`, phase `*`, `readOnly: true`, order 151.5 | `focus` (hand-written closed) | No predicate; all phases | `profit-levers.ts` → `visibleValidatedProfitOpportunities`, `fullOpportunityReport`, catalog advisory band |
| Shared slots (optional) | `get_elevator_slots` | `competitors`, phase `*`, order 13x | paging/date | No predicate; all phases | `foundation.ts` → competitor arena slot projection |

Supporting observation surfaces (no tool call required): `buildObservation` + `buildSalesObservationSlices` publish an `elevator` slice (slot day, capacity, `bookedUnits`, `farmBookedUnits`, `availableUnits`, `queueWaitHours`, `deliverySlots`, `handlingCentsPerBu`, `freightCentsPerKm`) when `state.competitors.elevatorSlots` exists; `scheduledDeadline` puts every `state.scheduled` item (including `kind: 'delivery'`) on the deadlines wall; `market-system.ts#marketRealizedLossObservation` reports delivery losses.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Each of the five reads is registered exactly once in its domain array and exported through `exportToolSchemas`; no placeholder or shadow registration. `get_elevator_matrix` is hand-written and closed with `additionalProperties: false`; the other four use the generated schema. |
| Reachable | Pass | All five are phase `*`, no prerequisite/domain gate, no cash/inventory/certification gate; `availableToolsForState` admits read tools unconditionally. |
| Executed | Pass | Handlers are pure reads over persisted state/catalog; `get_elevator_matrix` resolves a real lot (`UNKNOWN_LOT`) or requires `crop` + `bushels`/`quantity_bu` (`VALIDATION_ERROR`), then returns the ranked matrix. |
| Effective | Pass | Moisture comes from the lot (`lot.moisturePct`) or the catalog typical midpoint, not a caller label; buyer standing, capacity and queue are state-derived. |
| Observable & recoverable | Qualified | The matrix returns per-buyer `remainingCapacityBu`, `receivingDestinations`, `queueWaitHours`, `queueIdleCostCents`, `ticketLines` and `settlementCents`, plus `destinations[]` sorted by net. **Gap (EM-10):** a scheduled delivery deadline (`scheduledDeadline`) carries no `enablingTool`, so the deadlines wall shows a due delivery without the next tool. **Gap (EM-08):** the hand-written matrix schema omits the handler-accepted `crop_id` alias and declares no `moisturePct`, so the handler's echo branch is only reachable outside the closed schema. |
| Settled & durable | n/a | Read-only. |
| Repeatable | Pass | Reads are deterministic and mutates nothing. |

## What the agent can see before hauling

- **Lot quality:** `get_inventory` and `get_storage_status` expose `moisturePct`, grade, wet-holding clock, grain temperature, mycotoxin risk, sample-grade suspicion and hygiene/aeration state; the matrix reads `lot.moisturePct` directly.
- **Buyer alternatives:** `get_elevator_matrix` returns `destinations[]` with `buyerId`, `disposition` (`accept`/`dry`/`reject`), `netRevenueCents`, per-bushel `premiumCentsPerBu`/`basisCentsPerBu`, `discountCents`, `dryingCents`, `transportCostCents`, `queueWaitHours`, `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu` and `remainingCapacityBu`.
- **Capacity / queue:** `receivingDestinations` lists `{dest, capacityBu, remainingBu}` per receiving key; the chosen destination block shows `farmBookedBu`, `npcBookedBu`, `queuedBu`, `remainingCapacityBu`.
- **Bucket of state truth used for orientation is real:** catalog `markets.json` channels, `grain-handling/receiving.json` bands, `state.inventory`, `state.competitors.elevatorSlots`, `state.scheduled`, `state.market` prices.
- **Next enabling tools** are the registered names `schedule_delivery`, `haul_load`, `settle_elevator` (and `activate_work_order` from `haul_load`'s data).

## Gaps and limitations

- Orientation itself needs no enabling mutation; the five reads are sufficient to decide a haul.
- The observation surface does not merge `get_market_standing` (delivery standing) with `get_reputation` (counterparty score) into one effective buyer standing (see [05-reputation.md](05-reputation.md), EM-07).
- No runtime probe was executed, so the claim is limited to source structure and state derivation.

---

## Post-remediation status (2026-12-31)

EM-10 (delivery deadline `enablingTool: haul_load`) and EM-08 (matrix schema aliases) are implemented and unit-test-verified; the orientation reads remain fully functional. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
