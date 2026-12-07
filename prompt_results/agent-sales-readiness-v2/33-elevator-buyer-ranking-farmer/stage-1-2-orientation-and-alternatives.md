# Stages 1–2: Orientation and alternatives

Read-only and ranking stages. Both are exposed and functional.

## Stage 1 — Orientation

| Field | Value |
|---|---|
| Public surface | `get_elevator_matrix` (action `preview_haul_destinations`), `get_market_standing` |
| Registration | `src/farmbench/tools/registry/logistics.ts:799`, `src/farmbench/tools/registry/market-channels.ts:388` |
| Availability | `get_elevator_matrix` phase `*`; `get_market_standing` phase `*` (registry-declared) |
| Handler | `logistics.ts:806` |
| Engine read | `rankHaulDestinations` (`logistics.ts:442`), `receivingDestinationCapacities` |
| Evidence class | source-verified |

The matrix read returns, for every eligible channel, its `netRevenueCents`, premium/basis per bushel, drying/discount, transport cost, queue wait and idle cost, accepted/deferred bushels, plus the chosen buyer's realized price, remaining receiving capacity and ticket lines (`logistics.ts:907-920`, `896-906`). Buyer standing and blacklist are exposed by `get_market_standing` (`market-channels.ts:394-405`) and mirrored in observation (`observe-views.ts:1392`, `1409`, `1497-1498`).

Gap: due collections and buyer-default marker applications are not surfaced here; only standing/blacklist/default counters are (see prompt 35).

## Stage 2 — Alternatives

| Field | Value |
|---|---|
| Public surface | not a standalone tool; engine helper reached through the tools above |
| Exact schema | `elevatorBuyerAlternatives(quantityBu, moisturePct, buyers, transportCentsPerKm)` (`engine/elevator.ts:617`) |
| Registration / availability | n/a (helper). Live caller `rankHaulDestinations` (`logistics.ts:530`) |
| Handler | `rankHaulDestinations` (`logistics.ts:442`) |
| Engine mutation | none; pure ranking |
| Observation | returned in tool payloads |
| Evidence class | source-verified |

The suspected dead seam is refuted: `elevatorBuyerAlternatives` is not advisory-only. It is called at `logistics.ts:530`, inside `rankHaulDestinations`, which has four registry call sites (`logistics.ts:840`, `1028`, `1526`; `markets-tool-sell-spot.ts:307`).

Ordering is by `netRevenueCents` descending, then queue wait ascending, then buyer id (`elevator.ts:690-695`). Net revenue is gross plus basis plus premium minus moisture discount, drying, transport and queue idle (`elevator.ts:654-671`), so it ranks on net revenue rather than headline price.
