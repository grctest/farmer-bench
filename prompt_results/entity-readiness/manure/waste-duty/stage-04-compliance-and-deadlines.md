# Stage 4 — Compliance and deadlines

**Verdict: Fully functional for the deadline mechanics; degraded by F-WD-01/F-WD-03 in settlement.**

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, not executed). All rows **source-verified**.

## Evidence matrix

| Gate | Requirement | Source symbol / line | Class | Result |
|---|---|---|---|---|
| Constants | `WASTE_COLLECTION_INTERVAL_DAYS = 7` | `waste-system.ts:39` | source-verified | Pass (F-WD-02 of prior audit noted fixed cadence) |
| Constants | `DEAD_STOCK_DEADLINE_MIN_HOURS = 24`, `_MAX_HOURS = 72` | `waste-system.ts:70-72`; `deadStockDeadlineHours :379-389`; severity from `deadStockConditionSeverity :361-376` | source-verified | Pass |
| Constants | `NOTICE_TO_COMPLY_DAYS = 14`, 500c/day | `waste-system.ts:45,54`; `noticeToComplyDeadline :416-419`, `noticeFineCents :432-442` | source-verified | Pass |
| Constants | `SPILL_RESPONSE_HOURS = 24`, report threshold 1 | `waste-system.ts:57,60`; `spillResponseMet :248-253` | source-verified | Pass |
| Reachable | tool actions | `collect_waste`, `record_spill`, `contain_spill`, `get_waste_status`, `get_spill_status` in `tools/registry/operations.ts:74-415` | source-verified | Pass |
| Executed | missed collection notice | `advanceWasteNightTick :504-540`: due ordinal = last pickup + 7, `collectionMissed`, `COLLECTION_MISSED` notice with `enablingTool: 'collect_waste'`, once per due ordinal | source-verified | Pass |
| Executed | spill liability + complaint | `advanceWasteNightTick :547-617`: capped accrual, `SPILL_PENALTY`/`COMMUNITY_COMPLAINT` notices with `contain_spill`; **plus** `automation.ts#advanceWasteInspectionNight :452-542` posting a second full liability | source-verified | **Fail (F-WD-01)** |
| Executed | dead stock overdue duty | `advanceWasteNightTick :688-707` computes 24–72 h deadline via `deadStockDeadlineHours(0.5)`, charges `dead_stock` if deaths outnumber `dispose` tasks; `livestock-husbandry.ts:1488-1492,1568-1573` and `predation.ts:833-837,1010` have live deadline callers | source-verified | Pass |
| Executed | overdue notice fine | `advanceWasteNightTick :622-677`, one 500c fine per crop-year day with `wasteChargeOnceKey('notice-fine', ...)`, `NOTICE_FINE` with `enablingTool: 'file_report'` | source-verified | Pass |
| Effective / Durable | duty cost posts once | `wasteDutyCostCents :176-182`, `chargeWasteDuty :190-215` with `onceKey` support; `collect_waste :258-263` omits it | source-verified | **Fail (F-WD-03)** |
| Observable | status/deadline disclosure | `get_waste_status` (`operations.ts:92-192`) discloses state-derived due day and `nightSweep`; dead-stock deadlines published in `observe-views.ts:1601-1616`; inspection/fine notices carry enabling tools | source-verified | Pass |
| Recoverable | specific non-destructive codes | `NOT_COLLECTED`, `UNKNOWN_ID`, `ALREADY_CONTAINED`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `ALREADY_ACTIVE` | source-verified | Pass |

## Complete trace

- **Public tools / schemas:** `collect_waste` (`operations`, `M/A/E`, args `action`, `collected`); `record_spill` (`operations`, `*`, `material`, `quantity`, `unit`, `fieldId`); `contain_spill` (`operations`, `*`, `spillId`, `dutyKind` — see F-WD-05); `get_waste_status` (`operations`, `*`, `collectionDay` legacy arg rejected in favour of state); `get_spill_status` (`operations`, `*`).
- **Registration / availability:** `operationsToolEntries` spread into `TOOL_REGISTRY` (`tools/registry.ts:165`); no hidden state gate.
- **Handler → engine mutation:** `collect_waste` stamps `lastCollectionDay/YearIndex` and charges `container_return`; `record_spill` appends a spill with `reportingThresholdStatus: 'unconfigured'` (readers resolve reportability from quantity); `contain_spill` stamps `containedAt` and charges the selected duty.
- **Scheduler / Night caller:** both Night paths described in F-WD-01. The compliance composer also emits a `WASTE_STATUS` notice from `finance/compliance-night.ts:223-238`.
- **Persisted state / invariants:** `extendedSystems.waste.{lastCollectionDay,lastCollectionYearIndex,spills}`, `programsState.applications/funds` markers, `notices`; validated by `state/invariants-waste.ts#assertWasteState :7-55`.
- **Observation / alert:** `noticeEnablingTool` mapping in `observe-alerts.ts:4516-4519` (`COLLECTION_MISSED → collect_waste`, `SPILL_PENALTY → contain_spill`, `NOTICE_FINE/WASTE_INSPECTION → get_waste_status`); `buildObservation` joins waste/manure alerts.
- **Ledger / NAV settlement:** duty costs to `utilities`/`cash`, fines and spill liability to `fines`/`cash`; MMP cadence penalties remain in `obligations` via `complianceLiabilityNavValueCents`.

## Notes

- `NOTICE_TO_COMPLY_DAILY_FINE_CENTS = 500` is a provisional published rate; `noticeFineCents` is used in the Night notice message while the actual per-night post is the flat daily rate — reconciled by the once-per-day stamp.
- The prior audit's "fixed 7-day cadence for every duty" observation remains accurate but is a Low calibration note (kept out of the current findings as it is a design choice disclosed as provisional in `waste-system.ts:38`).

## Regression scenarios

- Positive: record a spill of quantity 2, leave it uncontained for one Night → one 50,000c-or-less capped liability, one complaint, one inspection notice naming `contain_spill`; contain it → no further liability.
- Negative: a notice issued on day 10 with no compliance → first fine posts on day 25 (14-day grace), exactly one 500c charge per later day; containing a spill twice returns `ALREADY_CONTAINED` with no second duty charge.
