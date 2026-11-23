# Stage 8 — Settlement and evidence

The agent wants proof that a fixed-seed 365-day year lands forage/seed/byproduct value in cash, receivables, NAV or buyer standing. The committed reference year is profitable, but it is a **grain + livestock-product script** that never calls `sell_forage` or `manage_forage`, so the narrow value flow this persona depends on is entirely unmeasured. No published artifact or driver demonstrates the forage/seed/byproduct loop end-to-end.

## What works

- `docs/reference/scripted-year-baseline.json:1-45` is a real committed artifact: 365-day, `allFields:true`, seeds 1/2/3 all `outcome:completed` and `profitable:true` with profit 240,167 / 1,400,425 / 1,761,889 cents and one harvested crop lot each. It is reproducible evidence under `bun run reference:year` / `scripts/check-reference-year.ts`. [[lat.md/validity-evidence#Baselines]]
- The engine has the machinery for real settlement into cash and NAV: `sellSpotLot` posts cash (`engine/markets.ts:427-494`), `computeDetailedNav` / `zone-observability.ts:260` counts inventory book value, and `sellLivestockProduct` mutates `counterpartyStanding` on rejection (`registry-livestock-sales.ts:347-373`).
- The four-phase/365-day clock is 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), and forage work orders/test results are resolved by live nightly systems (`labor-system.ts:549`). [[lat.md/simulation#Phase clock]] [[lat.md/simulation#Tick ordering]]

## What is broken or missing for an AI agent

- **The reference year never exercises the forage sale.** `src/farmbench/runner/scripted.ts` calls `sell_spot` (`:604`) and `sell_product` (`:623`) but grep finds **no** `sell_forage` or `manage_forage` invocation. The profitable baseline therefore validates grain drying/delivery and livestock products, not hay RFV, seed or byproducts. [[lat.md/runner-scripts]]
- **No forage/seed/byproduct scenario or driver exists** in the lifecycle-driver set that publishes a score band for this strategy; the persona's entire value flow has no counterfactual or golden coverage. [[lat.md/validity#Calibration and performance]]
- Because RFV never reaches cash (F-01/F-02), even a perfect forage year would leave settled revenue flat and NAV moved only by the test's book revaluation — so there is nothing for a fixed-seed probe to prove about RFV-driven value flow until the earlier fixes land.
- Probe reproducibility is itself a limitation: `bun` is not on `PATH`, and the brief records `EIO reading .../src/farmbench/core/rng.ts` on many `src/**` files. This pass succeeded via `./node_modules/.bin/bun` with `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe`, but a fresh run may hit EIO. No probe result was fabricated; all figures above are the raw observed output.

## How to fix

- Add a `forage_byproduct` lifecycle/driver scenario that schedules mow/rake/bale, tests a lot, waits past turnaround, calls `sell_forage`, and publishes its score band in `docs/reference/` — then assert RFV-adjusted revenue beats a flat-price control on seed 1. [[lat.md/validity-evidence#Baselines]]
- Extend `scripts/check-reference-year.ts` (or a sibling) to verify the forage sale's cash posting and RFV reconciliation, not only grain NAV/harvest counts.
- Document the probe command with the absolute bun path so the audit is reproducible despite the 9p mount's intermittent EIO.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json:1-45`; `scripted.ts:604,623` (no `sell_forage`); `engine/markets.ts:427-494`; `zone-observability.ts:260`; `registry-livestock-sales.ts:347-373`; `clock.ts#PHASE_WINDOWS`; `calendar.ts#TICKS_PER_CROP_YEAR`; `labor-system.ts:549`. Probe (seed 1) executed via `./node_modules/.bin/bun`: registration, RFV-flat price, caller-price rejection, and seed/byproduct rejections as reported in Stages 3–7. Probe unavailability/reproducibility recorded as F-09 (Info). [[lat.md/agent-readiness]]
