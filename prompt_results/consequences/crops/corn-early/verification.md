# Verification — corn_early

This file records what was verified by reading source, what arithmetic follows
from it, and what was **not** re-probed. No tests, lint, typecheck, `lat check`,
full check chain, providers or dispatcher probes were run. No probe was
authorized.

## Method and run identity

- Audit identity: seed 1, ruleset standard, observability full, livestock detail
  herd, perturbation baseline, difficulty standard, stance pragmatist, 365-day
  horizon (730 for rollover claims; `realism_v1` microclimate where frost-pocket
  claims are made).
- Evidence base: current `src/farmbench/**`, `lat.md/**` (non-test), root
  `README.md`, `CHANGELOG.md`.
- Prior reports in this folder: read as historical leads only; each prior
  finding was re-checked against current source (see
  `findings-and-fixes.md#Resolved since prior audit`).

## Source-derived arithmetic checks

| Check | Inputs | Result |
|---|---|---|
| Frost kill asymmetry | `FROST_CROP_HARDINESS_C`: `corn_early` 2 °C, `corn` absent → default 0 °C (`weather.ts#DEFAULT_FROST_HARDINESS_C`); `frostKillFactor` slope 2.2 for tender tissue | At −1 °C: `corn_early` factor `max(0, 1 − 3/2.2) = 0` → killed; `corn` factor `1 − 1/2.2 = 0.545` → survives. Finding F1. |
| Planting frost gate asymmetry | `frostPlantingGate` returns ungated when the crop is not in `FROST_TENDER_CROPS` | `corn_early` is gated; `corn` is not gated at all. Finding F1. |
| Thermal escape | 1,250 GDD (catalog) and 1,150 (95RM SKU) vs 1,425 GDD; `CALIBRATED_DAILY_GDD` 12 | Projected maturity at 12 GDD/day: 104 days vs 119 days (≈15 days earlier); the SKU projects 96 days (≈23 days earlier). The "−8-day" label is the SKU `maturity_offset_days` in `varieties.json`, not the GDD-derived difference. |
| Calibrated vs legacy late penalty | `CALIBRATED_PLANTING_WINDOWS.corn_early` (105–125, 0.005/day 126–140, 0.015/day 141+) vs `PLANTING_SLOPES.corn_early` (optimum 115, 0.004 early / 0.012 late) | Jan day 110: calibrated 1.0, legacy 0.98. Day 130: calibrated 0.975, legacy 0.82. Day 145: calibrated 0.85, legacy 0.64. The zoned path uses the legacy column (`plantZone`). Finding F2. |
| Final-planting window | RMA `finalPlantingDay` 155 (`calibrated-finance.ts`) vs catalog planting window end May 25 (Jan day 145) | Days 146–155 are outside the catalog window but still insured; after 155 the whole-field path applies 0.7. Finding F3. |
| Yield ceiling trade-off | 195 vs 220 bu/ac | 88.6% of the full-season catalog ceiling (−11.4%). With the 0.96 SKU factor: 187.2 bu/ac (−14.9% vs 220). |
| Seed premium | 33,500 seeds/ac × 1¢/seed = 335¢/ac; −4% | 321.6¢/ac; a 536¢ saving on 40 acres before early-order discounts. Small relative to the ceiling gap. |
| IP identity | `isCornEarlyVariety(record.variety)` and `offTypeToleranceMet` | A `corn_early` variety is blocked from `ip_corn` unless the persisted off-type sample is ≤2%. |

## Alias call-site inventory

Each alias was checked at a live call site, not just in the catalog.

