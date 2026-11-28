# Stage 5 — Reputation (elevator-matrix farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Sale/default/delivery-miss effects reach buyer standing, price and terms, and a missed window changes later settlement through live settlement calls (V30-01 fixed).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_market_standing` (`*`) | `market-channels.ts:311` | source-verified |
| `get_reputation` (`*`) | `community.ts` | source-verified |
| Standing effects | `reputation.ts#recordSaleReputation:245` / `#getReputationScore:152` | source-verified |
| Price/terms in settlement | `logistics.ts:1662-1665`; `market-sale-paths.ts#settledLotPriceCents:205` | source-verified |
| Miss penalty | `market-system.ts#deliveryMissPenaltyCents:729` | source-verified |

## Complete trace

- **Public tool/action & schema:** two read tools, `phase:'*'`.
- **Registration & availability:** `market-channels.ts`/`community.ts`; no phase lock.
- **Handler:** read standing/reputation; no mutation.
- **Engine mutation:** sales/misses call `recordSaleReputation` and update buyer standing.
- **Scheduler/Night caller:** Night delivery-miss handling updates standing (stage 6).
- **Persisted state/invariants:** standing persists across ticks/year.
- **Observation/alert:** standing disclosed by read tools.
- **Ledger/NAV settlement:** standing multiplier reaches posted price via `applyReputationTermsToSettlement` (V30-01 fixed).
- **Exact source symbols:** `reputation.ts#recordSaleReputation/#getReputationScore`, `logistics.ts:1662`, `market-system.ts#deliveryMissPenaltyCents`.

**No finding.** The prior dead-helper gap is resolved; reputation is live in settlement.
