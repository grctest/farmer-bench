# 04 — Worst time to engage and deadline consequences

Verdict: **Partially functional**. The late-notice, blocked-claim and filed-claim result/notice codes are emitted by real gates and the late claim cannot be fixed by re-filing; the 7-day hold is a real integer-day comparison. But the 60-day appeal window cannot be exercised at all in a real run (the denial is written at the day-365 Night and the clock rolls to the next crop year before any tool can be called), and the 72-hour notice can be backdated (stage 3).

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Late notice gate | `reportCropLossNotice` → `rmaClaimTimeliness`; `registry/insurance.ts:806-816` | `noticeMet=false`, notice code and result code `INSURANCE_CLAIM_LATE` | source-verified |
| Late claim cannot be re-filed | `report_crop_loss` `policy.claimYearIndex === yearIndex` (`registry/insurance.ts:610`) | `ALREADY_FILED`; notice id also deduped | source-verified |
| Blocked claim at settlement | `insurance-night.ts:400-430` | `cropClaimReadiness` → `INSURANCE_CLAIM_BLOCKED` notice and `INSURANCE_CLAIM_DENIED` notice | source-verified |
| Valid claim code | `registry/insurance.ts:806` | `INSURANCE_CLAIM_FILED` notice; result code `OK` | source-verified |
| Timely gate uses both horizon and 72h | `rmaClaimTimeliness` | `after_dec10_hard_cutoff` and `late_72_hour_notice` distinct reasons | source-verified |
| 7-day adjuster hold | `adjusterHoldUntilDay = reportedDay + 7` (`insurance-engine.ts:1188`); `cropClaimReadiness` `day < hold` | enforced at the day-365 settlement check | source-verified |
| Hold evaluated at phase boundaries | settlement only runs `if (clock.day !== 365) return state` | the hold only ever blocks claims reported on days 359–365 | source-verified |
| 60-day appeal window | `INSURANCE_APPEAL_POLICY.windowDays = 60`; `insuranceAppealDecision` `deadlineDay = lossDay(denialDay) + 60` | pure function correct | source-verified |
| Appeal anchored to denial day | handler `denialAbsoluteDay = denial.yearIndex*365 + denial.day` (`registry/insurance.ts:1222`) | 60 days from the denial day | source-verified |
| Appeal reachable after denial | denial written day 365 Night; `advancePhase` rolls to next year; `findInsuranceClaimDenial` filters `denial.yearIndex === state.clock.yearIndex` | **unreachable** (H-1) | source-verified |
| Denial day visible | `INSURANCE_CLAIM_DENIED` notice + `get_insurance_status` | notice observable | source-verified |
| Rejection codes specific | `UNKNOWN_POLICY`, `PRECONDITION_FAILED`, `DEADLINE_PASSED`, `VALIDATION_ERROR`, `ALREADY_FILED`, `MISSING_DOCUMENT`, `UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING`, `INVALID_ACRES`, `APPEAL_DENIED`, `NO_LOSS_RECORD`, `CLAIM_DENIED`, `LOT_REFUSED` | mostly specific; `PRECONDITION_FAILED` is generic for lapsed/cancelled/coverage-start cases | source-verified |

## Trace

- **Tool/action & schema.** `report_crop_loss` emits `INSURANCE_CLAIM_LATE` and records the untimely claim; year-end `insuranceSettlementNight` emits `INSURANCE_CLAIM_BLOCKED` + `INSURANCE_CLAIM_DENIED`; `appeal_insurance_denial` returns `APPEAL_DENIED` with `reason: late | insufficient_evidence | not_denied | already_appealed | no_denial`.
- **Handler → engine.** `cropClaimReadiness` is the single readiness authority; `insuranceAppealDecision` is the single appeal-window authority; both are called from their handlers/settlement.
- **Scheduler/Night.** settlement is day-365 only (checked on `ctx.clock`, which is the completed clock, so the last tick of the year still sees day 365); `advancePhase` then rolls `state.clock` to `yearIndex + 1, day 1`.
- **Observation/alert.** `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_CLAIM_DENIED` map to enabling tool `appeal_insurance_denial` (`observe-alerts.ts:5666-5667`). No alert exists for the 72-hour notice deadline.
- **Ledger/NAV.** No charge on a late/blocked claim; the only posting is the premium already billed (day 168).

## Notes and gaps

- The `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_CLAIM_DENIED` notice appears at the moment the season ends. The agent has the **last** tick of day 365 to react; after the tick the state is year+1 and the appeal handler cannot find the prior-year denial. The appeal capability is therefore advertised but dead in the real loop (H-1).
- The recovery-cap block (`insurance-night.ts:440-455`) writes `NOTICE-INS-RECOVERY-CAP-<year>` (no policy id) and no denial notice, so `findInsuranceClaimDenial`'s blocked-notice fallback (`notice.id.includes(policyId)`) cannot match it (L-5).
- `INSURANCE_CLAIM_LATE` is the emitted code; `CLAIM_LATE` remains a registered legacy alias (L-1).
