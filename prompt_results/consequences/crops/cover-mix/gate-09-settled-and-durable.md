# Gate 09 — Settled and durable

**Verdict: Partially functional.**

On the whole-field path the seed, termination labour, service credit, N/quality/
weed effects settle once and the ledger/NAV reconcile; duplicate completion and
replay cannot double-post. On the zoned path the settlement is missing
entirely; the flat service credit and the forage-hay sale distort the intended
settlement.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `plant_field`, `terminate_crop`, `graze_cover_crop`, `plant_intercrop`, `terminate_intercrop`, `manage_forage`/`sell_forage` |
| Handler | `applyCoverTermination`; `applyFieldOperationCompletion`; `applyPlantCompletion`; `grazeCoverCrop`; `applyZoneDECommit` |
| Engine mutation | ledger postings + `fields` replacement; `finance.cashCents` follows `accountBalanceCents(ledger, 'cash')` |
| Scheduler / Night caller | `scheduler/index.ts`; `runTick`; `postLedgerEntry` |
| Persisted state | `ledger.postings`, `finance.cashCents`, `field.fieldHistory`, `field.serviceCreditPostedYearIndex`, `field.soil`, `field.weedSeedbank` |
| Observation | `get_nav_breakdown`, `get_field_status` |
| Recovery | terminate / re-seed |
| Buyer / disposal gate | grain outlets refuse; `sell_forage` pays (F4) |
| Ledger / NAV settlement | `scoreFarmRun` returns `serviceCreditCents = soilServiceCreditCents(terminalState.ledger)`; `computeNav` / `forcedLiquidationNav` read `growingCrops` (0 for cover_mix) and cash |
| Evidence class | `source-verified` |

## Settlement reconciliation (whole field, source-derived)

- **Seed**: `plant_field(cover_mix)` has `seedInventoryRequired: true` when a
  catalog is present, so the scheduler consumes `seed-cover_mix` inventory
  (`consumeSeedInventoryForPlantOrder`); if none exists, planting stays queued
  with `SEED_INVENTORY_SHORTFALL` (`enablingTool: order_input`). Without a
  catalog, `provisionalCropSeedCostCents` uses `yield_ceiling ?? 0` and
  `base_price ?? 0`, so the seed charge is 0. The interseed seam charges
  `4,600¢/ac` via `pay()`.
- **Interseed labour**: `plantIntercrop` pays `seed`, `grazeCoverCrop` pays
  `labor` (0.4¢/kg); neither creates a work order.
- **Termination labour**: `terminate_crop` creates a `terminate_cover` work
  order with machine + operator; completion posts machine/fuel/wear costs
  through `postWorkOrderCosts` and then `applyCoverTermination`.
- **Service credit**: one posting
  `cover_mix soil service credit: ${fieldId} year ${yearIndex}` =
  `round(5,000 × field.acres)`, entries `cash` debit / `other_income` credit,
  stamped `serviceCreditPostedYearIndex = yearIndex`; guarded by
  `hasHistoryRecordForCropYear(field.fieldHistory, 'cover_mix', yearIndex)`
  (checked before the history row is written in the same call).
- **N/quality/weed**: `applyNutrients` rises soil N by
  `round(38 × 1.12085 × biomassFraction)`; `residueKgHa` rises `0.6 × biomass`;
  `weedSeedbank` × 0.85; a `cover_mix` history row with
  `yieldPerAcre = round(38 × biomassFraction)` drives the next crop's +2% quality
  and −0.05 weed pressure.
- **NAV**: cash increases by the service credit, so both NAV bases rise by
  `5,000 × acres` (no inventory double-count; the cover stand's
  `growingCropValueCents` is 0 because its reference price is 0).
- **Replay / duplicate completion**: `applyCoverTermination` removes
  `field.cropStand` in the same state it returns; a second completion sees no
  `wholeFieldCover` and no `zonedCredit`, so it returns state unchanged.
  `soilServiceCreditCents` also de-dupes by memo. `withFieldHistoryOncePerCropYear`
  is idempotent. No double-post was found.
- **Year rollover**: history row + ledger persist; `serviceCreditPostedYearIndex`
  persists but is never read (the history key is the effective guard); a new
  crop year allows a new credit (once per field-year).

## Gaps / distortions

- **F1 (zoned)**: no N, no residue, no seedbank factor, no service credit, no
  `fieldHistory` credit row from `applyCoverTermination`; `terminateZoneCover`
  only records `priorCropHistory.yieldPerAcre = 38`.
- **F3**: service credit is flat `5,000 × acres`.
- **F4**: `sell_forage` adds cash outside the intended ecology-only settlement.
- **F6**: residue removal cannot be settled through any live caller.

## Verdict rationale

- Whole-field settlement is one-shot, durable and replay-safe.
- Zoned settlement and the service-credit scaling/refusal rules are incomplete.
