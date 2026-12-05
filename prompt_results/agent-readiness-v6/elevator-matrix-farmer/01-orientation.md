# 1. Orientation — Partially functional

Seed/ruleset/horizon: not re-probed / single / 365d. Source-verified.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| get_elevator_matrix `*` | logistics.ts:797 order54.25, phase `*`, readOnly | rankHaulDestinations:838 + destinationRealizedPriceCents:852 + buildSettlementTicket:864 | read | wet-clock/queue Night | bookedDeliveryBu from scheduled[] | ranked dest, queueWait, ticketLines, remainingCapacity per dest:894-923 | none | tools/registry/logistics.ts#getElevatorMatrix:797 #rankHaulDestinations:440 | source-verified | partial (unit edge stage2) |
| get_storage_status `*` | observability:226 | storage builder | read | advanceWetHoldingClocks (market-system:407 Night) | lot moisture/wetHoldingHours | bin/lot moisture | none | engine/storage-logistics.ts#advanceWetHoldingClocks:788 | source-verified | pass |
| get_field_status `*` | observability:458 | field builder | read | agronomy | stand/lot provenance | grade/moisture at harvest | none | — | source-verified | pass |
| get_inventory `*` | observe | inventory paged | read | harvest mints lots | lot grade/moisture/valueCents | lot rows | none | lat tool-catalog#Observation | source-verified | pass |
| get_profit_levers `*` | profit-levers:21 | catalog-derived levers (note: no sale path reads band to set cash, profit-levers:69) | read | none | — | lever + prerequisite tools | none | tools/registry/profit-levers.ts:21 | source-verified | pass |

Lot moisture/grade, buyer alternatives, net revenue, queue, freight visible pre-haul via matrix ticketLines (865-904). Next enabling tools named in SLOT_REQUIRED/NOT_AT_ELEVATOR paths (stage3/4).
