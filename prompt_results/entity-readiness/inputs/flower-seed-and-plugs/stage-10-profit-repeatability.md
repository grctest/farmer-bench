# Stage 10 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year through SKU price, deposit, delivery, seed expense,
planting and the resulting bunch yield; repeat a second season to prove lot identity,
inventory and expense persistence. Report technical support and economic viability
separately and keep the bunch basis distinct from bushels.

## Audit context

- Fixed seed proposed: `flower-plugs-audit-2026`
- Ruleset: `standard`
- Opening scenario: canonical opening (`createOpening`; two zones per field)
- Horizon: 365-day crop year (two seasons)

**Runtime status: not re-probed.** The prompt permits a minimal fixed-seed dispatcher probe
only with explicit operator authorization; none was given. Everything below is
**source-verified arithmetic** and **committed-artifact** inspection, not a claim that a
run succeeds.

## Economic reconciliation (source-derived, per acre)

| Line | cut_flowers | sunflower_flowers |
|---|---|---|
| Seed rate | 45,000 seeds/ac | 18,000 seeds/ac |
| SKU price | 8 c/seed (`seed-cut_flowers`) | 12 c/seed (`seed-sunflower_flowers`) |
| List seed cost | 360,000 c | 216,000 c |
| Bulk tier (≥50 units, 10%) | 324,000 c | 194,400 c |
| Typical final stand | 0.82 → 36,900 | 0.86 → 15,480 |
| Yield ceiling | 12,000 bunch/ac | 5,400 bunch/ac |
| Base price | 650 c/bunch | 900 c/bunch |
| Gross revenue | 7,800,000 c/ac | 4,860,000 c/ac |
| Seed share | 4.6% (list) / 4.2% (bulk) | 4.4% / 4.0% |
| Cuts per year | 4 | 3 |
| Per-cut yield | 3,000 bunch/ac | 1,800 bunch/ac |
| Seed cost per cut | 81,000 c (bulk) | 64,800 c (bulk) |

Plug comparison (not plantable today): `plug-cut_flowers` at 45 c/cell implies 738 trays
(36,900 cells) ≈ **1,660,500 c/ac**, i.e. ~4.6× the seed SKU; `plug-sunflower_flowers` at
60 c/cell implies 310 trays ≈ **930,000 c/ac**. These figures are arithmetic only and are
not an endorsement of the provisional plug price.

All flower yields are `bunch/ac`; the oilseed `sunflower` crop is percent/lb and is never
added to the flower gross (verified `isFlowerCropId('sunflower') === false` and unit-gated
`grossRevenueCentsPerAcre`).

## Invariant and durability check

| Invariant | Result | Evidence |
|---|---|---|
| Plant work order seed fields validated | PASS | `assertStateInvariants` (`invariants.ts` ~line 1099) requires `seedUnits > 0` and `0 < populationFactor ≤ 1` |
| Seed consumption recorded idempotently | PASS | `extendedSystems.inputMarketSeedConsumption.workOrderIds`; `ALREADY_CONSUMED` replay |
| Seed consumption consistent with inventory | **FAIL** | no invariant checks that a consumed `workOrderId` corresponds to a real lot/lot value, or that the outstanding seed quantity equals to ordered minus consumed |
| Flower stand persists `targetPlantsPerAcre` | **FAIL on zoned path** | FLW-02: stand has no target in default zoned mode |
| Seed expense posted once across tick | PASS | `seedSettled` + `ALREADY_CONSUMED`; scheduler re-checks `planting.seedSettled !== true` |
| Seed lot identity across year boundary | PARTIAL | inventory lots are not expired by age (no stale-lot invariant); `germinationPct` and `harvestYear` persist, `germTestYearIndex/Day` are read for a 365-day warning only |
| NAV / scoring consume ledger | PASS | ledger postings flow to cash/NAV/scoring generically (`ledger.ts`, `scoring.ts`); no flower-specific test |

## Repeatability trace

1. Season 1: order `seed-cut_flowers` → prepaid/cash → morning delivery → inventory lot
   `L-PO-…` with crop identity → plant order consumes the lot and posts one seed debit →
   stand with flowerCutting plan → 4 cuts → bunch lots → florist_direct settlement.
2. Season boundary: `advanceFieldCrop` resets `flowerCutting` at day 365 for the next year
   (`crop-completion.ts`/`phenology.ts`); inventory lots persist across the year boundary.
3. Season 2: ordering again produces a new `PO`/`L-` id; existing lots remain; the
   `inputMarketSeedConsumption` list keeps season-1 work order ids so a replay cannot
   re-consume.
4. Failure risk for repeatability: because the zoned default drops `targetPlantsPerAcre`,
   the season-2 stand has the same missing population baseline; and any consumed-but-not-
   recorded lot would not be caught by an invariant.

## Findings

- **FLW-02** (High) — repeatability of the flower population baseline fails on the default
  zoned path.
- **FLW-09** (Medium) — no state invariant reconciles seed inventory with work-order
  consumption or asserts a flower stand population target.
- **FLW-17** (Info) — economic viability is provisional: the flower catalog provenance is
  `estimate`/`low` for every field and no fixed-seed run was executed, so the bunch price,
  yield ceiling and seed price are not calibrated quotes.

## Fixes

- Add an invariant in `src/farmbench/engine/state/invariants.ts#assertStateInvariants`:
  every id in `inputMarketSeedConsumption.workOrderIds` has a corresponding work order and
  the sum of consumed seed value is not greater than the initial lot value; every flower
  stand created on a zone carries `targetPlantsPerAcre`.
- Add a `seedInventoryConsistency` check to `invariants-extra.ts`.
- Regenerate/calibrate flower catalog provenance after a fixed-seed run (out of scope for
  this audit).

## Regression scenarios

- Positive: a fixed-seed 365-day run (when authorized) orders, delivers, plants, harvests a
  bunch lot and settles through `florist_direct`, with one seed debit and a positive cash
  delta; a second season repeats without duplicating lots.
- Negative: a corrupted state with a consumed work-order id but no matching lot must fail
  `assertStateInvariants` rather than silently pass.

## Status

- Evidence class: **source-verified** (catalog arithmetic and invariants) and
  **committed-artifact** (test presence); **runtime not probed**
- Outcome: **Technical: partial. Economic: not validated.**
