# Stage 8 — Performance, coaching and autonomy (buyer autonomy)

Scope: can the agent see standing, slots, hours and a next enabling action; do conforming deliveries improve terms; is accept/dock/reject/price simulated; does rejection silently recover into cash?

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `get_reputation`, `get_elevator_slots`, `get_elevator_matrix`, `quote_elevator_inspection`, `get_observation`/`get_profit_levers`, `settle_elevator`, `dry_batch` via `manage_storage`; generated schemas expose `lotId`/`cropId`/`bushels`/`dest`/`counterpartyId`. |
| Registration / availability | `community.ts:95-135`, `foundation.ts:155-161`, `logistics.ts:491-611,933-1496`, `observability.ts`/`observe.ts`, `profit-levers.ts`; all provider-visible. |
| Handler | Observation builds a compact view (`observe.ts#buildObservation:1669`) with alerts, deadlines, opportunities and an `elevator` slice (`observe-views.ts:895-916`); `get_elevator_matrix` previews ticket lines and ranked destinations (`logistics.ts:535-607`). |
| Engine mutation | `recordBuyerSale` improves standing on conforming settlement (`reputation.ts:154-161`); `ELEVATOR_REJECTED` in `sell_spot` returns unchanged state (`markets-tool-sell-spot.ts:313-326`); `DELIVERY_DEFERRED` returns unchanged state (`logistics.ts:1067-1080`). Buyer "autonomy" is deterministic: standing multiplier, grade table, seeded inspection defect. |
| Scheduler / Night caller | `visibleProfitOpportunities` (`profit-opportunities.ts`) has `sell_spot` but **no** `settle_elevator`/`haul_load` entry; observation slice built by the `observation` tick system (`tick.ts:42`). |
| Persisted state + invariants | `state.reputation`, `state.competitors.elevatorSlots`, `state.inventory`, `state.notices`; bounded scores and notice ids (`core/ids.ts#uniqueNoticeId`, `invariants.ts`). |
| Observation / alert | `observe-alerts.ts:1350-1360` slot alert; `observe-views.ts:343-345` elevator score; `sales` slice grade/moisture/mycotoxin (`:352-407`); `NOT_AT_ELEVATOR`/`SLOT_REQUIRED` recovery hints. |
| Ledger / NAV settlement | Rejection paths post nothing; conforming settlement posts cash; NAV reads cash/inventory (`scoring.ts:452-460,508`). |
| Exact source symbols | `observe.ts#buildObservation` (1669), `observe-views.ts#buildSalesObservationSlices` (337), `#buildSalesObservationSlices` elevator slice (895); `profit-opportunities.ts#visibleProfitOpportunities` (309 id `sell_spot`); `reputation.ts#recordSaleReputation` (154); `market-sale-paths.ts#qualityAdjustedPriceCents` (61). |
| Evidence class | source-verified; no runtime probe. |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization → `invokeTool` → observation handlers project persisted standing/slots/grade into the prompt → `buildObservation` trims to the context window (`providers/prompt.ts#buildDayPrompt`) → agent calls `settle_elevator`/`sell_spot` → engine prices and records sale → Night standing/miss passes mutate state → observation next round reflects improved terms → ledger/NAV post cash → invariants guard state.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Status/preview tools available. |
| Reachable | Pass | Observation supplies next tools (`sell_spot`, `get_elevator_slots`, `activate_work_order`). |
| Executed | Pass | Conforming settlement mutates standing. |
| Effective | **Partial** | Buyer decision variables (accept/dock/reject/price) are simulated by helpers, but reject parity is broken across outlets (`EB-01`) and observation standing differs from settlement standing (`EB-06`); no elevator-sale opportunity is advertised (`EB-06`). |
| Observable + recoverable | **Partial** | Hours/delivery-slot prerequisites not published for spot delivery (`EB-04`); dockage/defect recommendation missing (`EB-06`). |
| Settled + durable | Pass | Standing and cash persist; rejections post nothing. |
| Repeatable + economical | Pass (source) | Standing improves with sales; no runtime re-probe. |

Stage verdict: **Partially functional** — finds `EB-01` (High), `EB-04` (Medium), `EB-06` (Medium).
