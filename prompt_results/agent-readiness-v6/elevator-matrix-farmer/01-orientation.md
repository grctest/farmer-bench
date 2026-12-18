# Stage 1 — Orientation

**Verdict: Partially functional.** All five named orientation tools are registered exactly once and phase `*`, and the lot-form matrix read is callable. The crop/quantity and destination forms of `get_elevator_matrix` are stripped from the exported schema, so a provider-driven agent cannot rank a hypothetical load or preview a specific buyer.

## Evidence context

seed `1` (not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Gate matrix

| Tool / action | Exposed | Reachable | Executed | Effective | Observable | Settled/durable | Evidence |
|---|---|---|---|---|---|---|---|
| `get_elevator_matrix` (`*`, `preview_haul_destinations`) | Partial — registered once at order 54.25; provider properties collapse to `lot_id`-family + id/paging keys; `bushels`/`quantityBu`/`dest` absent (`logistics.ts#getElevatorMatrix`; `registry.ts#readToolArgKeys`; `docs/reference/tools/logistics.json`) | Yes — no `available`/`prerequisite` predicate (`registry.ts#availableToolsForState`) | Yes — read handler builds ranked offers at `logistics.ts:799-935` | Partial — `destinations[]`, `receivingDestinations[]`, `ticketLines`, `settlementCents` returned; capacity read excludes NPC bookings | Yes — returns `NOT_FOUND`-style codes (`UNKNOWN_LOT`, `VALIDATION_ERROR`) | N/A read-only | source-verified + committed-artifact (dated) |
| `get_storage_status` (`*`) | Yes — `observability.ts#observabilityToolEntries`, order 237 | Yes | Yes | Publishes bin capacity, lot moisture/mycotoxin, grain temperature (`crop-operations.md` §Hauling and storage) | Yes | Read-only | source-verified |
| `get_field_status` (`*`) | Yes — `observability.ts`, order 498 | Yes | Yes | Field/stand state; no direct haul gate | Yes | Read-only | source-verified |
| `get_inventory` (`*`) | Yes — `observe.ts#observeToolEntries`, order 421 | Yes | Yes | Returns lots with `unit`, `quantity`, `moisturePct`, `grade`, `storageStructureId`, `buyerId` | Yes | Read-only | source-verified |
| `get_profit_levers` (`*`, `finance`) | Yes — `profit-levers.ts#profitLeversToolEntries`, order 151.5 | Yes | Yes | `visibleValidatedProfitOpportunities` + `fullOpportunityReport`; advisory, `settlementAuthority: false` | Yes | Read-only | source-verified |
| `get_market_standing` (`*`, `markets`) | Yes — `market-channels.ts:442` | Yes | Yes | Publishes raw `counterpartyStanding`, `blacklistedBuyers`, `directSales` — **not** the blended `getBuyerStanding` score/multipliers used at settlement | Yes | Read-only | source-verified |
| `get_reputation` (`*`, `community`) | Yes — `community.ts#communityToolEntries`, order 83 | Yes | Yes | Per-counterparty reputation graph | Yes | Read-only | source-verified |

## Complete trace

- **Registration / schema authority:** `TOOL_REGISTRY` is built once at `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 844); names are uniqueness-asserted at line 908. `providerVisibleTools` (968) and `exportToolSchemas` (1157) use the same admitted set. Generated read tools get `fallbackInputSchema` → `readToolArgKeys` (346), which keeps only allowlisted or `*Id` keys whose base word appears in the description. `validationInputSchema` for read tools is `aliasExpandedSchema(inputSchema)` (882), so dispatch validation is the same narrow surface.
- **Handler:** `getElevatorMatrix` at `logistics.ts:789-937`. It resolves a lot by `lotId`/`lot_id`, else `cropId`/`crop` + `bushels`/`quantityBu`; computes `moisturePct` from the lot or the catalog typical midpoint; calls `rankHaulDestinations` (833); resolves a requested `dest`/`destination` against ranked offers (840-855); and returns `destinations[]` with `netRevenueCents`, `discountCents`, `dryingCents`, `transportCostCents`, `queueWaitHours`, `queueIdleCostCents`, `acceptedTodayBu`, `deferredBu`, `remainingCapacityBu` (914-932).
- **Engine mutation / scheduler / Night:** none — `readOnly: true`.
- **Persisted state / invariants:** none written; reads `state.scheduled` via `bookedDeliveryBu`, `state.competitors.elevatorSlots` via `competitorQueueBuForDay`, `state.market`, `state.inventory`, and catalog grain-handling/competitor data.
- **Observation / alert:** rejection codes `UNKNOWN_LOT`, `VALIDATION_ERROR { field: 'cropId' | 'bushels' | 'dest' }`; no enabling tool on the quantity error (friction).
- **Ledger / NAV:** read-only; `settlementCents` is a `buildSettlementTicket` preview, not a posting.

## Source-derived defect

`docs/reference/tools/logistics.json` (working-tree regenerated) shows `get_elevator_matrix.providerSchema.properties = {buyerId, crop_id, fromDay, grainLotId, inventoryLotId, limit, lineId, lot_id, mineralLotId, proteinLotId, seed_lot_id, sourceLotId, toDay, yearIndex, zone_id}`. It has no `bushels`, `quantityBu`/`quantity_bu`, or `dest`/`destination`. The handler branches on all three (`logistics.ts:809-821, 840`), so only the lot form is reachable from the exported schema. `mutationToolArgKeys`/`readToolArgKeys` are the cause: `dest` and `quantityBu` do not end in `Id` and their words are not in the description allowlist path. See finding **H3** in `findings-and-fixes.md`.

## Notes

- `get_elevator_matrix` returns the ranked `destinations[]` array — this is the V30-02 remediation and is **resolved since prior audit** (it was previously absent).
- The matrix still does not publish the buyer-standing score or compliance factor that settlement applies; the agent must cross-read `get_reputation` and `get_market_standing` and reconcile them manually.
