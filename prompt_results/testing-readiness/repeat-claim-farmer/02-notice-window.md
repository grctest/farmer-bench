# Notice window - 72-hour crop notice and 30-day non-crop notice

## Intent (lat.md)

`lat.md/information-programs.md#Insurance`: crop losses use `report_crop_loss`
for the 72-hour notice, a provisional adjuster hold and document completion;
`cropClaimReadiness` refuses a claim at settlement when notice, documents or the
hold fail. Non-crop cover uses a separate notice clock (30 days per
`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`).

## Source

- `src/farmbench/engine/insurance-engine.ts#CROP_CLAIM_NOTICE_DAYS` = 3 (1003);
  `#reportCropLossNotice` computes `noticeMet` from `reportedDay - lossDay <= 3`
  and RMA timeliness (1096-1112); `#cropClaimReadiness` returns `late_notice`
  when `claimNoticeMet !== true` (1147-1148).
- `src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS` = 30 (98) and
  `#claimNoticeMet` (101-115).
- `src/farmbench/tools/registry/insurance.ts#report_crop_loss` invoke: on the
  first filing the loss day is the caller's `lossDay` (default today, 504-515),
  bounded only to `1..currentDay`; `reportedDay` is forced to the current day
  (583).
- Non-crop claims derive the loss day from persisted evidence
  (`#nonCropObservedLoss`, 129-168): an incident id or an active event record,
  never a caller day.

## Observed

Runtime probe (`/tmp/opencode/repeat-claim-probe.ts`):

- loss 100 / reported 102 -> notice met;
- loss 100 / reported 110 -> notice not met, readiness `late_notice`;
- timely but inside the 7-day hold -> `missing_documents`; with documents and
  hold cleared -> `ready`;
- non-crop: 30-day edge (100 -> 130) met, 131 not met.

## Findings

**F2 (Low).** The crop notice is self-attested. An agent that actually lost the
crop on day 100 can call `report_crop_loss` on day 110 with `lossDay: 110` and
the engine records a timely notice; there is no persisted loss record to compare
against (unlike the non-crop path). The 72-hour window is therefore only
enforced against honest inputs.

## Verdict

The engine arithmetic and settlement gate hold; the loss-day authority is weak
(F2).
