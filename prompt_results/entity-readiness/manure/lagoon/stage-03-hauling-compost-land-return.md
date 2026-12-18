# Stage 3 — Hauling, composting and land return (`lagoon`)

**Verdict: Pass.** **Evidence class: source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Exact evidence |
|---|---|---|
| Haul exposed | Pass | `manage_manure` actions `haul`/`sell` with `facilityId`, `kg`, `distanceKm` (`tools/registry/manure-storage.ts:156-162,261-301`). |
| Haul moves mass & settles once | Pass | `haulManure` (`manure-storage.ts:747-859`): integer kg, `kg ≤ facility.levelKg`, `MAX_MANURE_HAULS = 24` per year (`:113,778-781`), freight via `freightCostCents` (`:783`), catalog/provisional price (`:269-282`), `drawManureFromStorage(...,'hauled')` (`:806-811`), `pay()` once (`:812-819`). |
| Settled lot not double-credited | Pass | `sell` mints an inventory lot with `saleSettled: true, valueCents: 0` (`:820-848`); `sell_bulk_lot` retires it with `revenueCents: 0` and `ALREADY_SETTLED` on repeat (`tools/registry/manure.ts:47-89`). |
| Compost constants | Pass | `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` (`manure-storage.ts:102-104`). |
| Compost exposed & executed | Pass | `manage_manure` actions `pile`/`turn` with owner-hour gates (`manure-storage.ts:302-343`); `buildCompostPile` (`:862-933`), `turnCompost` 7-day interval (`:936-982`), Night cure (`:626-677`). |
| Land return changes soil | Pass | `applyFinishedCompost` (`:985-1153`) delegates to `applySoilAmendment` (`soil-amendments.ts:222-377`) and `applyNutrients` (`:1120-1130`). |
| Bounds | Pass | `MAX_COMPOST_WINDROWS = 12` (`:112`), `MAX_MANURE_HAULS = 24` (`:113`), `MAX_AMENDMENTS_PER_FIELD = 6` (`soil-amendments.ts:71`). |

## Complete trace

- **Public tool/action and schema.** `manage_manure` (field_work, M/A/E, order 19.1) actions `haul`, `sell`, `pile`, `turn`, `apply`; closed `MANURE_ARG_SCHEMA` (`tools/registry/manure-storage.ts:36-48,130-176`). `sell_bulk_lot` (markets, M/A/E, order 19.2, `tools/registry/manure.ts:925-934`).
- **Registration/availability.** Single registration each; `manage_manure` ungated by state (needed to register first). `sell_bulk_lot` requires an existing kg lot at invoke time.
- **Handler → engine mutation.** Handler at `manure-storage.ts:261-365` routes to `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`. Haul draws from both herd pool and facility (`:802-811`); compost `pile` stores feedstock species and `finishedKg = floor(feedstock × 0.55)` / `lostKg` (`:909-924`); `turn` increments `turnCount` and books owner hours; cure only when `turnCount ≥ 3 && age ≥ 60` (`:650-651`).
- **Scheduler/Night caller.** No work order is created for these direct actions; the Night system only cures windrows and books cure labour (`manure-storage.ts:626-677`).
- **Persisted state & invariants.** `compost windrows`, `hauls`, `massLedger` in `extendedSystems.manureStorage`; ledger entries and inventory lot for `sell`. `assertManureStorageMassConservation` reconciles all four draw kinds (`state/manure-invariants.ts:338-356`); `assertManureStorageState` checks per-year haul counts against `MAX_MANURE_HAULS` and unique windrow haul ids (`state/invariants-extra.ts:1379-1405`).
- **Observation/alert.** `manage_manure status` publishes windrow `turnCount`, `temperatureC`, `cured`, haul count/year and limit, and `turnDue` ids (`manure-storage.ts:240-258`). `manureAlerts` publishes `manure:cured:<id>` and `manure:turn_due:<id>` (`:1246-1267`); `buildObservation` publishes windrow `stage: turning|curing|ready`, `ageDays`, `cureTargetDays` (`observe.ts:3902-3919`).
- **Ledger/NAV settlement.** Haul `pay()` debits `storage`/credits `cash` for freight and credits `other_income` for revenue (`:812-819`); compost cure debits `labor` (`:660-667`); `applySoilAmendment` posts one `fertilizer`/`cash` entry with same-day idempotency (`soil-amendments.ts:251-263,319-354`). Bulk sale of a settled lot posts no second cash (`manure.ts:66-88`).
- **Exact source symbols.** `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `sellBulkLot`, `applySoilAmendment`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `MAX_MANURE_HAULS`, `MAX_COMPOST_WINDROWS`, `MANURE_KG_PER_LOAD`.

## Note

`applySoilAmendment` charges a per-acre compost cost (4,200¢/acre in `AMENDMENT_PROFILES.compost`, `soil-amendments.ts:28-37`) separately from the windrow labour; the nutrient change itself is applied in `applyFinishedCompost`. Same-day repeat applications are idempotent at the amendment layer (`:254-263`).
