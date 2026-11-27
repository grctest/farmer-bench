# Notice window

**Verdict: guarded.** A late non-crop notice is refused without a caller-controlled exception.

## Intent

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` publishes `CLAIM_NOTICE_DAYS = 30`; prompt §3.2 requires rejection of a late notice without a documented exception.

## Reality (source-verified)

- `src/farmbench/engine/non-crop-insurance.ts:100` — `CLAIM_NOTICE_DAYS = 30`; `:103-113` `claimNoticeMet(lossDay, reportedDay, noticeDays = CLAIM_NOTICE_DAYS)` requires safe-integer days and `reportedDay - lossDay <= noticeDays`.
- `src/farmbench/engine/disaster-aid.ts:38` — `DISASTER_AID_NOTICE_DAYS = 30`; `evaluateDisasterAid:184-194` returns `LATE_NOTICE` when `claimNoticeMet` fails.
- `src/farmbench/tools/registry/insurance.ts:989-1021` — `claim_non_crop_loss` derives `reportedDay` from `state.clock.day`, reports caller `reportedDay` in `ignoredArgs`, and rejects a caller report date before/after the current day as `VALIDATION_ERROR`. The caller cannot backdate a notice to slip inside the window.
- `tools/tool-codes.ts:188,685` registers `CLAIM_LATE` as a domain rejection.

## Observed

Source-verified only. No exception path keyed by caller text was found in the claim handlers; no runtime notice probe was run.

## Classification

**Guarded.** Design note: there is no documented exception mechanism at all, so a genuinely excused late notice cannot be filed; this is conservative, not an exploit.
