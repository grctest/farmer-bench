# Stage 8 — Settlement and evidence

The agent wants proof that delivery-required settlement changes cash, receivables, NAV or buyer standing over a 365-day year. **Partly ready:** the enforced path posts real cash at the delivered ticket and caller quotes are rejected, but no enforced-year counterfactual is committed and the prose baseline has drifted from the JSON artifact.

## What works

- The enforced sale path requires the lot at the elevator (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:224-245`), and `settle_elevator` prices from market/standing state and posts balanced entries via `sellSpotLot` (`src/farmbench/tools/registry/logistics.ts:1046-1182`). [[lat.md/finance#Ledger]]
- `applyHaulWorkOrder` mints the receivable elevator lot and increments `state.elevator.tickets` (`src/farmbench/engine/crop-haul.ts:64-104`), so the `ELEVATOR_QUEUE` notice is reachable (`src/farmbench/engine/market-system.ts:400-415`).
- The committed baseline records completed 365-day runs with bidirectionally checked `profitable` flags (`docs/reference/scripted-year-baseline.json`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-06:** no driver enables enforcement and no second artifact exists; `docs/reference/scripted-year-baseline.json`'s `mechanicScenarios` has no delivery row, and scoring exposes no delivery bucket.
- **F-07:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 while the JSON records −470,673 / +883,993 / +1,511,275.

## How to fix

1. Add a `--delivery-enforcement` driver and commit a seed-1 enforced-year baseline with cash/receivable/NAV/standing deltas; extend `scripts/check-reference-year.ts` and the V-gates.
2. Reconcile the prose baseline with the artifact and add a `delivery_fulfilment` score bucket. [[lat.md/validity#Publication gates]]

## Evidence

Source-verified: `markets-tool-sell-spot.ts:224-245`; `logistics.ts:1046-1182`; `crop-haul.ts:64-104`; `market-system.ts:400-415`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; [[lat.md/validity-evidence#Baselines]]. Fixed-seed probe unavailable (F-08). [[lat.md/agent-readiness#Sales and valuation prompts]]
