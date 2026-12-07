# Stage: standstill authority

Traces `orderStandstill` and the standstill window.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `report_disease` action (`registry-livestock-followups.ts#reportDiseaseFollowup`). | source-verified |
| Reachable | Yes | Requires a live outbreak or, for HPAI, an approved evidence artifact (`registry-livestock-followups.ts:397-419`). | source-verified |
| Executed | Yes | `orderStandstill` (`livestock-reportable.ts:201-269`). | source-verified |
| Effective | Yes | `REPORTABLE_STANDSTILL_DAYS` is `30` (`livestock-reportable.ts:48`); standstill cannot be shortened by caller `standstillDays` for calibrated reportables (`ignoredArgs`, `205-227`, `265`). | source-verified |
| Observable / recoverable | Yes | `standstillStatus` (`284-309`); disease `daysRemaining` counted down on Night. | source-verified |
| Settled / durable | Yes | `HerdDiseaseState` persists `quarantined`, `daysRemaining`, `controlZoneMiles` (`245-252`). | source-verified |
| Repeatable / economical | Yes | Control zone `6.2` miles from calibrated response (`calibrated-livestock.ts:486`). | source-verified |

## Trace

- **Handler:** `orderStandstill` (`livestock-reportable.ts:201-269`).
- **Ignored caller args:** `standstillDays` is echoed as ignored for calibrated reportables (`205-207`, `265`).
- **Mutation:** herd `disease` with `quarantined: true`, `daysRemaining`, `controlZoneMiles` for poultry HPAI (`245-252`).
- **Night caller:** disease day counter advances on the livestock Night tick.

## Result

The standstill is authoritative: a caller cannot shorten it, and it persists through the full window. **Stage fully functional.**
