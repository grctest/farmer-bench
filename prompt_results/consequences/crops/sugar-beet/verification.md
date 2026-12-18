# Verification — sugar beet

## Evidence identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for rotation and year-boundary
claims), `realism_v1` for zone/frost seams. Canonical `standard` opening, `configId: 'standard'`.

Runtime: **not re-probed.** No tests, lint, typecheck, `lat check`, full checks, live provider or
dispatcher probe was run. No operator authorization for a probe was present, so no probe is
recorded.

## Evidence base read

- `lat.md` settlement-relevant documents: `crops.md`, `crop-operations.md`, `tool-catalog.md`,
  `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `scheduler.md`, `scoring.md`, `land-water.md`
  (cross-links), plus root `README.md` and `CHANGELOG.md`.
- Catalog artifacts: `src/farmbench/catalog/data/crops/sugar_beet.json`,
  `equipment.json`, `grain-handling.json`, `markets/markets.json`, `products/seed.json`.
- Source: the `sugar_beet`/`sugarBeet`/`SUGAR_BEET` set (116 matches across 32 files) plus the
  dispatch, settlement, storage, field-history, scheduling and scoring files named in each gate.

## Source-derived checks

| # | Check | Result | Symbol / evidence |
|---|---|---|---|
| 1 | Catalog identity and windows | Plant Mar 25–Apr 30 (opt Apr 1–20), final planting Jan day 130 = May 10 (run day 71), harvest Sep 20–Nov 15, 1,550 GDD at 4.4/30 °C, 35 t/ac, 4,800 ¢/t, 55,000 seeds/ac, 0.65 stand, N ref 150, `root_crop` | `sugar_beet.json`; `timing-curves.ts#FINAL_PLANTING_DAYS`; `calendar.ts#runDayFromJanDayOfYear` — committed-artifact |
| 2 | Planting gates | Window is a warning; final date applies ×0.7; calibrated late tier 0.008/day from Jan day 111; cold seedbed refuses only at zero predicted quality | `applyPlantCompletion`; `CALIBRATED_PLANTING_WINDOWS.sugar_beet`; `FINAL_PLANTING_VOID_FACTOR` — source-verified |
| 3 | Crusting and replant | 20–35% emergence loss after 25–75 mm/48 h on loam/clay-loam; beet replant floor 23,000 plants/ac, target 35,750, deadline Jan day 125 | `crustingEmergenceLossFraction`, `REPLANT_TRIGGERS.sugar_beet`, `replantTriggered` — source-verified |
| 4 | Harvest window | Hard refusal outside Sep 20–Nov 15 for sugar beet; frost before completion requires an explicit override with 0.15/0.4 quality risk at a 2 °C hardiness | `createHarvestWorkOrder`, `frostHarvestGate`, `FROST_CROP_HARDINESS_C.sugar_beet` — source-verified |
| 5 | Quality bands and factor | Sucrose 11–21 (base 16.5), tare 4–20 (base 6), value factor 0.75–1.2, US No. 1 ≥16%/≤10%, US No. 2 ≥14%/≤14% | `SUGAR_BEET_QUALITY_BANDS`, `sugarBeetQuality`, `sugarBeetValueFactorForMeasuredQuality` — source-verified |
| 6 | Clamp window | `(240+720)/48 = 20` days for sugar beet; `clampHoldDays` 10–30 stored but not consumed by the window | `rootHoldingDays`, `rootHoldingWindowStatus`, `store_root_crop` — source-verified |
| 7 | Clamp decay | Quadratic sugar/tare reapplication; condition multipliers 1/1.8/2.4/3; `storageLossPct` ≤0.95 | `advanceStoredCropQuality`; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` — source-verified |
| 8 | Frost exposure | 0.5%/sub-zero °C capped 5%/night, only while a `frost` event is active; protected clamps exempt | `rootFrostExposureLossPct`, `applyRootFrostExposure`, `agronomy.ts:1281/2203` — source-verified |
| 9 | Paid protection | 1,200 ¢, one `storage` debit / `cash` credit; +0.1 storability ≤0.95; `protected`; refuses if already protected; can be overwritten by `store_root_crop` | `protectClampPaid`, `PROTECT_CLAMP_COST_CENTS`, `protectClampLot` — source-verified |
| 10 | Sale pricing | Spot payable = min(lot value/unit, grade-adjusted base); base rescaled to the catalog unit; `stateDerivedValueFactor` branch unreachable (no writer) | `settledLotPriceCents`, `spotQuoteForLot`, `harvestToInventory` — source-verified |
| 11 | Co-op path | `deliver_to_coop` is bushel-only; forward contracts settle unit-matched at Night; no sugar-beet specialty programme | `community.ts#deliver_to_coop`, `settleDueForwardContracts`, `SPECIALTY_PROGRAMME_TERMS` — source-verified |
| 12 | Unit seams | `sugar_beet` market profile has no unit (→ `bu`, base 600) while the catalog is 4,800 ¢/t; haul/elevator paths are bushel-shaped | `DEFAULT_PRICE_PROFILES`, `marketPriceUnit`, `applyHaulWorkOrder`, `settle_elevator` — source-verified |
| 13 | Rotation | 3-year interval; same-crop repeat factor 0.96 for sugar beet; four-season history | `ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor`, `rotationPathogenPressure`, `withFieldHistory` — source-verified |
| 14 | Plow obligation | Set at harvest, hard-blocks follower planting until a till pass in the current year, alert names `start_work_order`; unharvested season sets nothing | `PLOW_REQUIRED_AFTER_CROPS`, `PLOW_OBLIGATION_HISTORY_MARKERS`, `plowObligationFromHistory`, `plowObligationResumeDecision` — source-verified |
| 15 | Unharvested memory | No sugar-beet marker; alert projection only knows pumpkin/dry bean | `UNHARVESTED_HISTORY_MARKERS`, `observe-alerts.ts` carry-over loop — source-verified |
| 16 | Termination and stand lock | Healthy mature stand refused `NOT_A_COVER`; stand survives rollover and blocks `plant_field` with `FIELD_OCCUPIED` | `terminationAllowedForStand`, `createTerminateWorkOrder`, `advancePhase` — source-verified |
| 17 | Settlement/replay keys | Lot `L-<order.id>`; harvest summary `fieldId:cropId:yearIndex`; haul `L-<order.id>-ELEV`; elevator `ticketId`; contract status transitions | `harvest-summary.ts`, `crop-haul.ts`, `logistics.ts`, `marketing-contracts.ts` — source-verified |

