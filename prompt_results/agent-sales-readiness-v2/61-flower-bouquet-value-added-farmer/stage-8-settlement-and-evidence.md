# Stage 8 — Settlement and evidence

Intent: a fixed-seed 365-day year must show real cash/receivable/NAV/standing from a finished-flower sale (`lat.md/validity-evidence#Baselines`, `lat.md/validity#Exploits, metamorphic, and counterfactual`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` and `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`, five attempts each. **Fixed seed:** 1. **Observed ledger delta:** none observable — every attempt aborted with injected `EIO` on a CLI command module (`run.ts`, `archive-run.ts`, `timeline.ts`, `report.ts`), before any dispatcher call. No cash/NAV number is fabricated.

**Source symbols inspected:** `sellSpotLot` (cash posting reached from `markets.ts:181`), `recordBuyerSale` (`markets.ts:192`), `accountBalanceCents` (`markets.ts:204`), `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`), `proxyLens` (`:1453-1456`), `FLOWER_SALES_LENSES` (`:1464-1521`).

- Code path is real: `sellSpotLot` posts revenue and debits inventory; `recordBuyerSale` updates buyer standing; `finance.cashCents` is recomputed from the ledger cash account (`:198-206`). A finished-lot sale therefore moves cash and inventory in code.
- Evidence is **proxy-only**: the registered lens for this prompt is `proxyLens(marketLens('61-flower-bouquet-value-added-farmer', 'bouquet value-added quote (priced proxy)', 640, 300))` (`lifecycle-drivers-environmental.ts:1481-1488`). `proxyLens` is explicitly documented as marking "a mechanic [that] is advisory-only and whose seam is a priced proxy" (`:1453-1456`).
- `lat.md/flowers#Validation and evidence` states the reference publishes 120 lenses including seven flower buyer proxy lenses matching `sales-prompts/59-65`; no committed artifact shows a bouquet lot settling through `sell_product`.
- Root `README.md` describes `scripted_farm_year` as a partial regression driver, not an AI evaluation, and the published baseline contains no value-added scenario.

**Verdict:** `works` in engine code, `advisory-only` as published evidence. This is the principal blocker to claiming end-to-end agentic readiness (F-05, High).

**Findings:** F-05.
