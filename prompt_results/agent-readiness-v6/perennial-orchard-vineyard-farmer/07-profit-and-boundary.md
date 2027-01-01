# 07 — Profit and boundary

**Audit context:** seed 1 (declared), standard ruleset, standard opening (field `F-001`, 40 ac, cash 10,000,000c, line 5,000,000c), 365-day horizon. Runtime not re-probed.

## Scope

Reconcile establishment/care/harvest/sale/exit costs and both NAV bases through day 365. Prove any bearing-age impossibility arithmetically; do not claim dispatcher success from source alone and do not change the horizon.

## Boundary proof (source arithmetic)

- `PERENNIAL_RUN_HORIZON_YEARS = ceil(DAYS_PER_CROP_YEAR / 365) = 1` (`engine/perennial-blocks.ts`).
- Opening clock is `{ yearIndex: 0, day: 1, phase: 'morning' }` (`engine/clock.ts:81`); a 365-day attempt ends before any year rollover.
- A block established in year 0 has `age = yearIndex − establishedYearIndex + 1 = 1` for the whole run.
- `harvestBlock` rejects `age < profile.bearingAgeYears` with `NOT_BEARING`:
  - apple (4), grape (3), peach (3), cherry (5) → **never bearing inside the horizon** (first bearing year index 3/2/2/4 = days 731–1461). This is the open **F-01** finding (deliberately documented long-payback design; not fixed by moving the horizon).
  - strawberry (1) → bearing age met on day 1; harvest admitted from day 2.
- Pre-commitment disclosure agrees: `get_perennial_profiles.noMonetizationPath = bearingAgeYears > 1`; `perennialBlockView.paybackBeyondHorizon` and `perennialPaybackAlerts` fire for the four long profiles. **Caveat (F-05)**: profiles report `yearsToBearing = bearingAgeYears` while status/view report `bearingAgeYears − ageYears`, overstating remaining years by 1.

## Financial reconciliation (40-acre block, source arithmetic)

| Line | Apple | Grape | Peach | Cherry | Strawberry (open_center) | Strawberry (`spur_pruned`) |
|---|---|---|---|---|---|---|
| Establishment (40 ac, cost factor) | 72,000,000 | 88,000,000 | 60,000,000 | 80,000,000 | 24,000,000 | 22,080,000 |
| Care (40 ac, only if performed) | prune 960,000 / thin 1,280,000 | prune 1,120,000 / thin 1,040,000 | prune 880,000 / thin 1,200,000 | prune 1,040,000 / thin 1,120,000 | prune 480,000 / thin 720,000 | prune 480,000 / thin 720,000 |
| Harvest revenue in horizon | 0 (`NOT_BEARING`) | 0 | 0 | 0 | ~27.4M–28.2M | ~26.3M–27.1M |
| Same-year harvest → salvage | n/a | n/a | n/a | n/a | 0 (charge = carried salvage) | 0 |
| Standalone 365-day result (no care) | **−4,320,000** (6% wear) | **−5,280,000** | **−3,600,000** | **−4,800,000** | **≈ +2.9M to +3.8M** (pruned) | **≈ +4.2M** (pruned) |

- Wear: `structuresWearNight` subtracts 0.5 condition on each day divisible by 30 (12 times/year) → 94% of basis at day 360; `removeBlock` returns `floor(basis × 94%)` (removal is the only recovery, subject to the same-year harvest charge).
- `get_perennial_status` reports `costVsRealizableValue = realizable − salvage` (mislabeled, F-09) and `realizableValueMinusEstablishmentCostCents = gross realizable − establishment` (gross, before the 50% provisional haircut, quality factor and training yield factor).
- **Both NAV bases**: holding NAV = cash + structures (block at `resaleValueCents` or full basis minus condition write-down); forced NAV applies `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` to structures (`scoring.ts:1166`), so a block’s forced-liquidation mark is half the holding structure mark. `PERENNIAL-<field>` is in the `structures` bucket only — no duplicate `perennial` crop NAV (blocks are not `CropStand`s; `perennialStandValueCents` serves `CropStand.valuation.kind === 'perennial'`, i.e. alfalfa).
- **Funding reality (F-02)**: the standard opening has 15,000,000c available (cash 10M + line 5M) against a minimum 22,080,000c block (strawberry, spur_pruned). The agent must liquidate the opening fleet (catalog anchors sum 17,800,000c; realistic resale applies `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` plus depreciation) to reach a strawberry block. Without that, every establishment attempt is `INSUFFICIENT_FUNDS`.
- `profit` cannot be claimed for the long payback profiles: the horizon is 1 crop year and the design explicitly documents the dead end instead of shortening the bearing ages.

## Status

- Technical support: **pass** (all 7 stage traces wired; runtime not probed)
- Economic viability: **negative for apple/grape/peach/cherry in one season (impossible by design); strawberry positive on source arithmetic but blocked by opening liquidity unless the fleet is liquidated**
- Overall verdict: **Partially functional** (source-verified, runtime not re-probed)
- Open issues: F-01, F-02, F-05, F-09, F-12.

## Post-remediation status (2026-12-31)

F-01, F-02, F-05, F-09 and F-12 are implemented and verified. The persona is reachable within the 365-day run via a partial-area strawberry block (10 acres = 5,520,000c establishment, harvest on day 2 and sale at recorded book value); the long-payback orchard boundary is preserved by design, disclosed before commitment, and reachable through a multi-year `runConfig.runHorizonDays`. Overall verdict: **Fully functional**.
