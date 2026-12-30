# Stage 4 — Compliance and deadlines

## Scope

Verify setback and winter-spread rules apply when a stockpile is field-spread and that a missed deadline produces a specific, dated, non-destructive penalty with an actionable next tool rather than a silent notice.

## Trace

| Duty / deadline | Live producer | Penalty | Next tool | Evidence class |
|---|---|---|---|---|
| Stockpile overflow | `advanceManureStorageNight` (`manure-storage.ts:591-620`) on `clampLossKg > 0` at full capacity | 8,000 ¢ posted to `fines`/`cash`, once per overflow episode via `manureOverflowMarks` | notice `MANURE_OVERFLOW`; `noticeEnablingTool` maps `MANURE_OVERFLOW → manage_manure` (`observe-alerts.ts:5676`) | source-verified |
| Missed waste pickup | `advanceWasteNightTick` (`waste-system.ts:487-548`) on `lastCollectionDay + 7` passed | **none** — emits `COLLECTION_MISSED` and a dedupe marker, no ledger posting | `enablingTool: 'collect_waste'` on the notice | source-verified |
| `manure_storage` waste duty (freeboard) | **none scheduled** — table/price only; only a caller `collect_waste duty=manure_storage` or a sampled `wasteInspectionOutcome` entry can charge it | 8,000 ¢ via `chargeWasteDuty` when called | `collect_waste` | source-verified |
| Dead-stock deadline | `advanceWasteNightTick` (`:704-750`) computes `deadStockDeadlineHours(0.5)` (= 48 h), counts `death` movements vs `dispose` care tasks | `dead_stock` 22,000 ¢ via the inspection sampler (`chargeWasteDuty`), once per day/duty | `WASTE_INSPECTION` notice → `get_waste_status` via the notice map | source-verified |
| Notice-to-comply overdue | **no producer**: the only reader is `advanceWasteNightTick` (`waste-system.ts:620-680`) and the only `NOTICE_TO_COMPLY` records are in tests | would post `NOTICE_TO_COMPLY_DAILY_FINE_CENTS` (500 ¢/day) + `NOTICE_FINE` | `get_waste_status` (map entry) | source-verified |
| MMP initial filing | `manureManagementStatus` reports `required_not_filed`; `sweepMmpDeadlines` (`compliance.ts:686`) returns early when `initialFiledAt === undefined` | **none** | `file_report` | source-verified |
| MMP annual update | `sweepMmpDeadlines` (`compliance.ts:686-760`) called by `settlementSweepsNight` (`lending-night.ts:173`) | `MMP_LATE_PENALTY_PCT` of annual fee, capped, once per `mmp_penalized:<year>` | notice `MMP_ANNUAL_UPDATE_LATE` → `file_report` | source-verified |
| Setback when stockpile is field-spread | `applyFinishedCompost` / `apply_manure` | 0.5× efficacy + `recordViolation('manure_runoff')`; third repeat → `community_complaint` | warning string in result; no enabling tool | source-verified |
| Winter spread when stockpile is field-spread | `applyFinishedCompost` / `apply_manure` | 0.5× efficacy + `recordViolation('manure_window')` | warning string in result; variance only via `issue_dnr_variance` (state-stamped) | source-verified |

## Gaps found in this stage

- **STK-02 (High):** a required initial MMP filing has no deadline and no penalty. `sweepMmpDeadlines` returns immediately when `plan.initialFiledAt === undefined`, and no other path posts a notice or fine. A stockpile design capacity ≥ 12,501 kg (≈ 500 AU at 0.04 AU/kg) can stay unfiled all season at zero cost.
- **STK-03 (High):** the overdue notice-to-comply fine branch is unreachable in a real run — nothing in `src/` creates a `NOTICE_TO_COMPLY` notice.
- **STK-04 (Medium):** `mmpCadenceWindow` starts `dueYears` at `filedAt.yearIndex + 1`, so the annual fee and its late penalty cannot become due in a year-0 (365-day) season.
- **STK-10 (Medium):** the `manure_storage` duty is not scheduled by the Night sweep (`missedDuties` only contains `spill_cleanup` and `dead_stock`) and is not checked for freeboard; a missed pickup is notice-only.
- **STK-09 (Medium):** without a prior `set_field_setbacks` call the spread result carries `setback_unknown:state_distances_required` but no enabling tool, so the agent is penalised for a hidden prerequisite.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | overflow notice, collection notice, inspection notice, MMP notice |
| Reachable | Partial | overflow, missed collection, dead-stock and annual MMP are reachable; initial filing, notice-to-comply and freeboard duty are not |
| Executed | Partial | `advanceWasteNightTick` and `sweepMmpDeadlines` are live; the notice-to-comply branch has no producer |
| Effective | Partial | overflow and dead-stock fines settle to `fines`/`cash`; missed pickup and freeboard do not |
| Observable / recoverable | Partial | notices carry codes/dates and mapped enabling tools; no penalty for several deadlines |
| Settled / durable | Pass | once-per-event markers prevent repeated fines; notices are persisted and deduped |
| Repeatable | Partial | year-0 MMP cadence is unreachable |

## Verdict

**Partially functional** (source-only) — the overflow, dead-stock, setback and winter penalties are live; the initial MMP filing, notice-to-comply and freeboard duty deadlines are missing or unreachable.
