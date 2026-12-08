# Consequence audit — pumpkin

Scope: the `pumpkin` stand, its pollination seam, produce holding and the specialty/direct outlets.
Runtime behaviour was **not re-probed**.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon 365 days (730 for year-boundary claims), `realism_v1` for zone/grid frost
or humidity seams. Evidence: **source-verified**, **committed-artifact**, **historical** (leads only).
No **runtime-probed** claims.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** Technical: frost injury, pollination
requirement and produce handling are wired. Economic: the 25,000 lb/ac lot at 4¢/lb cannot be
asserted without a dispatcher probe.

Enhancement pass: 3 findings re-verified - 2 confirmed, 0 corrected, 1 invalidated (PK2: produce
lots never receive a wet-holding clock), 2 new (NEW-01: the unharvested marker is unreachable;
NEW-02: harvest books the 0.8 fallback while sale is hard-gated without a contract). No runtime
re-probe.

## Key source-verified anchors

- Catalog `src/farmbench/catalog/data/crops/pumpkin.json`: GDD 10/32/1100, plant May 10–Jun 10
  (opt May 15–30), hand-pick Oct 1–20, 25,000 lb/ac, 4¢/lb, 1.5 lb/ac seed, N ref 100,
  `pollination_dependent`, water peak `fruit set`, pollination `strong`.
- Frost injury: `pumpkinFrostInjuryPct` (`src/farmbench/engine/crop-quality.ts:2122`, 4 pts per
  sub-−1 °C night, cap 40) and `pumpkinFrostGradeCeiling` (`:2132`); consumed at
  `crop-quality.ts:1072`, `crop-completion-harvest.ts:684`, `observe-alerts.ts:1422`.
- Pollination: `CROP_POLLINATION.pumpkin = [1, strong]` (`src/farmbench/engine/bees.ts:627`).
- Handling: `produce` profile, safe temperature 10–13 °C, RH 70–75%, **no** safe-storage moisture
  (`src/farmbench/catalog/data/grain-handling.json:248`).
- No calibrated drought entry: pumpkin is absent from `WATER_STRESS_KY`
  (`src/farmbench/engine/yield.ts:195`), and `waterStressCropIdFor('pumpkin')` returns `undefined`
  (`yield.ts:222`).
- Settlement: `settledLotPriceCents` (`market-sale-paths.ts:474`), `buildSettlementTicket`
  (`elevator.ts:916`).

## Technical vs economic

- Technical: **supported** for frost/pollination; **partial** for drought and produce holding.
- Economic: **plausible, not re-probed**.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
