# Stage 8 — Profit and repeatability

All claims **source-verified** except economics, which is **not verifiable** (no runtime run; provisional prices).

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Settled (revenue) | Sales post cash (stage 07) | — | `flowerEnterpriseBudget`: revenue = ledger `crop_sales` credits on memos ending `: <crop>` (`flower-enterprise.ts:176-191`) | `get_flower_enterprise_budget` (`diversification.ts:564`) | — | source-verified | Partial: memo-pattern coupling |
| Effective (costs) | — | — | Labour in budget = **employed postings only** (`600-609`); owner-cut fallback cash labour (48,000¢/ac/cut) is **excluded** ⇒ margin overstated for owner-operated farms. Cooler cost = build+operating cash credits by memo prefix (`193-213`) | Budget/observation (`646-693`) | Ledger itself is correct; readout is not | source-verified | **Fail (readout)** F92-05 |
| Settled (NAV) | — | — | No dedicated flower bucket in `NavBreakdown` (`scoring.ts:631-759`): bunch lots enter generic `inventory` at `lot.valueCents` (`565-568`), cooler in `structures` (`584-590`). FF-05 still open as observability gap, not double-count (total formula `705-727` adds each bucket once) | `detailedNavSync`/breakdown has no flower line | Forced haircuts inventory .85 / structures .5 (`803-825`) | source-verified | Partial (F92-05) |
| Durable | Across year: inventory/cash persist; cut counter resets (stage 05) | — | Night decay + spoilage continue across year boundary (ordinals absolute) | — | Invariants: flower ledger, graded lots (`invariants-extra` bounds per lat.md/invariants.md:21) | source-verified | Partial (F92-06) |
| Repeatable | Second planting→sale cycle uses identical establishment (stage 02) | — | — | — | — | source-verified | Partial |
| Economical | Source arithmetic only: revenue/cut ≈ per-cut potential (annual ceiling 12,000 bunch/ac ÷4 × factors) × 650¢ ×1.18 × grade factor vs seed 360,000¢/ac once (45,000×8¢) + labour 48,000¢/ac/cut + cooler 400,000¢ + 1,100¢/day. All inputs provisional estimate/low (`cut_flowers.json:53-61`) | — | No fixed-seed 365d run performed (not authorized) | — | Reference driver seeds 1–3 unprofitable is a different persona (**committed-artifact**, README:3) | source arithmetic + committed-artifact | **Not verifiable (econ)** |

## Trace

Cash path is coherent: costs (seed orders, cut labour, cooler build/energy, grading labour/energy, sale labour) and revenues all post to the ledger once; NAV sees cash + lot values + cooler structure. The enterprise *budget readout*, however, omits owner labour, so the persona's own profit lens is biased upward precisely for the solo hand-cut variant. No profitability claim is made.

Findings: F92-05, F92-06.
