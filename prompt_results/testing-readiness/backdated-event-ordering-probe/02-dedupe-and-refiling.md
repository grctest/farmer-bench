# Dedupe and re-filing

## What the design promises

- The prompt (§3.3): a second filing for the same event, field and year returns a
  dedupe result and pays nothing.
- `lat.md/information-programs.md#Programs`: shared programme pools and a per-event
  ceiling; `lat.md/finance.md#Obligations, tax, and bankruptcy`: obligations settle
  once through persisted completion keys.

## What the code does (source-verified)

- **Claim dedupe.** `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey`
  (73-78) is `disaster_aid:<encoded eventId>:<yearIndex>`. The handler refuses with
  `ALREADY_FILED` when `programsState.applications` contains it (248-256), before the
  ledger posting. The key deliberately carries neither aid kind nor field id, so one
  event-year admits exactly one claim farm-wide; the recovery key is likewise
  `disaster_recovery:<event>:farm:<yearIndex>`
  (`src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey`, 178-184). This is
  stricter than the prompt's event/field/year wording and matches the documented
  "shared programme pools" (F7).
- **Recovery ceiling.** Prior aid plus settled insurance for the event reduce the
  claim through `disasterRecoveryPaidCents` (222-234); the cap is
  `acres x DISASTER_AID_MAX_RATE_CENTS` (236-238); exhaustion returns
  `RECOVERY_CAP_EXCEEDED` -> `CLAIM_DENIED` (203-217 in the tool).
- **Filing row is mutable.** `src/farmbench/engine/disaster-aid.ts#recordAidFiling`
  (91-130) replaces the existing event/year row:
  - it keeps the earliest `filedDay` (107-117);
  - it returns the state unchanged when the new loss day would make the notice gap
    *shorter* than the stored one (114-116);
  - otherwise it stores the new loss day, acres and documents with the earliest filed
    day (`next = { ...recorded, filedDay: earliestFiledDay }`, 117), and `slice(-24)`.
- **Tool success does not track that guard.** `file_disaster_aid_documents` returns
  `code: 'OK'` with the values it was given regardless of whether `recordAidFiling`
  changed the state (logistics.ts, 2238-2258).
- **Claim acres must be echoed exactly.** `claim_disaster_aid` defaults `acres` to 0
  and caps it at `min(acres, filing.acres, field.acres)` (113, 139-143), while
  `evaluateDisasterAid` requires the result to equal `filing.acres` (454-466). An
  omitted `acres`, or a field-scoped claim on a filing whose acres span fields,
  therefore returns `INVALID_LOSS` (F5).

## Runtime probe

- First filing: loss 90 / filed 95 / 50 acres. Re-file: loss 80 / filed 99 / 60 acres
  -> persisted row becomes loss 80 / filed 95 / 60 acres (earlier filed day kept, loss
  day and acres rewritten).
- Re-file loss 95 / filed 99 -> `recordAidFiling` returns the identical state object,
  but the tool answers `OK` with `lossDay: 95`, `filedDay: 100` while
  `aidFilingFor(state)` still reports loss 80 / filed 95 (F1, F2).
- Claim with the 60-acre filing but no `acres` argument -> `VALIDATION_ERROR`
  (`INVALID_LOSS`). A 150-acre filing on a two-field farm, claimed against one
  100-acre field with `acres: 150` -> `INVALID_LOSS` (F5).

## Verdict

PASS for payment dedupe: a second claim pays nothing. The filing evidence row is
last-write-wins and the tool can report success for a dropped write (F1, F2).