| Alias | Call site | Live consequence? |
|---|---|---|
| `grainHandlingCropIdFor('corn_early') → 'corn'` | `drying.ts#clearWetClockIfDry`, `#mycotoxinRiskContextForLot`; elevator, logistics, harvest | Yes, by design (shared handling profile) |
| `waterStressCropIdFor('corn_early') → 'corn'` | `agronomy.ts` Ky stage selection | Yes, by design (shared Ky) |
| `marketCrop('corn_early') → 'corn'` | `markets.ts#spotQuoteForLot`, `sellSpotLot`, elevator and scripted driver | Yes (one corn market price) |
| `floweringHeatGroup('corn_early') → corn` | `agronomy.ts` kill/heat gate, `observe-alerts.ts` | Yes |
| `calibratedPlantingCropForCrop('corn_early') → 'corn_early'` | `work-order-planning.ts#plantingWindowsForCrop`, `crop-completion.ts#applyPlantCompletion` | Yes on whole-field; **not** in `plantZone` (F2) |
| `plantZone` timing slope | `crop-zones.ts` lines 493–499 | Uses `PLANTING_SLOPES`, not the calibrated table (F2) |
| `specialty-contracts` seed SKU `seed-corn_early → seed-corn` | `isApprovedSeedSku` | Yes; the hybrid still fails the ip_corn identity gate unless sampled |
| `postharvest.ts corn_early → corn` | processing line profile lookup | Yes, by design |

## Replay and once-only assertions (source-verified)

- A plant order charges seed once via the `seedSettled` marker; a replay of the
  same completion sees the marker.
- Zone commit bits make `commitZone` idempotent; a replayed zone completion is a
  strict no-op returning the identical state reference.
- Elevator settlement persists `elevatorSettlementTicketId`; a retry with the
  same lot or receipt is refused before any ledger write.
- Haul completion uses `L-<order.id>-ELEV` and `hasHaulReceipt` as its
  idempotency key.
- Dryer batches post fuel and fee behind `dryerBatchOnceKey` /
  `dryerBatchFeeOnceKey`.
- `sellSpotLot` consumes inventory pro-rata and posts one balanced cash and
  `crop_sales` entry; a second sale cannot exceed the unreserved lot.
- Terminal settlement posts payouts only on the forced-liquidation basis
  (`season/attempt.ts#terminalSettlementPosting`).

## Year-boundary assertions (day 365 → 730)

Expected and supported by source:

- `clock.yearIndex + 1`, day 1, phase morning (`clock.ts#advancePhase`); no state
  rebuild.
- A failed stand stays failed until terminated/replanted; an unharvested mature
  stand stays on the field and keeps its growing NAV mark; compaction, weed
  seedbank, lot condition, debt, receivables and obligations persist.
- Rotation pressure reads a four-season history window, so it decays only by
  window expiry, not by a reset.
- An unharvested hybrid is **not** converted into a phantom grain or straw lot:
  no lot is minted without a harvest completion.

Expected but **not** supported:

- No `unharvested` marker or alert for `corn_early` (F7).
- No harvest summary for a zoned harvest (F10).
- No continuous-corn penalty on the zoned harvest (F8).

## Explicit non-re-probed statements

- **Runtime-probed: none.** No fixed-seed public-dispatcher probe was authorized
  or run.
- No `bun test`, no lint, no typecheck, no `lat check`, no full check chain, no
  provider or model calls.
- Opening NAV, seeded weather, and the actual 365/730-day hashes are not
  re-derived to numbers; the behavioral verdicts are source-derived and could
  differ at runtime.
- Numeric magnitudes quoted from `lat.md` or the catalog (55% disease rating,
  −4% premium, −8-day offset, 195/220 ceilings) are metadata/provisional values,
  not calibrated outcomes.

## Residual uncertainty

The strongest source-level conclusions are the path-parity gaps in
`crop-zone-commit.ts`/`crop-zones.ts` (F2–F5, F8, F10), the hardiness inversion
(F1), and the two missing table rows (F6, F7). A minimal authorized probe that
plants and harvests the hybrid once on the opening field at seed 1, once at
seeds 2–3, and once over a 730-day horizon would settle the runtime half; it was
not run here.
