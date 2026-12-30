# Stage 3 — Hauling, composting and land return

## Scope

Verify `haulManure`, `buildCompostPile`, `turnCompost` (`COMPOST_TURNS_REQUIRED = 3`), `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` and `applyFinishedCompost` (delegating to `soil-amendments.ts#applySoilAmendment`) move mass from facility to field and debit inventory/cash once.

## Evidence matrix

| Gate | Trace |
|---|---|
| Exposed / schema | `manage_manure` actions `haul`, `sell`, `pile`, `turn`, `apply` in `manureStorageToolEntries`; `MANURE_ARG_SCHEMA` requires `facilityId`+`kg` for haul/sell, `facilityId`+`feedstockKg` for pile, `windrowId` for turn, `windrowId`+`fieldId` for apply (`source-verified`). `sell_bulk_lot` in `manureToolEntries` retires the settled lot (`source-verified`). |
| Reachable | `manage_manure` phase `M/A/E`; no cash gate on haul beyond freight; the freight check uses cash + revenue ≥ cost. Pile/turn have an owner-hours gate when `extendedSystems.wellbeing` exists (`source-verified`). |
| Executed — haul | `haulManure`: validates safe-integer kg ≥ 1, `kg <= facility.levelKg`, finite distance, per-year haul cap, positive sale price when selling. Computes `loads = ceil(kg / MANURE_KG_PER_LOAD)` (22,680 kg), `freightCostCents`, optional revenue; posts one ledger entry; removes kg from herd pool and storage; appends a haul record; on `sell` mints a `saleSettled: true` zero-value inventory lot (`source-verified`). |
| Executed — compost | `buildCompostPile` draws feedstock from the pool/storage, creates a windrow with `finishedKg = floor(feedstockKg × 0.55)` and `lostKg` remainder, `turnCount: 0`, `feedstockSpeciesId = dominantManureSpecies`. `turnCompost` rejects cured windrows and requires ≥ 7 days since the last turn; increments `turnCount` and hours. `advanceManureStorageNight` cures a windrow only when `turnCount >= 3` and age ≥ 60 days, booking `COMPOST_CURE_LABOUR_HOURS` and paying `labourHours × COMPOST_LABOUR_CENTS_PER_HOUR` once via `curedOnYearIndex` (`source-verified`). |
| Executed — land return | `applyFinishedCompost` rejects uncured windrows, unknown fields and unsupported feedstock profiles; calls `applySoilAmendment(state, fieldId, 'compost', clock)` (catalog 4,200¢/acre, plus over-application penalty) **before** the nutrient write; applies the same setback/winter gates as `apply_manure`; scales `calculateManureNutrients` by efficacy; adds N/P/K via `applyNutrients`; removes the windrow (`source-verified`). |
| Debit-once / idempotency | `haulManure` posts freight/revenue once and `sell_bulk_lot` pays zero for a `saleSettled` lot. `applySoilAmendment` is idempotent on the same field/day/amendment, but `applyFinishedCompost` still applies nutrients for a second windrow on the same field/day — **PIT-05 (Medium)**. |
| Persisted state | `manureStorage.hauls[]`, `windrows[]`, `massLedger.{hauledKg,windrowFeedKg}`; `inventory` lot; `fields[].amendments[]`; `fields[].soil`. Invariants check per-year haul caps, windrow mass `finished + lost == feedstock` (±1), and `windrowFeedKg` ledger reconciliation (`source-verified`). |
| Observation / alerts | `manage_manure status` exposes windrows (turn count, temperature, cured); `manureAlerts` emits `manure:cured:<id>` and `manure:turn_due:<id>` with `enablingTool: manage_manure`; observation includes windrows and `massLedger`; `get_manure_applications` reflects raw herd applications but not compost applications (`source-verified`). |
| Ledger / NAV | Haul ledger posts `storage` debit and `other_income`/`cash`; compost cure posts `labor`/`cash`; compost application posts `fertilizer`/`cash` (or inventory consumption) through `applySoilAmendment`; field nutrients are applied by `applyNutrients` (`source-verified`). |
| Evidence class | `source-verified`; `tests/unit/engine/manure-storage.test.ts` is `committed-artifact`, not executed. |

## Trace

- **Public tool/action:** `manage_manure` (`haul`, `sell`, `pile`, `turn`, `apply`), `sell_bulk_lot`.
- **Availability:** `manage_manure` `M/A/E`; `sell_bulk_lot` `M/A/E`, domain `markets`.
- **Handlers:** `manureStorageToolEntries` switch cases; `sellBulkLot` in `registry/manure.ts`.
- **Engine mutations:** `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost` → `applySoilAmendment` / `applyNutrients`.
- **Night caller:** `advanceManureStorageNight` cures windrows.
- **Persisted state:** `extendedSystems.manureStorage`, `inventory`, `fields[].amendments`, `fields[].soil`.
- **Invariant:** `assertManureStorageState`; soil amendment invariants.
- **Observation:** `manage_manure status`, `buildObservation.manureReadinessObservation`, `manureAlerts`.
- **Ledger / NAV:** `postLedgerEntry`; `manureFacilityNavValueCents` for facility basis; field soil contributes to `environmentalQualityBreakdown`.
- **Exact symbols:** `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`, `MANURE_KG_PER_LOAD`, `MAX_MANURE_HAULS`, `applySoilAmendment`, `AMENDMENT_PROFILES.compost`.
- **Evidence class:** `source-verified`.

## Findings touching this stage

- **PIT-05 (Medium):** same-day second windrow on one field bypasses the compost amendment charge via `applySoilAmendment` idempotency while still adding nutrients.
- **PIT-04 (Medium):** there is no spreader capacity/work-order gate for the land-return leg.
- **PIT-07 (Low):** feedlot estimator mapping affects `dominantManureSpecies`? No — `buildCompostPile` uses the actual herd species for `feedstockSpeciesId`; only `dailyManureKg`/`daysToFull` fallback is affected.

## Verdict

**Partially functional** — haul, compost and land-return mass movement are live; the same-day duplicate-compost cost bypass and missing spreader gate are real gaps.