## Authorized probe evidence

None. No probe was authorized, so no call transcript, hash or dispatcher result exists in this
audit. Any statement that a specific dispatcher call "succeeds" is deliberately absent.

## Replay and year-boundary assertions (to execute when authorized)

- Day-365 diff: `cropStand`, `fieldHistory`, `plowRequiredNext`, clamp lots with `storageQuality`,
  `market.contracts` and receivables are unchanged by rollover (`advancePhase` is clock-only).
- Replay: harvest completion twice on one order → one lot, one summary row; haul completion twice →
  one `-ELEV` receipt; forward settlement twice → `ALREADY`/skipped; root Night twice → **currently
  not idempotent** (F1/F11), so this assertion is expected to fail until the ordinal stamp lands.
- Clamp: 20 protected nights → linear sugar/tare (F1 fix), no frost loss; −10 °C unprotected night →
  5% loss (F2 fix).
- Unharvested: plant, skip, roll over → successor fitness < 1 and plow/termination path present
  (F3 fix).
- Unit: a beet contract price near 4,800 ¢/t and elevator settlement at 4,800 ¢/t (F4 fix).
- Repeat seasons: season 2 with `PLOW_REQUIRED` → till → plant, no harness error; seeds 2 and 3.

## Explicit non-re-probed statements

- No dispatcher success, test pass, typecheck, lint or `lat check` result is asserted.
- No market price, yield or NAV in this audit is a realized outcome; all are catalog inputs or
  source-derived arithmetic.
- Seeds 2/3, the 730-day horizon, `realism_v1` zone seams and the second season were not executed.
