# Stage 09 — Profit, invariants and repeatability — manure stockpile

Gate classification: **Invariants Partial (F-07, F-10); Economics source-derived only**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 0.4¢/kg cheapest capacity, 8,000¢ smallest fine | `manure-storage.ts:208-214`, `:41`, `:384-390` |
| source-verified: catalog manure 2¢/kg | `catalog/data/products/livestock.json` |
| source-verified: no NAV bucket | `scoring.ts#navCore:722-743` |
| source-verified: hardcoded caps | `state/invariants-extra.ts:1067-1099` |
| source-verified: tick validates invariants | `tick.ts:99-105` |
| committed-artifact: seed-specific reference profitability | `README.md:3-5` |

## Full implementation trace

Public tool/action: full loop via `manage_manure`, `apply_manure`, `file_report`, `sell_bulk_lot`.

Schema/registration: all single, no placeholders.

Availability: cash + M/A/E gates.

Handler → engine mutation: registration expense, nightly fines, sale cash, amendment cost, MMP/waste fines.

Scheduler/Night: four manure/waste Night systems live.

Observation/alert: partial (stage 07).

Ledger/NAV/settlement: balanced postings; facility absent from NAV.

Invariants: caps enforced; mass balance not invariant-checked.

Evidence class: source-verified arithmetic; no runtime probe.

## Economics (source-derived, not runtime)

100,000 kg of stockpile capacity costs 100,000 × 0.4 = **40,000¢** (cheapest band) with no NAV offset; one over-capacity night costs 8,000¢ (smallest band). A 10,000 kg catalog sale grosses 20,000¢ less freight, but the lot-resale path can double that credit (F-02). No fixed-seed stockpile-specific margin was measured; generic reference-year profitability does not establish entity profitability.

## Conclusion

Cash/state survive a tick; second-season repeatability is capped by never-reset haul records and economics are cash-negative at registration. No runtime success claimed.
