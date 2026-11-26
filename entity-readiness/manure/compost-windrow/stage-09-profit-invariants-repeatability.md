# Stage 09 — Profit, invariants and repeatability — compost windrow

Gate classification: **Invariants Partial (F-07, F-10); Economics source-derived only**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: zero build/turn cost, 4,200¢/acre apply cost | `manure-storage.ts:621,659`; `soil-amendments.ts:14-23` |
| source-verified: 0.55 finished share | `manure-storage.ts:52`, `:682` |
| source-verified: no NAV bucket for windrows | `scoring.ts#navCore:722-743` |
| source-verified: caps hardcoded 12/12/24 | `state/invariants-extra.ts:1067-1099` |
| source-verified: tick validates | `tick.ts:99-105` |
| committed-artifact: reference profitability seed-specific | `README.md:3-5` |

## Full implementation trace

Public tool/action: full loop via `manage_manure action:pile|turn|apply` plus host facility registration.

Schema/registration: all single, no placeholders.

Availability: host facility, feedstock, cash for amendment.

Handler → engine mutation: build/turn mutate records; apply posts amendment and soil nutrients.

Scheduler/Night: Night cure.

Observation/alert: partial (stage 07).

Ledger/NAV/settlement: one 4,200¢/acre posting; no windrow NAV.

Invariants: shape/caps checked; mass shrink unchecked.

Evidence class: source-verified arithmetic; no runtime probe.

## Economics (source-derived, not runtime)

Building and turning are free (`costCents:0`), so the only direct charge is `applySoilAmendment` at 4,200¢/acre plus an 18 kg N/ha credit. Nutrients from a windrow are computed from 55% of feedstock but use the beef profile regardless of source species. No fixed-seed compost-specific margin or second-windrow season result was measured; generic reference-year profitability does not establish compost profitability.

## Conclusion

Repeatable windrow creation and application exist with durable state, but there is no priced labour, no NAV value for compost in progress, and no evidence of economic viability.
