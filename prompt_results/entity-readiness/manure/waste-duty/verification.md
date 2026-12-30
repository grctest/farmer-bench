# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run (no operator authorization).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` | yes | yes | yes | 9 |
| `src/farmbench/engine/manure-storage.ts#registerManureFacility` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#dailyManureKg` | yes | yes | yes | 4 |
| `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#haulManure` | yes | yes | yes | 4 |
| `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#buildCompostPile` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#turnCompost` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#manureAlerts` | yes | yes | yes | 5 |
| `src/farmbench/engine/manure-storage.ts#mmpCadenceView` | yes | yes | yes | 7 |
| `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD` | yes | yes | yes | 5 |
| `src/farmbench/engine/manure-management.ts#manureManagementStatus` | yes | yes | yes | 8 |
| `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS` | yes | yes | yes | 2 |
| `src/farmbench/engine/waste-system.ts#WASTE_DUTY_KINDS` | yes | yes | yes | 7 |
| `src/farmbench/engine/waste-system.ts#WASTE_SPILL_BASE_PENALTY_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/waste-system.ts#wasteCollectionDue` | yes | yes | yes | 7 |
| `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` | yes | yes | yes | 13 |
| `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` | yes | yes | yes | 4 |
| `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` | yes | yes | yes | 5 |
| `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/waste-system.ts#POLLUTION_RIDER_PREMIUM_RATE` | yes | yes | yes | 2 |
| `src/farmbench/engine/waste-system.ts#activatePollutionRider` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-application.ts#MANURE_PROFILE_BANDS` | yes | yes | yes | 2 |
| `src/farmbench/engine/manure-application.ts#manureSetbackCheck` | yes | yes | yes | 10 |
| `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` | yes | yes | yes | 6 |
| `src/farmbench/engine/manure-application.ts#MANURE_SETBACK_FT` | yes | yes | yes | 4 |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | yes | yes | yes | 5 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 41 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |

## Deadline / constant checks

| Constant | File | Value | Used by a live caller? |
|---|---|---:|---|
| `WASTE_COLLECTION_INTERVAL_DAYS` | `engine/waste-system.ts:39` | 7 | yes (`advanceWasteNightTick`, `get_waste_status`) |
| `WASTE_SPILL_BASE_PENALTY_CENTS` | `engine/waste-system.ts:42` | 500 | yes (`pollutionLiabilityCents`) |
| `NOTICE_TO_COMPLY_DAYS` | `engine/waste-system.ts:45` | 14 | reader only — no `NOTICE_TO_COMPLY` producer (**WD-02**) |
| `NOTICE_TO_COMPLY_DAILY_FINE_CENTS` | `engine/waste-system.ts:54` | 500 | reader only (same) |
| `DEAD_STOCK_DEADLINE_MIN_HOURS` / `_MAX_HOURS` | `engine/waste-system.ts:70,72` | 24 / 72 | yes (`deadStockDeadlineHours`, `deadStockCompliance`) |
| `COMPOST_TURNS_REQUIRED` / `_CURE_DAYS` / `_FINISHED_SHARE` | `engine/manure-storage.ts:100-102` | 3 / 60 / 0.55 | yes (`turnCompost`, `advanceManureStorageNight`, `applyFinishedCompost`) |
| `MAX_MANURE_FACILITIES` | `engine/manure-storage.ts:109` | 12 | yes (`registerManureFacility`, invariants) |
| `WASTE_NIGHT_LIABILITY_CAP_CENTS` | `engine/waste-system.ts:261` | 50,000 | yes (`wasteNightLiabilityAccrualCents`) |
| `POLLUTION_RIDER_DEFAULT_CAP_CENTS` | `engine/waste-system.ts:910` | 0 | yes (`pollutionLiabilityCents`) |
| `POLLUTION_RIDER_PREMIUM_RATE` | `engine/waste-system.ts:913` | 0.10 | yes (`pollutionRiderPremiumCents`, `activate_pollution_rider`) |

## Caller checks

| Symbol | Live caller(s) | Status |
|---|---|---|
| `advanceWasteNightTick` | `finance/lending-night.ts:237` (`covenantsNight`) ← `finance-system.ts:190` | live |
| `wasteInspectionOutcome` | `engine/automation.ts:513` (`advanceWasteInspectionNight`) ← `:576` `runNightAutomations` ← `scheduler/index.ts:2326` | live |
| `advanceManureStorageNight` | `engine/finance-system.ts:184` | live |
| `manureStorageSafe` | `manure-storage.ts:1181` (`manureAlerts`), `registry/manure.ts:597` (`apply_manure`) | live |
| `manureReconciliation` | `advanceManureStorageNight`, `daysToFull`, `manureAlerts`, `manage_manure status` | live |
| `nextCollectionDay` | none under `src/` (re-export only) | **WD-09** |
| `wasteDutyTotalCents` | none under `src/` (re-export only) | **WD-09** |
| `expiredProductApplied` | none under `src/` (re-export only) | **WD-09** |

## Source files cited

- `src/farmbench/engine/waste-system.ts` — present
- `src/farmbench/engine/manure-storage.ts` — present
- `src/farmbench/engine/manure-management.ts` — present
- `src/farmbench/engine/manure-application.ts` — present
- `src/farmbench/engine/soil-amendments.ts` — present
- `src/farmbench/engine/automation.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/predation.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-waste.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/manure-invariants.ts` — present
- `src/farmbench/tools/registry/operations.ts` — present
- `src/farmbench/tools/registry/manure-storage.ts` — present
- `src/farmbench/tools/registry/manure.ts` — present
- `src/farmbench/tools/registry/compliance.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/environmental-systems.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Summary

- Anchors checked: 31
- Missing anchors: 0
- Unexported anchors: 0
- Zero-caller helpers: 3 (`nextCollectionDay`, `wasteDutyTotalCents`, `expiredProductApplied`)
- `NOTICE_TO_COMPLY` producers in `src/`: 0
- lat.md references unresolved: 0
- Runtime probes executed: 0
