# Stage 1: Catalog identity

**Stage verdict: Fully functional** — every source-verifiable gate passes. Evidence class: **source-verified** for code, **committed-artifact** for the catalog row, **historical** for the prior finding ID. No runtime probe was performed.

Entity-specific question: does the `feed_mill` receiving row load with its own band from the receiving catalog, and is a caller-supplied capacity rejected?

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | PASS | `receiving.json` has a `feed_mill` row; `logisticsToolEntries` spreads into `TOOL_REGISTRY`; `get_elevator_matrix` is a registered, provider-visible, `readOnly: true`, phase `'*'` tool (source-verified / committed-artifact). |
| Reachable | PASS | `schedule_delivery` (phase `M/A/E`) and `get_elevator_matrix` are available; `receivingCapacityBu` resolves `feed_mill` for any call that supplies it (source-verified). |
| Executed | PASS | The band is read at booking (`schedule_delivery` `capacityBu = receivingCapacityBu(catalog, dest)`) and in the matrix readout (source-verified). |
| Effective | PASS | The band comes from `BUYER_RECEIVING_CAPACITY_BU`, built once from `receivingBands.receiving`; no handler reads a caller capacity argument, so a caller cannot set or override the 6,000 bu/day value (source-verified). |
| Observable and recoverable | PARTIAL | `get_elevator_matrix` discloses the band through `receivingDestinations[].capacityBu`, but the catalog's low-confidence provenance is not surfaced in the matrix (finding `FM-PROVISIONAL-BAND`, source-verified). |
| Settled and durable | PASS | The band is catalog state, not a per-call value; bookings persist it through `state.scheduled` and `withFarmSlotReservation` (source-verified). No ledger effect at catalog load. |
| Repeatable and economical | NOT VERIFIED (no probe) | No fixed-seed hauling season was re-probed; the band's economy is a provisional estimate, not a measured throughput (committed-artifact). |

## Complete trace

| Field | Value |
|---|---|
| Public tool | `get_elevator_matrix` (order 54.25, phase `'*'`, read-only), `schedule_delivery` (order 53, phase `M/A/E`) |
| Handler | `logisticsToolEntries` → `getElevatorMatrix.invoke`, `schedule_delivery.invoke` |
| Mutation | None at catalog load; bookings mutate `state.scheduled` via `withFarmSlotReservation` |
| Night caller | New Haul completion `crop-completion.ts#applyHaulWorkOrder` consumes the booking; the catalog band itself is read-only |
| Observation | `get_elevator_matrix` `receivingDestinations` carries `{ dest, capacityBu, remainingBu }` for every receiving key including `feed_mill` |
| Ledger effect | None for the band; freight posts only in `haul_load` and proceeds in `settle_elevator` |
| Exact source symbols | `src/farmbench/catalog/data/grain-handling/receiving.json` (row `feed_mill`: `receiving_key: "feed_mill"`, `capacity_bu_per_day: 6000`, provenance `estimate`/`low`); `src/farmbench/tools/registry/logistics.ts#receivingCapacityBu` (line 133), `#BUYER_RECEIVING_CAPACITY_BU` (line 120), `#ELEVATOR_DAILY_BU_CAP` (line 111), `#receivingDestinationCapacities` (line 174) |
| Evidence class | source-verified + committed-artifact |

## Entity-specific checks

- The `feed_mill` row loads with its own band (`6000`, distinct from `elevator` `5000`, `processor` `8000`, `coop_contract` `6000`) via `BUYER_RECEIVING_CAPACITY_BU` — **PASS** (committed-artifact/source-verified).
- A caller-supplied capacity is not accepted by any handler: `receivingCapacityBu(catalog, dest)` takes only the catalog and destination; `schedule_delivery` reads `dest`, `deliveryDay`, `bushels` and slot flags but no capacity argument — **PASS** (source-verified). Note: such a key is silently unused rather than echoed in `ignoredArgs`, a disclosure nicety, not an override path.
- `receivingCapacityBu` returns the published band whenever one exists for the destination (including with no catalog attached); `ELEVATOR_DAILY_BU_CAP = 5000` is used only when the destination has no published band. `feed_mill` is a known band, so its own 6,000 value is used — **PASS** (source-verified).

## Findings

- `FM-PROVISIONAL-BAND` — **Low** — the 6,000 bu/day band is a low-confidence catalog estimate, not a calibrated or provisionally registered value (Open).

Back to the [pack index](README.md).
