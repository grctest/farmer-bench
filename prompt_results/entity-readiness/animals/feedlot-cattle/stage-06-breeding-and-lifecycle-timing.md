# Stage 6 — Breeding and lifecycle timing

Verdict: works. Evidence: source-verified.

`cattlePhaseForAgeDays:129-136` assigns starter ≤90 d, grower ≤365 d, finisher >365 d; `cattlePhaseGainFactor:138-146` returns 1.0 for a matched phase and 0.8/0.6 for one/two-step gaps, consumed at `livestock-husbandry.ts:356` and `tools/livestock/registry-livestock.ts:576` — the stale "dormant constant" finding is fixed. Growth: 380 kg placement (`FEEDLOT_PURCHASE_WEIGHT_KG:45`), 650 kg market at 180 d, peak gain 1.5 kg/day, FCR 6, mortality 0.0002/day (`livestock-growth.ts:63-74`; calibrated `beef_feedlot` baseline `calibrated-livestock.ts:52-57`).

Selling early forfeits carcass weight; holding past market burns feed at FCR 6. The 180-day finish fits the 365-day horizon and a second pen can reuse the placement path.
