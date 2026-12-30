# Stage 8 — Failure modes and recovery

## Scope

Enumerate overflow, a missed collection, an expired dead-stock deadline, a setback breach, a winter ban, insufficient spreader capacity and a caller-forged nutrient value. Verify each rejection is specific, non-destructive and recoverable without minting cash or nutrients.

## Failure-mode matrix

| Failure | Trigger | Result / penalty | Destructive? | Recovery | Evidence class |
|---|---|---|---|---|---|
| Stockpile overflow | Night fill past capacity (`advanceManureStorageNight:591-620`) | 8,000 ¢ `fines` debit + `MANURE_OVERFLOW` notice + mark; excess removed from herd pool | No | haul/apply/compost to drop ≤ 90 % clears the mark | source-verified |
| Dispose after overflow/windrow | `manage_manure action=dispose` | **rejected** by `assertManureStorageState` as `VALIDATION_ERROR`/`INVARIANT_VIOLATION` | No (state not committed) | cannot recover by retry; must apply windrows / clear mark first (STK-01) | source-verified |
| Missed collection | `lastCollectionDay + 7` passed | `COLLECTION_MISSED` notice (dated, deduped), **no fine** | No | `collect_waste` | source-verified |
| Expired dead-stock deadline | death > `deadStockDeadlineHours(0.5)` = 48 h, fewer `dispose` tasks | sampled `dead_stock` duty = 22,000 ¢; `WASTE_INSPECTION` notice | No | livestock dispose task + `get_waste_status` | source-verified |
| Setback breach | `manureSetbackCheck.breach` | allowed at 0.5× efficacy; `recordViolation('manure_runoff')`; repeat 3 → `community_complaint` | No (free-will model) | move field distances via `set_field_setbacks` / stop spreading | source-verified |
| Winter ban | snow/frozen or Dec 21–Apr 1 with liquid CFO > 500 AU, unless state variance | allowed at 0.5× efficacy; `recordViolation('manure_window')` | No | wait for window or `issue_dnr_variance` | source-verified |
| Unsafe freeboard | stockpile level < 10 % headroom | observation alert + `apply_manure` halves efficacy and records runoff | No | haul out / apply | source-verified |
| Immature compost | `applyFinishedCompost` on uncured windrow | `NOT_READY` | No | `turn` (≥ 7 days apart) × 3 then wait 60 days | source-verified |
| Turn too soon | `turnCompost` < 7 days | `PREREQUISITE` | No | wait 7 days | source-verified |
| Insufficient funds | register/haul/amendment | `INSUFFICIENT_FUNDS` | No | borrow/sell | source-verified |
| Record caps | 12 facilities / 12 windrows / 24 hauls per year | `RECORD_CAP_EXCEEDED` | No | dispose empty facility / apply windrows / wait for next crop year | source-verified |
| Insufficient spreader capacity | no such path | **not modelled** (`laborMachineryAndSpreadingCost: 'not_modeled'`) | n/a | n/a — gap STK-06 | source-verified |
| Caller-forged nutrient value | caller supplies `manureKg`, `acres`, `waterClass`, `emergencyDnrVariance` | `manureKg ≤ herd.manureKg`; `acres ≤ field.acres`; `calculateManureNutrients` derives N/P/K from the species profile; caller winter/class flags ignored and echoed in `ignoredArgs`; `acres = total/fieldAcres` keeps total mass conserved | No mint | n/a | source-verified |
| Caller-forged manure mass | `manage_manure action=haul/pile` | requires `kg ≤ facility.levelKg`; `register` starts at 0; Night fill only from real herd delta | No mint | n/a | source-verified |

## Gaps found in this stage

- **STK-01 (High):** dispose recovery is blocked after a windrow or a stale overflow mark.
- **STK-06 (Medium):** no spreader-capacity rejection exists.
- **STK-08 (Medium):** stored mass is unrecoverable through `apply_manure` once the herd pool is empty.
- **STK-02/STK-03 (High):** an unfiled MMP and an ignored notice-to-comply produce no penalty, so those failures silently pass.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | failure codes and notices are exposed on the tool/observation surface |
| Reachable | Partial | capacity/forged-value paths blocked; several deadlines unreachable |
| Executed | Pass | engine validates before mutation; invariant rejects invalid state |
| Effective | Partial | overflow, dead-stock, setback and winter penalties are real; others are not |
| Observable / recoverable | Partial | rejection codes are specific (except the invariant rejection in STK-01); enabling tools present on most notices |
| Settled / durable | Pass | no cash/nutrient mint found; markers prevent double charge |
| Repeatable | Pass | 7-day turn and 24-haul caps reset per year |

## Verdict

**Partially functional** (source-only) — every audited failure path is non-destructive and most are recoverable, but the dispose invariant block, missing spreader gate, missing initial/notice deadlines and stored-mass reachability gaps remain.
