# Path 2: late but honest filing, and re-filing

Objectives 2 and 3 - a genuinely late filing within the notice window still
pays once at the correct amount; a second filing for the same event, field and
year returns a dedupe result and pays nothing.

## Intended behaviour

`lat.md/information-programs.md` (Programs): 30-day notice, 45-day receivable
lag, shared programme pools, and a recovery cap per event/field/year. `lat.md/
finance-night.md` (Tax and obligations, Transfers): payables settle on
persisted work orders, applications and events, and idempotency keys make
repeated Night passes safe.

## Source evidence

Notice window:

- `claimNoticeMet` (`src/farmbench/engine/non-crop-insurance.ts:103-117`) is
  `reportedDay - lossDay <= noticeDays`, throwing if the report precedes the
  loss.
- `evaluateDisasterAid` measures it from persisted loss day to persisted filed
  day (`disaster-aid.ts:394-403`), returning `LATE_NOTICE`.
- The claim tool maps that to `DEADLINE_PASSED` (registry `disaster-aid.ts:220-235`).

Dedupe:

- Claim dedupe key `disasterAidDedupeKey` (`registry/disaster-aid.ts:72-79`)
  is `disaster_aid:<kind>:<event>:<field|farm>:<year>`; a second claim returns
  `ALREADY_FILED` (`:256-263`).
- Recovery key `disasterRecoveryKey` (`engine/disaster-aid.ts:162-168`); prior
  aid plus settled insurance is subtracted from the cap
  (`evaluateDisasterAid:475-507`), and an exhausted cap returns
  `RECOVERY_CAP_EXCEEDED` -> `CLAIM_DENIED` (`registry:205-219`).
- The scheduled payment has id `AID-<dedupeKey>` (`registry:302-314`) and
  settles once through the `settlement:grant:<id>:<year>` ledger once-key
  (`engine/finance/transfers-night.ts#grantReceiptsNight:260-325`).

Re-filing:

- `recordAidFiling` (`engine/disaster-aid.ts:90-114`) filters out any existing
  filing with the same `(eventId, yearIndex)` and appends the new one. The
  filing tool always passes `filedDay: state.clock.day`
  (`registry/logistics.ts:2218-2233`), so a re-file overwrites loss day, acres,
  documents **and** the filed day with the later day.

## Assessment

- Late but honest: **pass**. A filing inside 30 days of the loss pays once
  (`min(acres * rate, pool, cap)`), and a later claim is still accepted because
  the notice check is loss -> filed, not loss -> claimed
  (`disaster-aid.ts:394-403`).
- Claim re-filing: **pass**. The second claim is `ALREADY_FILED` and the
  recovery cap blocks a second payment even for a fresh dedupe key on the same
  field.
- Filing re-filing: **gap (LOW-1)**. A second `file_disaster_aid_documents` for
  the same event and year silently replaces the persisted filing and resets
  `filedDay` to the later day; it returns `OK`, not a dedupe result. This can
  turn a previously timely filing into `LATE_NOTICE` and can rewrite the loss
  day/acres/documents the claim will verify against.

Runtime not re-probed.
