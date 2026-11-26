# Stage 09 — Profit, invariants and repeatability — manure lagoon

Gate classification: **Invariants Partial (F-07, F-10); Economics source-derived only**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 0.8¢/kg capacity cost, 18,000¢ overflow fine | `manure-storage.ts:208-214`, `:41`, `:384-390` |
| source-verified: catalog manure 2¢/kg | `catalog/data/products/livestock.json` |
| source-verified: no NAV bucket | `scoring.ts#navCore:722-743` (grep: no manure terms) |
| source-verified: hardcoded invariant caps | `state/invariants-extra.ts:1067-1099` |
| source-verified: construction review fee 25,000¢ at 1,000 AU | `compliance.ts:508-511` |
| committed-artifact: reference profitability seed-specific | `README.md:3-5` |

## Full implementation trace

Public tool/action: full loop via `manage_manure`, `apply_manure`, `file_report`, `sell_bulk_lot`.

Schema/registration: single entries; no placeholders.

Availability: cash and M/A/E gates.

Handler → engine mutation: registration expense, nightly fines, sale cash, amendment cost, MMP/review fees.

Scheduler/Night: all four manure/waste Night systems active.

Observation/alert: partial (stage 07).

Ledger/NAV/settlement: balanced postings; no facility asset or pending-fine liability in NAV.

Invariants: `assertStateInvariants` after every tick; mass balance not invariant-checked.

Evidence class: source-verified arithmetic; no runtime probe.

## Economics (source-derived, not runtime)

100,000 kg of lagoon capacity costs 100,000 × 0.8 = **80,000¢** and leaves NAV unchanged except for the cash outflow. One over-capacity night costs 18,000¢ (largest band). A 10,000 kg catalog sale grosses 20,000¢ less freight, but the lot re-sale path can double that credit (F-02) — a mint, not profit. No fixed-seed lagoon-specific margin was measured; generic reference-year profitability cannot establish entity profitability.

## Conclusion

Durable cash/state postings with partial observation; second-season repeatability is capped by never-reset haul records and economics are structurally cash-negative at registration.
