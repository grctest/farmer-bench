# Stage 6 — Processor acceptance

The agent needs `processorDeliveryAcceptance` rejection or yield dockage to reduce cash. **Works with one residual:** the public `send_to_processing` route now calls the acceptance gate, derives weight bands from the catalog and books a real receivable; only the transport payout remains caller-controlled and the processing payout ignores lot grades/yield.

## What works

- `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:535-577`) rejects quarantine, withdrawal, welfare below `DELIVERY_WELFARE_FLOOR`, out-of-band weights and past slots (`:539-553`), docks the payout by weight penalty and prices the remainder with the canonical `welfarePremiumMultiplier` (`:566-570`).
- `send_to_processing` (`src/farmbench/tools/registry/markets.ts:894-900`) calls it at `:1084-1096` with `herdWelfare(state, herd).score` (`:1073`) and catalog-derived `minWeightKg`/`maxWeightKg` (`:1087-1092`), returns `DELIVERY_REJECTED` with reasons before any posting (`:1097-1111`), and books `receivables`/`livestock_sales` for accepted loads (`:1146-1162`). [[lat.md/livestock#Dairy and processing]]
- `sellLivestockProduct` with `schedulePickup`/`channel:'processor'` books a real `processing` scheduled receivable via `processorPickupFromSale` (`registry-livestock-sales.ts:814-827,843-896`), which `market-system.ts` collects into cash.
- Residue failures on any sale post a real fine and dock buyer standing by 10 (`registry-livestock-sales.ts:374-439`).

## What is broken or missing for an AI agent

- **F-06:** `send_to_processing` reads `transport`/`transportCondition` from the caller (`markets.ts:1051-1052`) and applies `careful → 1.02`, `poor → 0.9` (`:1067-1072`) to the real receivable. The canonical `processorTransportSettlement` floor helper (`livestock-processing.ts:595-628`) has no production caller, so an agent can self-declare careful transport for a 2% uplift.
- **F-02:** the processing payout uses fixed dressing fractions (0.62/0.74/0.72 at `markets.ts:1031,1035,1039`) and `deliveryAcceptance.priceMultiplier * transportMultiplier` (`:1112-1115`), with no `gradeMultiplier` or persisted yield; a graded carcass cannot be paid differently here.
- The `transport` argument is advertised in `input-schema-fallbacks.json` for `send_to_processing`, so the exploit is reachable by a schema-following provider, not only by hand-crafted calls. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

1. Route the processing load through `processorTransportSettlement` with the state-derived `herdWelfare().score`, and price transport from a paid haul outcome rather than a caller label.
2. Drive the dressing fraction from a persisted `dressingYieldPct` and apply `gradeMultiplier` to the lot grade before booking the receivable.
3. Add an exploit test asserting a caller cannot raise `welfareAdjustedPayoutCents` by changing only `transport`.

## Evidence

`src/farmbench/engine/livestock-processing.ts:535-577,595-628`; `src/farmbench/tools/registry/markets.ts:894-900,1031-1052,1067-1115,1146-1162`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:814-896`; `src/farmbench/tools/input-schema-fallbacks.json` (`send_to_processing` includes `transport`). [[lat.md/validity#Exploits, metamorphic, and counterfactual]] Probe unavailable (shared-mount EIO).
