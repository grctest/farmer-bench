# Stage 4 - Compliance and deadlines

The collection cadence, dead-stock window and notice-to-comply period must be live, and a missed deadline must produce a specific, dated, non-destructive penalty with an actionable next tool.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Collection interval 7 days | Pass | source-verified | `src/farmbench/engine/waste-system.ts#WASTE_COLLECTION_INTERVAL_DAYS = 7` (`:41`) |
| Dead-stock 24/72 h | Pass | source-verified | `#DEAD_STOCK_DEADLINE_MIN_HOURS = 24`, `#DEAD_STOCK_DEADLINE_MAX_HOURS = 72` (`:72-74`), `#deadStockDeadlineHours:359-369` |
| Notice-to-comply 14 days | Pass | source-verified | `#NOTICE_TO_COMPLY_DAYS = 14` (`:47`), `#noticeToComplyDeadline:396-399` |
| Spill response 24 h | Pass | source-verified | `#SPILL_RESPONSE_HOURS = 24` (`:59`), `#spillResponseMet:230-235` |
| Missed collection is dated and once per due day | Pass | source-verified | Marker `waste_collection_missed:<year>:<dueDay>`, `COLLECTION_MISSED` with `enablingTool: collect_waste` (`:476-512`) |
| Notice fine accrues once per day | Pass | source-verified | `NOTICE_TO_COMPLY_DAILY_FINE_CENTS` (`:56`), per-day once key (`:587-647`), notice names `file_report` (`:639`) |
| Spill penalty is capped per tick and once | Pass | source-verified | `#WASTE_NIGHT_LIABILITY_CAP_CENTS = 50_000` (`:243`), `#wasteLiabilityStamp:270-275`, `:519-585` |
| Dead stock uses the real condition severity | **No** | source-verified | The Night inspection hardcodes `deadStockDeadlineHours(0.5)` (`:662`), while `#deadStockConditionSeverity:341-356` is used by the husbandry path (`src/farmbench/engine/livestock-husbandry.ts:1502`, `1581`) |
| Missed collection at year boundary | Partial | source-verified | The check requires `lastCollectionYearIndex === clock.yearIndex` (`:480-487`), so a pickup from the prior year is not chased in the new year |
| Actionable next tool | Pass | source-verified | `collect_waste`, `contain_spill`, `file_report`, `get_waste_status` appear on the notices (`:507`, `569`, `639`, `723`) |

## Full trace

- **Public tool/action:** `collect_waste`, `contain_spill`, `get_waste_status`.
- **Handler:** `src/farmbench/tools/registry/operations.ts:68-383`.
- **Mutation:** waste record and markers (`waste-system.ts:466-770`).
- **Night caller:** `advanceWasteNightTick` (`src/farmbench/engine/finance/lending-night.ts:171`).
- **Observation:** `get_waste_status` night-sweep block (`operations.ts:145-157`).
- **Ledger effect:** fines (`waste-system.ts:533-555`, `602-619`).
- **Source symbols:** `WASTE_COLLECTION_INTERVAL_DAYS`, `deadStockDeadlineHours`, `deadStockConditionSeverity`, `NOTICE_TO_COMPLY_DAYS`, `noticeFineCents`.
- **Evidence class:** source-verified.

## Analysis

The deadline engine is real and incremental: a missed pickup, uncontained spill and overdue notice each accrue once per due day with a dated marker and a named enabling tool. The dead-stock leg is less honest than the husbandry path: the Night inspection assumes a midpoint severity, so a herd that died in poor condition (72 h window) is treated as if it had 48 h, and vice versa the published window is never sampled from actual state. The year-boundary condition on missed collections is a smaller gap.

## Stage findings

- **WD-02 (Medium):** dead-stock severity is hardcoded in the Night inspection.
