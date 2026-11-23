# Stage 6 — Rank tool

Is `rankHaulDestinations` exposed, reachable and actually used to choose a destination? It is reachable and used by four production paths, but it is **not a tool**: there is no `rank_haul_destinations` entry in the registry, so an agent can only see the ranking after a mutating haul/settle call. The documented selector `selectElevatorBuyer` is dead in production, and `elevatorSettlementCents` — the documented load-pricing helper — has no live caller either.

## What works

- `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:92-167`) is a real exported function that assembles buyer terms from the market catalog, grain-handling profile, truck loads and booked deliveries, then calls `elevatorBuyerAlternatives` (`:161-166`). [[lat.md/tool-catalog#Markets and logistics]]
- It is used by dispatcher tools: `haul_load` calls it when `dest` is empty or `'best'` and adopts `ranked[0]?.buyerId ?? 'elevator'` (`logistics.ts:330-344`); `settle_elevator` calls it to recover the matching buyer's premium/basis (`logistics.ts:604-618`); `sell_spot` calls it to choose `deliveryDest` when delivery enforcement is on (`src/farmbench/tools/registry/markets.ts:243-265`); `store_root_crop` uses it for overflow haul advice (`src/farmbench/tools/registry/storage.ts:745-782`).
- The results are agent-visible: `rankedDestinations` (buyer, net revenue, basis, premium, wait) is returned by `haul_load` (`logistics.ts:464-470`), `settle_elevator` (`:966-1011`) and `sell_spot` (`markets.ts:305-311`), so a tool-calling agent can read the ranking after committing. [[lat.md/tool-domains#Registry groups]]

## What is broken or missing for an AI agent

- **No public rank tool.** No tool name matching `rank_haul*`/`buyer_alternatives` exists in the registry (`logisticsToolEntries` at `logistics.ts:276-1081` defines only `haul_load`, `schedule_delivery`, `settle_elevator`, `file_disaster_aid_documents`). An agent cannot enumerate offers before paying freight; see the fallback arg keys at `src/farmbench/tools/input-schema-fallbacks.ts:230-234`. [[lat.md/tool-domains#Schema fallbacks]]
- **Ranking is skipped when the caller names a destination.** `haul_load` only computes `ranked` when `requestedDest.length === 0 || requestedDest === 'best'` (`logistics.ts:330-340`); a caller-supplied `dest` is used verbatim, so an agent that guesses a buyer bypasses the net-revenue decision entirely with no warning.
- **Documented helpers are unwired.** `selectElevatorBuyer` (`src/farmbench/engine/elevator.ts:514-528`) and `elevatorSettlementCents` (`:246-256`) have no production callers — only public re-exports (`public/engine.ts:479,813`; `public/engine-markets.ts:38,40`) and tests (`tests/unit/engine/physical-delivery-hauling.test.ts:6-12,133-165`). [[lat.md/marketing-channels#Elevator and freight]] declares both as the buyer-choice/settlement path, which is misleading.
- **`ELEVATOR_HANDLING_CENTS_PER_BU` is a published no-op in logistics.** The constant (`logistics.ts:65`) is never read; the real 3 c/bu haul handling fee is a separate private constant in `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:12,31-42`).

## How to fix

1. Register a read-only `rank_haul_destinations` tool in `logisticsToolEntries` (`logistics.ts:276`) that calls the helper on cloned state and returns all offers with full line items; add its arg keys to `input-schema-fallbacks.ts:230-234`.
2. Either ignore an explicit `dest` in `haul_load` unless it matches `ranked[0].buyerId`, or return `RANKING_BYPASSED` with the ranked winner when the caller overrides it.
3. Route `haul_load`/`settle_elevator` through `selectElevatorBuyer` so the documented entry point is live, and delete or actually call `elevatorSettlementCents` and `logistics.ts#ELEVATOR_HANDLING_CENTS_PER_BU`.

## Evidence

Source-verified: `logistics.ts:65,92-167,276-1081,330-344,464-470,604-618,966-1011`; `markets.ts:243-265,305-311`; `storage.ts:745-782`; `elevator.ts:246-256,514-528`; `public/engine.ts:479,813`; `public/engine-markets.ts:38,40`; `crop-haul.ts:12,31-42`; `input-schema-fallbacks.ts:230-234`; `tests/unit/engine/physical-delivery-hauling.test.ts:6-12,133-165`. Probe unavailable, see folder README.
