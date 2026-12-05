# Stage 7 — Low-price direct sale and margin comparison

All claims **source-verified**; runtime not re-probed. Margin comparison is source arithmetic only.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `sell_direct` florist_direct/flower_cull; `settle_specialty_contract`; `settle_florist_demand` | sell_direct order 78 (`market-channels.ts:403`) | Standing block pre-pricing (`427`), capacity (`857-871`), settled price (`1073-1092`) | Sale result price/capacity | Cash posting via `sellSpotLot` | source-verified | Pass |
| Effective (low grade) | Cull outlet `flower_cull` −60% premium, cull-only (`markets.json:118-132`) — MI-06 resolved | florist_direct accepts a/b/c only (`109`) | Grade from persisted lot (`persistedFlowerSaleGrade`); caller price/grade ignored+echoed (`833-843`) | `UNACCEPTED_GRADE` distinguishes cull-on-florist vs cull-channel | One-time consumption | source-verified | Pass |
| Effective (price) | `directPremiumPct` via channel premium scaled by standing (`directSalePriceCents`, `1073-1077`); grade discounts in `settledLotPriceCents` | — | Low-input lots price at florist_c (−22%) or cull (−65%, then −60% channel) — source arithmetic on published discounts | — | Labour 2 min/bunch deducted (`1093+`) | source-verified | Pass |
| Reachable | **sell_direct cooler-exists gate** (`market-channels.ts:681-696`) | — | No-cooler lot (if minted zoned) refused here; specialty/demand paths lack the check (92-F92-03) | Refusal enablingTool `hold_flowers` (wrong) | — | source-verified | Partial (M93-01 downstream) |
| Settled | — | — | Counter per channel/crop/unit/day | — | Revenue memo feeds budget (`flower-enterprise.ts:176-191`) | source-verified | Pass |
| Economical | Saving spray/fert is real (no postings); cost is grade/yield (stage 03) + cooler fixed cost if persona must buy one (400,000¢ + 900¢/day energy base). Baseline comparison requires a run — none performed | — | — | — | — | source arithmetic | **Not verifiable (econ)** |

## Trace

The cheap-sale half of the persona works wherever a lot exists: low grades have a paid cull outlet, prices are state-derived, caller marks ignored. The margin question cannot be answered from source because the dominant terms (realised yield per cut, grade mix under no-input, cooler amortisation over actual bunches) are runtime outcomes on provisional catalogs. What source *does* prove: without a cooler (whole-field), no lot ever reaches this stage.

Findings: M93-01 (downstream), M93-04 (budget).
