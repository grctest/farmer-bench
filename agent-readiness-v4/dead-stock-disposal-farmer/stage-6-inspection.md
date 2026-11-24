# Stage 6 — Inspection (v4, seed 1)

**Still-open (DS-04/DS-05/DS-10).** `src/farmbench/engine/waste-system.ts` still contains inspection helpers (`#wasteInspectionOutcome:539`, `#sampleWasteDutiesForInspection:474`, `WASTE_DUTY_REGULATIONS:381`, `#wasteDutyCostCents:97`, `#pollutionLiabilityCents:485`) with no live caller; `inspectionLotteryNight` in `finance-system.ts` is the crop-lot lottery, not waste. `NOTICE_TO_COMPLY_DAYS:25`, `#noticeToComplyDeadline:181`, `#noticeToComplyPassed:187`, and `#noticeFineCents:196` are still only exported through `src/farmbench/public/engine-operations.ts:245` with no notice entity accruing the fine. `SPILL_RESPONSE_HOURS`/`spillResponseMet` (`waste-system.ts:28,136`) are still unused by the nightly penalty, and `record_spill` still hardcodes `reportingThresholdStatus:'unconfigured'` (`src/farmbench/tools/registry/operations.ts`).

**Partial context.** `src/farmbench/engine/community.ts:413,433` reads a waste/spill count for community standing, so spills have some visibility — but the deadline, reportability, and rider liability remain unconsulted by tools.

**Agent impact.** There is no inspector to satisfy on the default path; the compliance stage is cosmetic. Source-verified, runtime not re-probed; no post-v3 fix landed.
