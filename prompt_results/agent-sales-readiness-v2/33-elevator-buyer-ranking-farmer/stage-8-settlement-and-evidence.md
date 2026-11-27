# Stage 8 — Settlement and evidence

The agent wants proof that a fixed-seed 365-day year lands ranked-buyer proceeds in cash, receivables, NAV or buyer standing. **Partly ready:** elevator settlement is real and engine-priced, but no committed artifact exercises the ranking path and the prose baseline disagrees with the JSON.

## What works

- `settle_elevator` ignores caller price/basis/premium (`ignoredArgs`, `src/farmbench/tools/registry/logistics.ts:1307-1311`), grades and docks the lot, posts a balanced cash entry and reconciles the ticket (`:1046-1249`). Cash, receivables and reputation are NAV/standing inputs (`src/farmbench/engine/scoring.ts`; `logistics.ts:1205-1209`). [[lat.md/finance#Ledger]]
- The committed baseline records completed 365-day runs for seeds 1–3 with bidirectionally checked profitability (`docs/reference/scripted-year-baseline.json`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-06:** no `rank_haul` / `buyer_alternatives` driver is committed; the JSON `mechanicScenarios` list has no ranked-buyer row, and the scripted driver sells via `sell_spot` without ranking evidence (`src/farmbench/runner/scripted.ts:721-725`).
- **F-07:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 while the JSON records −470,673 / +883,993 / +1,511,275.

## How to fix

1. Add a seed-1 ranked-buyer scenario that calls `get_elevator_matrix → schedule_delivery → haul_load → settle_elevator` and commit its cash/NAV/standing delta and per-buyer ticket lines. [[lat.md/validity#Publication gates]]
2. Reconcile the prose baseline with the artifact and add a basis/premium counterfactual showing a buyer flip changes cash.

## Evidence

Source-verified: `logistics.ts:1046-1249,1307-1311`; `scoring.ts`; `scripted.ts:721-725`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; [[lat.md/validity-evidence#Baselines]]. Fixed-seed probe unavailable (F-08). [[lat.md/agent-readiness#Sales and valuation prompts]]
