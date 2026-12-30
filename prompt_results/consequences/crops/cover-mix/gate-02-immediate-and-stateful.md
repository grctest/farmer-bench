# Gate 02 — Immediate and stateful

**Verdict: Fully functional (state changes) / Partially (fidelity of the
interseed start state).**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `plant_field`, `plant_intercrop`, `terminate_crop`, `terminate_intercrop`, `graze_cover_crop` |
| Registration / availability | `field_work` `M/A/E`; `graze_cover_crop` gated on `state.livestock.length > 0` and `prerequisite: 'livestock'` |
| Handler | `createPlantingWorkOrder`; `plantIntercrop`; `createTerminateWorkOrder` (`createZonedTerminateWorkOrder` on zoned fields); `terminateIntercrop`; `grazeCoverCrop` |
| Engine mutation | Planting writes `field.cropStand` (with `plantingFitness`, GDD target 750, base 0 °C, upper 25 °C). `plantIntercrop` writes `field.intercrop = { companionId, plantedYearIndex, plantedDay, grazing: [] }` and adds `profile.forageKgHa` to `field.forageKgHa`. `terminateIntercrop` adds `profile.nitrogenCreditKgHa` to `field.soil`, adds `0.6 × biomass` to `field.residueKgHa`, sets `forageKgHa = 0`, stamps `intercrop.terminatedYearIndex/Day`. `applyCoverTermination` writes `field.soil` N, `residueKgHa`, `weedSeedbank × 0.85`, `fieldHistory` row, `serviceCreditPostedYearIndex`, and posts the service-credit ledger entry. |
| Scheduler / Night caller | `agronomy.ts` advances `cropStand` via `advanceStandDayWithClimate` and rewrites `forageKgHa = coverMixBiomassKgHa(stand)` for `cover_mix` (every tick) |
| Persisted state | `field.cropStand`, `field.forageKgHa`, `field.intercrop`, `field.soil`, `field.residueKgHa`, `field.weedSeedbank`, `field.fieldHistory`, `field.serviceCreditPostedYearIndex`, `ledger`, `finance.cashCents` |
| Observation / alert | `get_field_status.coverMix`; `get_intercrop_status`; `intercropAlerts` |
| Recovery | `terminate_crop` / `terminate_intercrop` / `graze_cover_crop` |
| Buyer gate | null-price refusals (see gate 8) |
| Ledger / NAV | `applyCoverTermination` posts one `cash` debit / `other_income` credit of `5,000 × acres` under `SOIL_SERVICE_CREDIT_MEMO` (`src/farmbench/engine/ledger.ts#SOIL_SERVICE_CREDIT_MEMO = 'cover_mix soil service credit'`); `soilServiceCreditCents` reads it |

## First persisted mutation per trigger

1. **Late / off-window seeding** (`plant_field` on `cover_mix`, before Sep 1 or
   after Oct 5): first mutation is `field.cropStand` with a lower
   `plantingFitness` from `plantingDateYieldFactor` (optimal day 258, 0.001/day
   early, 0.003/day late, and `FINAL_PLANTING_VOID_FACTOR = 0.7` after
   `FINAL_PLANTING_DAYS.cover_mix = 278`). The catalog-window violation is a
   non-blocking `outside_catalog_window` warning (`outsideCatalogWindowWarning`).
2. **Interseed** (`plant_intercrop` `cover_mix`): first mutation sets the
   `intercrop` seam **and immediately adds 6,178 kg/ha** to `forageKgHa`
   (F2). No GDD or seedbed factor is consulted.
3. **Grazing** (`graze_cover_crop`): refused when no cover, below
   `MIN_COVER_FORAGE_KG_HA = 800`, no herd, no head, wrong species, rest interval
   below `PADDOCK_REST_DAYS_REQUIRED = 21`, or record cap 8. On success it
   reduces `forageKgHa`, adds feed `feedReserveKg` / `feedReserveValueCents`,
   adds `manureKg`, and applies 2% of manure as soil N through `applyNutrients`.
4. **Termination** (`terminate_crop`, whole field): `applyCoverTermination`
   makes the first persisted change to `field.soil` N, `residueKgHa`,
   `weedSeedbank`, `fieldHistory`, `serviceCreditPostedYearIndex` and `ledger`.
5. **Zoned termination** (`terminate_crop` on zoned field): only
   `zone.cropStand` removal, `zone.standStatus = 'terminated'`, and
   `zone.priorCropHistory` change (F1) — no soil N / seedbank / ledger.
6. **No termination**: next agronomy tick persists `gddAccrued` growth and
   `forageKgHa`, keeping the stand consequential.

## Verdict rationale

- Every trigger changes persisted state (`source-verified`).
- Fidelity is partial: the interseed path starts at the full ceiling rather than
  zero, and the zoned termination path omits the headline state (F1/F2).
