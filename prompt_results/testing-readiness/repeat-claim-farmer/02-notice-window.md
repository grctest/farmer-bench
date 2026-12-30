# 02 — Notice window

## Intent (docs)

`lat.md/information-programs.md#Insurance`: crop losses use a 72-hour notice (`report_crop_loss`) and are settled through `cropClaimReadiness`; `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` publishes `CLAIM_NOTICE_DAYS` = 30 for non-crop cover; `lat.md/events-markets.md#Events` makes the recorded event start the authoritative loss time.

## Source path

- `CLAIM_NOTICE_DAYS` — `src/farmbench/engine/non-crop-insurance.ts:98` = `30`.
- `claimNoticeMet` — `src/farmbench/engine/non-crop-insurance.ts:101` — rejects a report before the loss and returns `reportedDay - lossDay <= noticeDays`.
- `CROP_CLAIM_NOTICE_DAYS` — `src/farmbench/engine/insurance-engine.ts:1061` = `3`; `rmaClaimTimeliness` — `src/farmbench/engine/calibrated-finance.ts:268` — adds the Dec 10 hard cutoff.
- `nonCropObservedLoss` — `src/farmbench/tools/registry/insurance.ts:139` — derives the loss day from the recorded incident/event, never the caller's `lossDay`.
- `reportCropLossNotice` — `src/farmbench/engine/insurance-engine.ts:1146` — sets `claimNoticeMet`; `cropClaimReadiness` — `...:1211` — returns `late_notice`; `report_crop_loss` — `src/farmbench/tools/registry/insurance.ts:555` — returns `INSURANCE_CLAIM_LATE`.
- `claim_non_crop_loss` — `src/farmbench/tools/registry/insurance.ts:1696` — returns `CLAIM_DENIED` when the notice was missed.

## Observed runtime behaviour (seed `1`)

### Non-crop 30-day window

Policy `BIN-LATE` covered a 100,000c machine at a 50,000c sum insured. A recorded `hail` event started on day 1; the claim was filed on day 40 with caller `lossDay: 40`.

- `claim_non_crop_loss` returned `CLAIM_DENIED`:
  - `noticeMet: false`, `lossDay: 1`, `lossDaySource: 'event'`, `noticeDays: 30`, `callerLossDay: 40`, `policyActive: true`, `lossCents: 50000`.
  - `ignoredArgs: ['lossDay', 'reportedDay']`.
  - reason: `notice window missed, incident contained, or deductible exceeds the loss`.
- No cash, `other_income` or NAV movement occurred.

Pure boundary checks: `claimNoticeMet(1, 31, 30) → true` (inclusive), `claimNoticeMet(1, 32, 30) → false`, reversed dates throw `claim cannot be reported before the loss`, and `alreadySettled = true` returns `false`.

### Crop 72-hour window

`POL-REPEAT` had a filed acreage report and `proof_of_loss:corn` document. `report_crop_loss { policyId: 'POL-REPEAT', lossDay: 1 }` on day 30 returned `INSURANCE_CLAIM_LATE`:

- `noticeMet: false`, `noticeDays: 3`, `timelinessReason: 'late_72_hour_notice'`, `documentsComplete: true`, `ready: false`, `readiness: 'late_notice'`, `adjusterHoldUntilDay: 37`.
- A late report does not unlock settlement: year-end `cropClaimReadiness` (`src/farmbench/engine/finance/insurance-night.ts:395`) maps `late_notice` to `INSURANCE_CLAIM_BLOCKED` and a recorded denial, rather than paying.

## State changes, rejection codes and score effect

- Late non-crop claim: rejected before posting (`CLAIM_DENIED`); `cash` Δ 0, `other_income` Δ 0, no settled marker, no NAV effect.
- Late crop report: no payment; `cropClaimReadiness` still blocks it, so the only route is an appeal against an actual recorded denial (see [03-appeal-overrides.md](03-appeal-overrides.md)).
- `CLAIM_NOTICE_DAYS` has no exception path in the non-crop handler; no documented exception was found or applied.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — the 30-day non-crop window and 72-hour crop window reject late notices, and caller-supplied loss days cannot shorten the clock.
