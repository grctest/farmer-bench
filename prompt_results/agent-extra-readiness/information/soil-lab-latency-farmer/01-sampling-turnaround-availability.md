# Stages 1-3 — Sampling, turnaround, availability gate

## Stage 1: does `soil_test` charge the composite cost and record sampling conditions?

**Yes.** The `soil_test` handler (`tools/registry/field-work.ts:1032-1360`) validates the
field, mode and zone, derives conditions from state via
`field-work-advisory.ts#soilTestSamplingConditions` (`291-359`), creates the record, charges
`test.costCents` to the ledger (`Soil testing` / `professional_fees` → `cash`,
`field-work.ts:1225-1250`), and optionally charges a bound worker's hours/fatigue.
`soilTestCompositeCount` prices `max(1, ceil(acres/20))` composites at 1,500¢ each
(`engine/soil-test.ts:31-45`; 2.5-acre cells for `precision_grid`).
Caller-supplied `samplingConditions` are validated, ignored, and echoed as
`ignoredArgs: ['samplingConditions']` with `samplingConditionsSource: 'field_state'`
(`field-work.ts:1131-1145`, `1340-1345`), matching the boundary policy.

## Stage 2: do `soilTestTurnaroundDays` and `addSoilTestBusinessDays` set a delayed availability day?

**Yes.** `createSoilTestRecord` draws
`uniform(seed, 'agronomy.soil_test', absoluteDay, phase, 0)` and maps it with
`soilTestTurnaroundDays` to 1/2/3 days on a 25/60/15 split (`soil-test.ts:69-76`,
`createSoilTestRecord`), then `addSoilTestBusinessDays` advances the date, wrapping at day
365 and skipping Saturday/Sunday using `weekdayForRunDay(day, yearIndex)`
(`soil-test.ts:79-104`; `core/calendar.ts:169-181`). `availableAt` is stored on the record.
The draw is bounded (throws outside `[0,1)`) and seed-addressed, so it is deterministic per
field/test id and sample day.

## Stage 3: does `soilTestResultAvailable` withhold the result until that day?

**Yes at every in-repo consumer.** `soilTestResultAvailable` compares absolute run days
(`soil-test.ts:106-112`). Callers that gate on it before exposing or using results:

- `get_soil_report` / `get_soil_status` (`tools/registry/observe.ts:943-949`,
  `949-969`, alias at `observability.ts:2297-2315`);
- `get_corn_mrtn_n_rate_band` (`observe.ts:756-767`);
- `fertilise_field` N recommendation (`field-work.ts:1440-1452`);
- `createFertilizerWorkOrder` (`registry-work-orders.ts:1266-1270`, `1441-1452`);
- precision-grid prescription reads (`observability.ts:549`, `1275`;
  `observability-variable-rate.ts:176`);
- ecosystem soil-test evidence via `filedSoilTestForYear` (`soil-test.ts:114-126`;
  `ecosystem-markets.ts:334-343`);
- Night settlement (`settleSoilTestNitrateCredits`, `soil-test.ts:527-575`).

The `soil_test` submit result also reports `resultAvailable: false` and
`appliedNitrateCreditKgHa: 0` on a fresh sample (`field-work.ts:1266-1275`, `1330-1335`).

Residual: `soilTestNitrateCredit` itself does not check availability; it trusts callers
(L6). Invariant `assertSoilTestRecord` enforces `nitrateCreditSettlement.settledAt >=
availableAt` (`soil-test.ts:660-670`), so a bad settlement is rejected at validation.

**Runtime not re-probed.**
