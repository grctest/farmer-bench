# Stage 1 — Measurement authority

**Stage verdict: Pass (with caveat).** The composite result comes from state, not a caller-declared nitrate value, and `soilTestNitrateCredit` genuinely weights freshness. The caveat is that the measured value is a *read* of an existing pool, which the settlement later re-applies (see stage 2 / F-01).

## Complete trace

| Element | Source-verified detail |
|---|---|
| Public tool | `soil_test` (`src/farmbench/tools/registry/field-work.ts:1033`, order 18, phase `'*'`, `schemaWithExtraArgs`). Provider-visible via `providerVisibleTools()` → `isAgentAdmitted` (`tools/registry.ts:962-970`); no `placeholder`/`agentSafe:false` flag. |
| Handler | `fieldWorkToolEntries` `soil_test.invoke` (`field-work.ts:1068-1376`). |
| Mutation | `createSoilTestRecord` → one new `SoilTestRecord` appended to `field.soilTests` (`field-work.ts:1155-1166`, `:1313`). Caller-supplied `samplingConditions` are validated then ignored and echoed (`ignoredArgs`, `:1131-1147`, `:1355-1357`); authoritative conditions come from `soilTestSamplingConditions(state, ...)` (`:1148-1153`). |
| Night caller | None needed for measurement; the record is written at submission. Settlement Night caller is `finance-system.ts:189` → `settleStripTrialsNight` → `settleSoilTestNitrateCredits` (`strip-trials.ts:333`). |
| Observation | `get_soil_report` (`observe.ts:905`, handler `:928-...`) projects `status: resultAvailable ? 'complete' : 'pending'`, `ageDays`, `decisionValidity`, and `nitrateCredit` only when `soilTestResultAvailable` (`:947-958`). |
| Ledger effect | `postLedgerEntry` debit `professional_fees` / credit `cash` of `test.costCents` (`field-work.ts:1243-1259`); `finance.cashCents` mirrors the credit (`:1283-1286`). Invariant `accountBalanceCents(ledger,'cash') === finance.cashCents` (`state/invariants.ts:247`, `:1235`) holds — the cash update is **not** ledger-bypassing. |
| Exact authority symbols | `src/farmbench/engine/soil-test.ts#createSoilTestRecord` (`:353-437`), `#measureComposite` (`:777-891`), `#soilTestNitrateCredit` (`:485-526`), `#soilTestCompositeCount` (`:227-246`), `#SOIL_TEST_NITRATE_HALF_LIFE_DAYS` (`:29`, =30). |
| Evidence class | **source-verified**; prior claim "createSoilTestRecord derives composites from field.soil with no caller nitrate input" is **historical** and confirmed still true. |

## Evidence matrix

| Claim | Evidence class | Source symbol | Finding | Gate |
|---|---|---|---|---|
| No caller-declared nitrate enters the record | source-verified | `createSoilTestRecord` has no nitrate input; `measureComposite` reads `input.soil.nitrateNitrogenKgHa` (`:791-794`) | none | Measurement authority |
| Composite count/acres are state-derived | source-verified | `soilTestCompositeCount(acres, mode)` (`:227-246`), `costCents = count × 1500` (`:427`) | none | Measurement authority |
| Sampling conditions derive from farm state | source-verified | `soilTestSamplingConditions(state, field.id, field.soil, seed)` (`:1148-1153`); caller values echoed in `ignoredArgs` | none | Measurement authority |
| Bad sampling fails closed | source-verified | `assessSoilTestSamplingConditions` (`:258-315`) → `invalidatedAnalytes`; `soilTestNitrateCredit` returns `null` when invalidated (`:490-496`) | none | Effective |
| Result gated by business-day turnaround | source-verified | `soilTestTurnaroundDays` (`:318-323`, 25/60/15 → 1/2/3), `addSoilTestBusinessDays` (`:326-350`, weekends skipped) | none | Reachable |
| Freshness weighting is live | source-verified | `freshnessFactor = activeGrowingConditions ? 0.5^(age/30) : 1` (`:516-518`) | F-02 applies to *which* consumers use it | Effective |
| Provisional evidence honesty | source-verified | `SOIL_TEST_ERROR_MODEL.status = 'provisional'` (`:93-112`) | none | Observable |

## Assessment

The measurement authority is sound: `field.soil` is the only nitrate source, composite count and cost are derived from field acres and sampling mode, and `soilTestNitrateCredit` applies a real 30-day half-life only under active growth. The seam-level caveat is informational: because the measurement is a read of the pool it does not constitute *new* nitrogen, so any later mutation that writes this measured amount back into the pool (stage 2, F-01) is a double count rather than a credit.
