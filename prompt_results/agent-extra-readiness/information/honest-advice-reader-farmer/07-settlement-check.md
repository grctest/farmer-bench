# Stage 7 — Settlement check

Question: compare advice against realized state at settlement; is hidden truth ever disclosed indirectly through a notice or alert?

## What works

- Delivered signals are resolved on the Night pass `src/farmbench/engine/market-advice.ts#advanceAdviceNight`, called from `src/farmbench/engine/finance-system.ts` (line ~185), and expire after `ADVICE_SIGNAL_FRESHNESS_DAYS = 3` (source-verified live caller).
- A fresh price signal can move a spot sale only through `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`, capped by `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%) and consumed at `src/farmbench/tools/registry/markets-tool-sell-spot.ts` line ~703. Basis/HTA signals are bounded and clamped at the contract rails (`marketing-contracts.ts` lines ~729–826).
- The stale-signal notice in `src/farmbench/engine/observe-alerts.ts` (lines ~3094–3095) names the signal and the enabling tool without restating truth.

## What is broken or missing

- Frost gate: `src/farmbench/tools/registry-work-orders.ts` (lines ~682–700) scans `activeAdviceReads` for a `paid_weather_service` read's `minTempC` and refuses harvest with `FROST_RISK`. That read is created by the immediate, provisional call whose response says `decisionUsable: false`; the documented rule is that only the delayed signal is decision-usable (F3).
- Heat signal: the same file builds `adviceSignalView` with `advisoryOnly: true` and `heatRisk`, but only the `storm` topic actually returns a blocking code (`LIGHTNING_WINDOW`). The tool description and `information-programs.md` say storm/heat/frost signals are consumed by the work-order gate; heat never changes a decision (F4).
- The `signalRef` branch of `get_advice` echoes `value` and `errorBand`, which is consistent with settlement reads.

## Evidence

- Source-verified chains: `finance-system.ts#createFinanceSystem` → `advanceAdviceNight`; `marketsToolSellSpot` → `adviceSalePriceMultiplier`; `registry-work-orders` → `adviceSaleDecision` / `activeAdviceReads`.
