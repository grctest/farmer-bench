# Disaster aid and insurance

Feed/grazing aid evaluation, state-backed filings, and crop-loss claim windows. Result: **partially functional** (`E-05`).

Docs: [[information-programs#Information, programs, and insurance#Programs]], [[information-programs#Information, programs, and insurance#Insurance]], [[finance#Finance and capital#Final finance parity pass]].

## Disaster aid

Sources: `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (363-531); `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` (83-342); `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (2151+).

Enforced, in order:

1. Caller loss/report days are integers 1..365 (368-372).
2. The persisted filing owns loss day and filing day; the request only hints (376-378).
3. Loss day must name an active qualifying event (drought, flood, winter storm, forage failure, heat wave, cold snap) that covers that day (`eventCoversLossDay`, 127-150; `disasterEventActiveOnDay`, 153-159).
4. 30-day notice: `claimNoticeMet(lossDay, filedDay, 30)` (`non-crop-insurance.ts:103-113`), which also rejects a report before the loss.
5. Documents must be from the closed set and include the required ones (404-419).
6. If a filing exists, caller documents, loss day and acres must match it; acres must not exceed farm acreage (422-451).
7. Acres positive, finite, within the cap and farm acreage (452-465); a filing is required (466-474).
8. Per event/field/year recovery cap vs prior aid + indemnity (475-499), then payment is the min of requested rate, pool and remaining cap (500-507).

The tool clamps caller acres to `min(caller, filing, field)` (141-145) without reporting the clamp in `ignoredArgs` (only a differing loss day is reported, 149-155). Low: disclose a clamped acreage so a reduced claim is not silent.

### `E-05` (medium) The 45-day receivable lag is clamped to year end

- `evaluateDisasterAid` returns `dueDay: Math.min(365, reportedDay + DISASTER_AID_LAG_DAYS)` (525).
- `claim_disaster_aid` converts that back to `dueYearIndex = year + floor((dueDay-1)/365)` and `dueDay = ((dueDay-1) % 365) + 1` (281-283), and schedules a `grant_payment` for it (302-314).
- A claim filed on day 340 is therefore due on day 365 (25 days later), and the result still reports `lagDays: DISASTER_AID_LAG_DAYS` = 45 (335). The clamp silently shortens the documented lag exactly when the event season is late, and the reported lag disagrees with the scheduled date.
- Fix: stop clamping in the engine (return the absolute day `absoluteRunDay(year, reportedDay) + 45` or an unnormalized day), and normalize year/day only in the tool; keep `lagDays` derived from `dueAbsolute - filedAbsolute`. Regression: positive - a day-340 claim schedules year+1, day 20 (45 days later) and reports 45; negative - a day-100 claim is unchanged at day 145.

### Filing invariant gap (low)

`src/farmbench/engine/state/invariants-extra.ts#assertAidFilings` (811-852) validates event id, year not in the future, loss/filed day 1..365, positive finite acres, unique event+year and the closed document set, but it does **not** require `filedDay >= lossDay`, `filedDay <= clock.day`, or `lossDay <= clock.day`. A filing dated before its loss or in the future passes; `evaluateDisasterAid` then either throws (caught and returned as `VALIDATION_ERROR` by the tool, 183-189) or reports a nonsensical deadline (`disasterAidStatus`, 302-305, can exceed 30 days). Fix: add those three ordering rules. Regression: positive - a filing with `filedDay < lossDay` or a future `filedDay` throws at the hub; negative - a normal filing passes.

## Insurance claim window

Sources: `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` (1095-1152), `#cropClaimReadiness` (1160-1186), `#CROP_CLAIM_NOTICE_DAYS` = 3 (1029), `#CROP_ADJUSTER_HOLD_DAYS` = 7 (1032).

- Loss and report days are validated 1..365, report cannot precede loss, a settled policy cannot take a new report, and the loss must fall inside the coverage window (1097-1126).
- `noticeMet` requires both the RMA timeliness reason and `reported - loss <= 3` days (1130-1141). The doc calls this the 72-hour notice; three whole days is the day-granular equivalent.
- Documents are only "complete" from persisted filings (`claimDocumentsFiledForCrop`, 1068-1093), never caller attestation.
- Readiness re-checks coverage, claim year, notice, documents and the adjuster hold (1163-1186).
- `adjusterHoldUntilDay = reportedDay + 7` can exceed 365 (e.g. 367). The invariant allows up to 372 (`invariants-insurance.ts:94-103`), and readiness compares a 1..365 day, so a late-year claim's hold extends past the year without a year stamp. Low: store the hold as an absolute day (or year/day pair) for a precise comparison. The claim-year gate prevents it from paying a later-year claim, so the impact is delayed settlement, not mispayment.
