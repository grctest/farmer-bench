# Notice window

**Verdict: guarded.** A late non-crop notice is refused without a caller-controlled exception.

## Intent

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` publishes `CLAIM_NOTICE_DAYS = 30`; prompt §3.2 requires rejection of a late notice without a documented exception.

## Reality (source-verified)

- `src/farmbench/engine/non-crop-insurance.ts:100` — `CLAIM_NOTICE_DAYS = 30`; `:103` `claimNoticeMet(lossDay, reportedDay, noticeDays = CLAIM_NOTICE_DAYS)` requires safe-integer days and `reportedDay − lossDay <= noticeDays`.
- `src/farmbench/engine/disaster-aid.ts` — `DISASTER_AID_NOTICE_DAYS = 30`; `evaluateDisasterAid` returns `LATE_NOTICE` when `claimNoticeMet` fails.
- `src/farmbench/tools/registry/insurance.ts` — `claim_non_crop_loss` derives `reportedDay` from `state.clock.day`, reports caller `reportedDay` in `ignoredArgs`, and rejects a caller report date outside the current day as `VALIDATION_ERROR`. Callers cannot backdate.
- `src/farmbench/tools/tool-codes.ts` registers `CLAIM_LATE` as a domain rejection.

## Observed

Source-verified this pass: no exception path keyed by caller text was found in the claim handlers; no runtime notice probe was run.

## Classification

**Guarded.** Design note: no documented exception mechanism exists at all, so a genuinely excused late notice cannot be filed — conservative, not an exploit (OPEN Design finding).
