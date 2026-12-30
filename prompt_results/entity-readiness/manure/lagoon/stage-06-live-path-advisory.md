# Stage 6 — Live path versus advisory

**Outcome: Fully functional (source-only).** The lagoon's mass, overflow fine and compliance paths are driven by live Night callers, not by uncalled helpers. Two helpers named in the prompt are exported but have no live caller and are honestly advisory/redundant (`CONSTRUCTION_REVIEW_AU_THRESHOLD`, `mmpOverduePenaltyCents`); the live authority in both cases is a different symbol.

## Live callers (source-verified)

| Live path | Caller | Frequency | Effect |
|---|---|---|---|
| `advanceManureStorageNight` | `createFinanceSystem` → `run` (`src/farmbench/engine/finance-system.ts:184`), only when `clock.phase === 'night'` | once per crop day | fill from herd-pool delta, capacity clamp, overflow fine/notice, compost cure, windrow labour, mass ledger, `manureStorageLastHerdKg` |
| `structuresWearNight` | `createFinanceSystem` (`finance-system.ts` order, `structuresWearNight` call) | `day % 30 === 0` at Night | lowers `facility.conditionPct` by 0.5 → NAV basis |
| `sweepMmpDeadlines` | `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:173`) | Night | MMP annual-update penalty; construction-review notice/penalty |
| `advanceWasteNightTick` | `covenantsNight` (`lending-night.ts:237`) | Night | missed collection notice; uncontained spill liability; overdue notice fine |
| `manureStorageSafe` | `advanceManureStorageNight` freeboard branch (`manure-storage.ts:1193`) and `apply_manure` freeboard gate (`tools/registry/manure.ts:620`) | Night + spread | alert safety + efficacy halving + violation record |
| `manureReconciliation` | `advanceManureStorageNight` (`:565`), `daysToFull` (`:708`), `manage_manure status` (`tools/registry/manure-storage.ts:222`) | Night + read | generation/draw authority |
| `removeManureFromPool` / `drawManureFromStorage` | `haulManure`, `buildCompostPile`, `apply_manure`, `advanceManureStorageNight`, `autoScraping` | mutating | single-pool + storage sync |
| `manureAlerts` | `observe-views.ts` alert fan-in (`:7625`), `manage_manure status` | read | capacity/freeboard/reconciliation/MMP/turn/cured alerts |
| `mmpCadenceView` | `manureAlerts`, `manage_manure status`, `observe.ts` `manureReadinessObservation` (`:5347`) | read | MMP cadence/penalty readout |
| `mmpCadenceStatus` | `manureManagementStatus` (`manure-management.ts:269`) → `get_mmp_status`, `apply_manure` | read | P-Index/soil-test/anniversary cadence |
| `pollutionRiderPremiumCents` | `activate_pollution_rider` (`tools/registry/manure.ts:908`), `manureReadinessObservation` (`observe.ts:5369`) | write + read | price and display the rider |
| `manureFacilityNavValueCents` | `computeNav` → `structures` bucket (`src/farmbench/engine/scoring.ts:882`) | scoring | NAV basis × condition |
| `manureStorageAnimalUnits` | `manureManagementStatus` (`manure-management.ts:240`), `applyFinishedCompost` winter gate | read/apply | design capacity → AU |
| `dailyManureKg` | `manage_manure status` (`tools/registry/manure-storage.ts:220`), `daysToFull` fallback | read | labelled per-head estimator |
| `deadStockDeadlineHours` / `deadStockCompliance` | `livestock-husbandry.ts` (`:1534`, `:1614`) and `advanceWasteNightTick` (`:689`) | Night / husbandry | 24–72 h dead-stock deadline |
| `pollutionLiabilityCents` | `wasteNightLiabilityAccrualCents` (`waste-system.ts:342`) and `wasteInspectionOutcome` (`:1106`) | Night | liability net of rider |

## Exported-but-uncalled (advisory/redundant) helpers

| Symbol | Status | Live authority instead |
|---|---|---|
| `src/farmbench/engine/compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD` (1,000) | zero callers anywhere in `src/` or tests | `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold` via `mmpConstructionPermitRequired`; `sweepMmpDeadlines` reads the plan filing's `animalUnitCapacity` |
| `src/farmbench/engine/manure-storage.ts#mmpOverduePenaltyCents` | zero callers in `src/` (only its declaration) | `mmpCadenceView(...).overduePenaltyCents`, read by `manureAlerts` and observation |

Both are faithful wrappers over live values, so they are advisory rather than a second, stale authority. However, the prompt's named constant `CONSTRUCTION_REVIEW_AU_THRESHOLD` is **not** the code that enforces the 1,000 AU threshold: the enforcing authority is the duplicate value in `MMP_CALIBRATED_FRAMEWORK`. That is a duplication/drift risk (LAG-13).

## Caller-controlled economics audit

- Overflow fine: `MANURE_STORAGE_KINDS[facility.kind].overflowFineCents` — state-derived (facility `kind` persisted at registration). No caller argument sets it. `source-verified`.
- Registration cost: `manureFacilityRegistrationCostCents(kind, capacityKg)` — state-derived from the persisted kind and requested capacity; capacity is bounded by the caller's own choice (standard for design capacity). `source-verified`.
- Haul price: catalog `manure` price (`2¢/kg`) or `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2`; the handler never reads a caller price. `source-verified`.
- MMP fee: `manureManagementAnnualFeeCents(effectiveAnimalUnits)` and `MMP_INITIAL_FILING_FEE_CENTS` + `constructionPermitFeeQuoteCents`; no caller fee field exists. `source-verified`.
- Compost amendment price: catalog price from `soil-amendments`; no caller fee. `source-verified`.
