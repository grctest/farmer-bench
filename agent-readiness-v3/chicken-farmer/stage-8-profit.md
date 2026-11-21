# Stage 8 — Profit

## Intended behavior

`lat.md/scoring#NAV and outcomes` defines dual-basis NAV and terminal outcomes; `lat.md/validity-evidence#Baselines` records that the shipped 365-day reference is reproducibility evidence, not a profitability guarantee, and that no profitability floor is enforced because fixed costs and yields are not calibrated. `lat.md/agent-readiness#Post-v2 remediation pass` lists fixed-cost/yield calibration as still requiring external economic data or a product decision.

## What works now

- A full 365-day layer-only run is mechanically completable: the clock advances through the year (seed-1 probe ended at yearIndex 1, day 1 after 365 iterations), feed/order/collect/sell/processing all settle, and state invariants hold throughout.
- Cash and NAV are real: seed-1 opening cash 10,000,000¢, opening NAV 26,586,000¢. `snapshot(session.run).navCents` reported terminal NAV correctly once the live session run (not the original `run` object) was used.
- No exploit minted money: the cull-cow processor payout, withdrawal bypass, egg→spent-hen relabel, genetics-cap crash and duplicate-notice crash are all closed; the year-end loss is genuine, not an accounting artifact.

## What is broken or missing now

- **CF-15 (still-open): no profitable poultry-only year on seed 1.** Correct, non-exploitative 365-day drivers produced:
  - Unregistered 60-head flock, fed/watered/collected/eggs sold: final cash 4,018,077¢ (Δ −5,981,923¢), terminal NAV 21,535,968¢ (Δ ≈ −5,050,032¢ from opening).
  - Same run with `manage_poultry register` on day 1 and no hatch cycle: final cash 3,574,545¢ (Δ −6,425,455¢), terminal NAV 21,092,249¢.
  - Household draw, rent and upkeep dominate; attrition (60 → ~52 head) reduces egg revenue. The reference driver loses ~50k¢/yr on all seeds and no profitability floor exists.
- **CF-18 (NEW, HIGH) compounds this:** the registered path — exactly the path the docs advertise — is ~443,500¢ worse in cash than the unregistered path because of the 147-day production blackout. A full hatch+rear cycle does recover production (day 152 onward), but 40 % of the scoring horizon is spent with zero egg revenue.
- The 365-day horizon can *contain* a pullet-to-lay cycle (21 + 126 = 147 days < 365), so the problem is economics and the registration trap, not horizon length. Broiler grow-out (63 days) fits easily but broiler sale revenue is likewise far below annual fixed costs.
- Perennial years-to-bearing and fish price/catalog data remain external-data items from the cross-persona remediation; neither affects a poultry-only strategy.

## Exact fixes

- **CF-18 first:** seed a laying batch from existing mature head on registration or fall back to full output when a registered herd has no batches (`src/farmbench/engine/poultry.ts:98-119` / `:375-386`). Re-measure the seed-1 year after this lands.
- **CF-15:** publish a calibrated poultry-only baseline (egg price per dozen, layer-ration cost, replacement/attrition, household and rent allocation for a single-enterprise farm), then either add a defensible profitability floor for the poultry scenario or explicitly document that a poultry-only year cannot clear current fixed costs. Do not patch arbitrary local constants to force a positive NAV.
- Keep an exploit-gate test that a fresh farm cannot gain >1M¢ by processing or selling its starting flock; the current 10-head → 1,500¢ payout already enforces this.
