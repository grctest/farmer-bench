# Gate 7 — Recoverable at real cost

**Verdict: Fully functional (source-verified).**

Treatment, diagnostic, isolation, disposal and depopulation are priced once and bounded; history remains.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `manage_livestock` (treat), `husbandry_task` (vet/inspect), `manage_waste` (dispose) |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `livestock-health.ts#recordTreatment`; `waste-system.ts#chargeWasteDuty` |
| Scheduler / Night caller | Night tick |
| Persisted state | `HerdState.treatments`, lot hold, dead-stock records |
| Observation / alert | withdrawal countdown |
| Recovery action | treatment/diagnostic/vaccination/isolation/disposal |
| Buyer / disposal gate | withdrawal block until expiry |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Evidence class | source-verified |

## Notes
`recordTreatment` mints a deterministic id (`TRT-<group>-<tick>[-suffix]`) and validates withdrawal ticks
(`livestock-health.ts:143-171`), so a retry is the same course. `chargeWasteDuty` posts the published
handling cost once per duty (`waste-system.ts:172-190`). Disposal does not clear the disease history.
