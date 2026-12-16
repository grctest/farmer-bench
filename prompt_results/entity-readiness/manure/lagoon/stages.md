# Stages: manure lagoon

All rows `source-verified`. No runtime probe. Deltas from the pit audit: `MANURE_STORAGE_KINDS.lagoon` overflow fine 18,000c (`src/farmbench/engine/manure-storage.ts:89-93`); `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.lagoon = 0.8` (`:318-323`); construction review at `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1,000` (`src/farmbench/engine/compliance.ts`).

## Stage 1: Identity and registration
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `manage_manure` registration; status tools read state | `tools/registry/manure-storage.ts#manureStorageToolEntries` |
| Reachable | Known kind, positive capacity, cash, < 12 facilities | `manure-storage.ts:331-370` |
| Effective | Cost `capacityKg × 0.8c` | `:326-340` |
| Observable | `get_mmp_status`, `get_waste_status` | `lat.md/tool-catalog.md` |

Verdict: **Pass**.

## Stage 2: Daily generation and storage dynamics
| Gate | Evidence | Symbol |
|---|---|---|
| Generation | `dailyManureKg` calibrated per head | `:528-536` |
| Night caller | `advanceManureStorageNight` at `finance-system.ts:186` | `:559` |
| Effective | Headroom-share fill, clamp, 18,000c overflow fine once per episode | `:585-630` |
| Persisted | Levels and overflow marks across tick/year | `:620-640` |

Verdict: **Pass**.

## Stage 3: Hauling, composting and land return
| Gate | Evidence | Symbol |
|---|---|---|
| Haul | `haulManure` prices freight, mints a settled zero-book lot | `:747` |
| Compost | `buildCompostPile`/`turnCompost` (3 turns, 60 cure days, 0.55 share) | `:862`, `:936`, `:102-104` |
| Land return | `applyFinishedCompost` → `applySoilAmendment` | `:985` |
| Bounds | 24 hauls/year, 12 windrows | `:105-113` |

Verdict: **Pass**.

## Stage 4: Compliance and deadlines
| Gate | Evidence | Symbol |
|---|---|---|
| Threshold | 500 AU for MMP; 1,000 AU for construction review | `manure-management.ts:17`; `compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD` |
| Fees | 25,000c initial; 15c/AU annual, 1,500–50,000c | `manure-management.ts:19-25`, `:328-340` |
| Cadence | `mmpCadenceStatus` via `manureManagementStatus` | `:152`, `:204` |
| Actionable | Construction-review notice maps to `file_report` | `lat.md/compliance-trade.md#Compliance filings` |

Verdict: **Pass**.

## Stage 5: Application gates and setbacks
| Gate | Evidence | Symbol |
|---|---|---|
| Setbacks | Water/well 30 m, house 90 m; 200/50/800 ft | `manure-application.ts#manureSetbackCheck`, `#manureSetbackMetres` |
| Winter ban | `manureWinterSpreadAssessment`; state variance only | `#manureVarianceActive` |
| Soil effect | `calculateManureNutrients` → `applyNutrients` | `#calculateManureNutrients`; `soil.ts#applyNutrients` |

Verdict: **Pass**.

## Stage 6: Live path versus advisory
| Gate | Evidence | Symbol |
|---|---|---|
| Live | `advanceManureStorageNight` at `finance-system.ts:186` | `manure-storage.ts:559` |
| Fine authority | Kind-specific `overflowFineCents` (largest for lagoon) | `:89-93`, `:596` |
| Single generation | `manureReconciliation(state).fillKg` | `:447`, `:570-575` |

Verdict: **Pass**.

## Stage 7: Observation and alerts
| Gate | Evidence | Symbol |
|---|---|---|
| Alerts | `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue` | `:1169`; `manure-management.ts:152`; `waste-system.ts:121` |
| Gap | **No field-scout facility read** (F-02) | `lat.md/precision-agronomy.md#Scouting` |

Verdict: **Partial** (F-02).

## Stage 8: Failure modes and recovery
| Guard | Code/path | Source |
|---|---|---|
| Overflow | `MANURE_OVERFLOW` + 18,000c fine | `:596-640` |
| Missed collection | Night notice with enabling tool | `waste-system.ts:470-490` |
| Dead stock | Deadline-scaled hours | `waste-system.ts#deadStockDeadlineHours` |
| Setback/winter | Efficacy cut + violation | `manure-application.ts` |
| Forged nutrient value | Caller values ignored | `manure-application.ts#MANURE_PROFILE_BANDS` |

Verdict: **Pass**.

## Stage 9: Profit, invariants and repeatability
| Gate | Evidence | Symbol |
|---|---|---|
| Invariants | Mass conservation within 1 kg | `state/manure-invariants.ts` |
| Cap drift | **Hardcoded 12/12/24** (F-01) | same |
| Repeatable | Not proven: no 365-day run | — |

Verdict: **Not verifiable**.
