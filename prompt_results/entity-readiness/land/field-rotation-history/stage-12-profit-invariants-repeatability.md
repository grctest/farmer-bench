# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verified at runtime; source arithmetic only.** No fixed-seed 365-day or second-season dispatcher run was executed (no-probe rule). Technical support is **partial** (see FH-01..FH-12); economic viability is **not established**.

## Persona parameters (recorded, not executed)

- Seed: `field-rotation-audit-2026`
- Ruleset: `standard`
- Opening scenario: `standard`
- Horizon: 365 days; second season to 730 days for the four-season persistence check
- Field: `home_place_40` (40 ac, B soil, starting lease; opening zones present, opening history empty)

## Source-derived rotation arithmetic (not a runtime claim)

| Season on the field | Planting penalty (`rotationAcceptance`) | Management quality (zoned, current source) | Continuous-corn yield factor | Notes |
|---|---|---|---|---|
| Corn year 1 (empty history) | factor 1 | 1 | 1 | — |
| Corn year 2 (history `[corn]`) | `yearsSince=1` (corn interval 1) → interval 0; consecutive 1 → 0.04 → 0.96 | `refined = 0.97` × `zone acceptance = 0.96` ≈ 0.93 (double, FH-01) | **0.95 expected, not applied on zoned fields** (FH-02) | Whole-field path would apply 0.95 |
| Corn year 3 (history `[corn,corn]`) | consecutive 2 → 0.08 → 0.92; refined 0.94 | ≈ 0.94 × 0.92 ≈ 0.865 | **0.90 expected, not applied** | — |
| Corn year 4 (history `[corn,corn,corn]`) | consecutive 3 → 0.12 → 0.88; refined 0.91 × 0.98 | ≈ 0.91 × 0.98 × 0.88 ≈ 0.785 | **0.85 expected, not applied** | — |
| Corn year 5 (4 rows capped; `[corn,corn,corn,corn]`) | consecutive 4 capped at 0.15 → factor 0.85; refined 0.88 × 0.98 | ≈ 0.88 × 0.98 × 0.85 ≈ 0.733 | **0.85 expected, not applied** | 5th season drops the oldest row; the store stays 4 |

Legume credit example (year 2 soybean after corn, followed by corn year 3): harvesting soybean banks `nitrogen_credit_lb_ac` lb/ac (catalog value ≤ 40 for soybean) × 1.12085 kg/ha into `soil.nitrogenKgHa` (split half nitrate/ammonium), and the following quality-eligible crop receives the ×1.02 predecessor factor. Cover termination credits catalog N × biomass fraction; alfalfa fixes N daily via `crop-nutrients.ts:344`.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| History writes idempotent per crop-year | `crop-completion-harvest.ts:458-478`; `withFieldZoneHistories` dedup (`field-history.ts:632-639`) | source-verified |
| Four-season cap persists | `withFieldHistory` / `mergeFieldZoneHistoriesToField` / `withFieldZoneHistories` all slice(-4) | source-verified |
| Penalty reaches next stand (whole field) | `plantingRotationQuality` → `seedQuality`; `harvestedYield` continuous-corn factor | source-verified |
| Penalty reaches next stand (zoned) | seed quality via `plantingRotationQuality`; management quality doubled; continuous-corn yield missing | source-verified (defects) |
| Invariants survive tick | `assertStateInvariants` at `scheduler/index.ts:1601`, `dispatcher.ts:1660` | source-verified |
| NAV settlement | land NAV from `computeNav`; soil-quality bucket included; no double-post | source-verified |
| Fixed-seed 365-day run | not executed | not re-probed |

## Economic result

**Not established.** Source arithmetic shows the rotation memory changes yield/quality on a repeat crop and adds legume N, so the mechanism is economically consequential in principle. No dispatcher run (agricultural revenue, costs, revenue from harvested lots, NAV) was executed, and generic reference profitability is explicitly not accepted as entity evidence.

## Repeatability notes

- Second-season persistence is structurally guaranteed (arrays in `FarmState`, no reset), and the fifth-season cap is enforced in the writers and invariant.
- Repeatability cannot be asserted end-to-end without a fixed-seed run; FH-12 tracks that gap.
