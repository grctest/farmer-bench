# Stage 3 — Slot booking

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

schedule_delivery (M/A/E) for receiving capacity, haul_load (M/A/E) with booked bushels/field/lot/destination, and sell_spot (E, scheduleHaul:true) helper booking; booking consumption, work-order activation, freight cash, queue deferral, SLOT_FULL alternatives and no orphaned or double-booked delivery.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/logistics.ts#schedule_delivery / #haul_load; src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | entries present with phases M/A/E and E | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#schedule_delivery / #haul_load / #sell_spot` | bushels/dest/lotId/scheduleHaul keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#withRequiredArgs` | no required alternatives for these entries | source-verified |
| Handler | `src/farmbench/tools/registry/logistics.ts#schedule_delivery` | checks bookedDeliveryBu against receiving capacity | source-verified |
| Engine mutation | `src/farmbench/tools/registry/logistics.ts#unifiedReceivingQueue / #elevatorQueueThroughput` | shared capacity and queue math | source-verified |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-order-harvest.ts / scheduler activation` | haul work order activation path | source-verified |
| Persisted state / invariants | `src/farmbench/tools/registry/logistics.ts#bookedDeliveryBu` | delivery ids and booked bushels persisted | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts#scheduledDeadline` | booked delivery deadlines surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | freight cash posted with the haul | source-verified |

## Positive path

A booking within receiving capacity creates one delivery item; haul_load consumes the booked bushels and binds a field/lot/destination with a work order.

## Negative / guard path

SLOT_FULL returns alternative ranked destinations; duplicate bookings are checked with bookedDeliveryBu; the Night limit-order path is a separate, unguarded sale route (V30-01).

## Exact citations

- `src/farmbench/tools/registry/logistics.ts#schedule_delivery`
- `src/farmbench/tools/registry/logistics.ts#bookedDeliveryBu`
- `src/farmbench/tools/registry/logistics.ts#haul_load`
- `src/farmbench/tools/registry/logistics.ts#unifiedReceivingQueue`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V30-01 | High | unguarded Night sale path. |
