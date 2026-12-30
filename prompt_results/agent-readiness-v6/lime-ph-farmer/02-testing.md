# 02 — Testing

`soil_test` submits a routine/composite or precision-grid sample; results are
hidden until a seeded 1–3 business-day turnaround has elapsed.

## Public surface traced

| Item | Exact value |
|---|---|
| Tool | `soil_test`, `field_work`, order 18, phase `*`, not read-only |
| Schema | `schemaWithExtraArgs('soil_test','field_work',{samplingConditions})`; admits `field_id`/`fieldId`, `sampling_mode`/`samplingMode` (`standard`\|`precision_grid`), `zone_id`/`zoneId`, optional `worker_id`/`workerId` |
| Registration | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (one entry) |
| Availability | phase `*`; no state prerequisite; dispatcher blocks it in the non-interactive Night (`!isReadOnlyTool`, `!isInteractivePhase(clockPhase)`) with `PHASE_NOT_ALLOWED` |
| Handler | `field-work.ts` `soil_test` invoke → `createSoilTestRecord`, `assessSoilTestSamplingConditions`, `soilTestSamplingConditions`, `precisionGridPrescription` |
| Engine mutation | appends a `SoilTestRecord` to `field.soilTests`; on `precision_grid` also writes `field.managementZones` + `field.prescriptions`; debits cash + posts ledger; optional worker hours |
| Scheduler / Night | `settleSoilTestNitrateCredits` runs from `settleStripTrialsNight` (finance-system Night pass); no scheduler order |
| Persisted state | `field.soilTests[]` (growing, no cap), `field.managementZones`, `field.prescriptions`, `finance.cashCents`, `ledger`, optional `labour.workers[].hoursWorked/fatigue/payAccruedCents` |
| Invariants | `assertSoilTestRecord` on load/validation; no field-level soil-test invariant in `assertStateInvariants` |
| Observation | `get_soil_report` `status: complete|pending`, `availableAt`, composites, `idwSurface` (precision_grid), `nitrateCredit`, `resultsPending`; `get_field_status` hides pending precision prescriptions |
| Ledger | debit `professional_fees`, credit `cash`, `test.costCents`; **no fieldId tag** on the posting |
| Evidence | `source-verified` |

## Verified mechanics

- Cost: `SOIL_TEST_COST_CENTS_PER_COMPOSITE = 1_500`; `soilTestCompositeCount`
  = `max(1, ceil(acres/20))` standard, `max(1, ceil(acres/2.5))` precision grid;
  `costCents = composites × 1500` (fee is field-based; a `zoneId` does not
  reduce it).
- Sampling conditions are derived from state, not caller input
  (`soilTestSamplingConditions` reads completed fertilize orders, manure
  records, `waterFilledPoreSpace`, 7-day seeded rainfall); caller
  `samplingConditions` is parsed, validated and echoed in `ignoredArgs`.
  `assessSoilTestSamplingConditions` flags <28 d fertilizer/manure (invalidates
  all), WFPS > 0.9 (nitrate) and >50 mm rain in 7 d (nitrate); uncertainty ×2.
- Turnaround: `soilTestTurnaroundDays` maps a seeded `uniform` (stream
  `agronomy.soil_test`) to 1/2/3 business days at 25/60/15;
  `addSoilTestBusinessDays` skips Sat/Sun and crosses the year boundary
  correctly.
- Availability: `soilTestResultAvailable` compares absolute run day to
  `availableAt`; results are never same-day (min 1 business day).
- Nitrate credit: computed only when available and not invalidated
  (`soilTestNitrateCredit`, 30-day half-life under active growth); applied at
  submit only if already available (never), otherwise `settleSoilTestNitrateCredits`
  at Night stamps `nitrateCreditSettlement` so it cannot re-apply. That helper
  is called unconditionally at the top of `settleStripTrialsNight`, which
  `finance-system.ts` calls every Night, so credit settlement is live even when
  the info network seam is absent.
- Precision grid: zones/prescriptions are written at submission but responses
  replace them with `prescriptionsPending: true` until the result is available;
  `get_field_status`, `get_zone_detail`, `variable_rate_apply` and
  `createFertilizerWorkOrder` withhold/ignore those pending lines.

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | schema admits modes/zone aliases; one registry entry |
| Reachable | Pass | no prerequisite; cost ~1,500c/composite; Night block is explicit |
| Executed | Pass (source path) | handler mutates state and posts a balanced ledger entry |
| Effective | Pass | seeded analytes, availability gating, nitrate credit settled at Night |
| Observable / recoverable | Pass | `get_soil_report` reports pending/complete, availability, warnings; retry allowed |
| Settled / durable | Partial | test persisted in `field.soilTests`; the expense is not tagged to the field (see `F-LP-05`) |
| Repeatable / economical | Pass (technically) | repeatable; `soilTests` is unbounded (minor state growth) |

## Findings touched

- `F-LP-03` (Medium): `recommend_lime` and `apply_lime` do not require a
  completed soil test — this stage is optional in practice.
- `F-LP-05` (Medium): the soil-test ledger posting has no `fieldId`, so
  `get_field_budget`'s ledger variance cannot see it.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Composite pricing and counts | source-verified | `src/farmbench/engine/soil-test.ts#soilTestCompositeCount`, `#SOIL_TEST_COST_CENTS_PER_COMPOSITE` |
| Turnaround 1–3 business days and weekend skip | source-verified | `src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays`, `#addSoilTestBusinessDays` |
| Result gating | source-verified | `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` |
| State-derived sampling conditions | source-verified | `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions`, `#assessSoilTestSamplingConditions` |
| Nitrate credit settles only at Night and once | source-verified | `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits`, `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` (called from `finance-system.ts`) |
| Precision grid records zones/prescriptions pending | source-verified | `src/farmbench/tools/registry/field-work-advisory.ts#precisionGridPrescription`, `src/farmbench/tools/registry/field-work.ts` soil_test response |
| Night blocks `soil_test` mutations | source-verified | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (night gate on non-read-only tools) |
| Soil-test posting has no field tag | source-verified | `src/farmbench/tools/registry/field-work.ts` (`postLedgerEntry(... 'Soil testing' ...)`, no `withPostingFieldId`) |
