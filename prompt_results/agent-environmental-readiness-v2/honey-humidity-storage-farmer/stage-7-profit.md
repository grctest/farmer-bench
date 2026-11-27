# Stage 7 — Profit (honey-humidity-storage)

**Status: partially working.** Storage quality has auditable NAV and cash channels, but no published fixed-seed season rewards good storage.

## Design intent

Prompt §3.7 asks whether a fixed-seed 365-day year rewards good storage and punishes humid/crystallized honey.

## What works / is consequential

- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown:343-360` books `honeyGradeCents = HONEY_GRADE_BOOK_CENTS × (factor-1)` per colony, so stored grade moves terminal NAV.
- Lot `valueCents` and the sale grade multiplier move cash (`registry-livestock-bees-storage.ts:66-79`; `registry-livestock-sales.ts:316-346,704-710`).
- The environmental driver's `honey_grade` lens (`runner/lifecycle-drivers-environmental.ts:11,66-80`) flips A vs processing to prove NAV sensitivity.

## What is broken / missing

- `docs/reference/scripted-year-baseline.json` seed 1 profit −470,673 cents, one crop lot, no apiary/storage `mechanicScenarios` entry.
- The existing counterfactual changes grade by fiat rather than via storage conditions, so it does not prove that choosing cool/dry storage pays.

## How to fix

Add a storage-quality driver that sets cool/dry vs warm/humid storage through `manage_bees action=storage` and publishes NAV/profit for fixed seeds; keep grade state-derived rather than assigned.
