# Stages: manure pit

All rows `source-verified`. No runtime probe. Kind row: `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS.pit` (`:89-93`, 12,000c overflow fine); cost `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit = 1.2` (`:318-323`); cap `MAX_MANURE_FACILITIES = 12` (`:111`).

## Stage 1: Identity and registration
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `register_manure_facility` through `manage_manure`; status tools read state | `tools/registry/manure-storage.ts#manureStorageToolEntries` |
| Reachable | Known kind, positive capacity, cash, < 12 facilities | `manure-storage.ts:331-370` |
| Executed | Priced registration posts facility capital | `:343-420` |
| Effective | Cost `capacityKg × 1.2c` | `:326-340` |
| Observable | `get_mmp_status`, `get_waste_status`, scouting | `lat.md/tool-catalog.md` |

Verdict: **Pass**.

## Stage 2: Daily generation and storage dynamics
| Gate | Evidence | Symbol |
|---|---|---|
| Generation | `dailyManureKg` sums calibrated per-head output | `:528-536` |
| Night caller | `advanceManureStorageNight` in `finance-system.ts:186` | `:559` |
| Effective | Fills by headroom share, clamps at capacity, pays the 12,000c overflow fine once per episode | `:585-630` |
| Persisted | Levels and overflow marks persist across tick/year | `:620-640` |
| Guard | `manureStorageSafe` consulted at the status read | `:1200`; `waste-system.ts:421` |

Verdict: **Pass**.

## Stage 3: Hauling, composting and land return
| Gate | Evidence | Symbol |
|---|---|---|
| Haul | `haulManure` prices freight and mints a settled zero-book lot | `:747` |
| Compost | `buildCompostPile` → `turnCompost` (3 turns, 60 cure days, 0.55 finished share) | `:862`, `:936`, `:102-104` |
| Land return | `applyFinishedCompost` delegates to `applySoilAmendment` | `:985` |
| Bounds | 24 hauls/year, 12 windrows, whole kg | `:105-113` |

Verdict: **Pass**.

## Stage 4: Compliance and deadlines
| Gate | Evidence | Symbol |
|---|---|---|
| Threshold | 500 AU | `manure-management.ts:17` |
| Fees | 25,000c initial filing; 15c/AU annual, 1,500–50,000c | `:19-25`, `:328-340` |
| Cadence | `mmpCadenceStatus` drives `manureManagementStatus` | `:152`, `:204`, `:269` |
| Penalty | Late MMP pays 10% up to 45,000c | `compliance.ts#MMP_LATE_PENALTY_PCT` |
| Actionable | Construction-review notice maps to `file_report` | `lat.md/compliance-trade.md#Compliance filings` |

Verdict: **Pass**.

## Stage 5: Application gates and setbacks
| Gate | Evidence | Symbol |
|---|---|---|
| Setbacks | `MANURE_SETBACK_M` water/well 30 m, house 90 m; feet table 200/50/800 | `manure-application.ts#manureSetbackCheck`, `#manureSetbackMetres` |
| Winter ban | `manureWinterSpreadAssessment`; state variance only | `#manureVarianceActive` |
| Soil effect | `calculateManureNutrients` → `applyNutrients` | `#calculateManureNutrients`; `soil.ts#applyNutrients` |
| Penalty path | Breach is committable but cuts efficacy and records a violation | `lat.md/environmental-systems.md#Manure application` |

Verdict: **Pass**.

## Stage 6: Live path versus advisory
| Gate | Evidence | Symbol |
|---|---|---|
| Live | `advanceManureStorageNight` called at `finance-system.ts:186` | `manure-storage.ts:559` |
| Single generation authority | `manureReconciliation(state).fillKg` | `:447`, `:570-575` |
| Honest helpers | `dailyManureKg` is the estimator; the Night uses the pool delta | `:528-536`, `:570` |

Verdict: **Pass**.

## Stage 7: Observation and alerts
| Gate | Evidence | Symbol |
|---|---|---|
| Alerts | `manureAlerts` surfaces reconciliation, freeboard and compost states | `:1169` |
| Cadence view | `mmpCadenceView` through the MMP status | `manure-management.ts:152` |
| Waste | `wasteCollectionDue` | `waste-system.ts:121` |
| Gap | **No field-scout read of facility fill or days-to-full** (F-02) | `lat.md/precision-agronomy.md#Scouting` |

Verdict: **Partial** (F-02).

## Stage 8: Failure modes and recovery
| Guard | Code/path | Source |
|---|---|---|
| Overflow | `MANURE_OVERFLOW` notice + fine | `:596-640` |
| Missed collection | Night notice with enabling tool | `waste-system.ts:470-490` |
| Dead stock | Deadline-scaled hours | `waste-system.ts#deadStockDeadlineHours` |
| Setback/winter | Efficacy cut + violation (free will with fines) | `manure-application.ts` |
| Spreader capacity | Haul/application caps | `:105-113` |
| Forged nutrient value | Caller values ignored; profile bands authoritative | `manure-application.ts#MANURE_PROFILE_BANDS` |

Verdict: **Pass**.

## Stage 9: Profit, invariants and repeatability
| Gate | Evidence | Symbol |
|---|---|---|
| Invariants | `assertManureStorageMassConservation` requires level = filled − applied − hauled − windrow-fed ± 1 kg | `state/manure-invariants.ts` |
| Cap drift | **Invariant hardcodes 12/12/24 caps** (F-01) | same |
| Repeatable | Not proven: no 365-day run | — |

Verdict: **Not verifiable**.
