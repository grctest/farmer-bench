# Stage 6 — Settlement (combine-settings farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Loss-adjusted yield, test weight/grade, cracked-grain report, lot quantity/value, fuel/wear/repair ledger and NAV are source-supported; every sale outlet consumes the same persisted lot truth.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Lot creation / completion | `harvest.ts#harvestToInventory:547`; `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Double-count guard | `machinery-system.ts:1277`; `crop-completion.ts:2217` | source-verified |
| Sale parity | `market-sale-paths.ts#settledLotPriceCents`; `lender.ts#lienSaleGuard` | source-verified |
| Scoring | `scoring.ts#computeNav/#scoreFarmRun` | source-verified |

## Complete trace

- **Public tool/action & schema:** sale tools (`settle_elevator`, `sell_spot`, specialty/direct) share lot truth and caller-price guards.
- **Registration & availability:** logistics/markets registries; gated by lot/lien.
- **Handler:** cracked grain and header/rock consequences posted via lot value and dockage.
- **Engine mutation:** inventory lots created once; ledger entries posted once.
- **Scheduler/Night caller:** Night machinery pass skips flagged lots (V32-02).
- **Persisted state/invariants:** unique lot/work-order IDs; `assertStateInvariants` checks quantities.
- **Observation/alert:** cracked-grain report in observations/ticket.
- **Ledger/NAV settlement:** one posting per lot; NAV consumes persisted cash/inventory.
- **Exact source symbols:** `harvest.ts#harvestToInventory`, `crop-completion.ts#applyCropWorkOrderCompletion`, `market-sale-paths.ts#settledLotPriceCents`.

**No finding.** Consequences reach cash, not only observations.
