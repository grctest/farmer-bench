# Findings and fixes — `eco-water-quality` (current source, re-run)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; runtime not re-probed.

## EW-01 — No acre-year stacking gate for ecosystem credits [High]

- **Evidence**: `programStackingConflict` (`engine/programs.ts:74-101`) enumerates only `eqip:crp`, `crp:eqip`, `arc:plc`, `plc:arc`, `crp:arc`, `arc:crp`, `crp:plc`, `plc:crp`. Its live callers are `tools/registry/programs.ts:300,432,469,692` and `tools/registry/leases.ts:1695,1699`; neither ecosystem enrollment tool calls it, and `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:336-388`) does not inspect other records for the same field-year.
- **Impact**: the advertised "one claim per acre-year" integrity rule is absent for this entity; a field can carry `eco-water-quality` plus `eco-carbon-cover` or `eco-biodiversity` records and collect three catalog prices for the same acres. This is a major compliance/integrity gap, not a mere doc drift.
- **Exact fix**: add an ecosystem-specific stacking authority in `ecosystem-markets.ts` (e.g. `ecosystemStackingConflict(records, fieldId, yearIndex)`) and call it from `enroll_ecosystem_market` (`advanced-systems.ts:1566`) and `enroll_ecosystem_market_season` (`programs.ts:810`), returning `PROGRAM_CONFLICT` with the conflicting `recordId`.
- **Positive regression**: a carbon enrollment on field F in year Y blocks a subsequent water-quality enrollment on F/Y with `PROGRAM_CONFLICT` and no fee debit.
- **Negative regression**: water-quality on field F in year Y and carbon on a different field, or the same field in year Y+1, both succeed.

## EW-02 — No one-enrollment-per-field/season dedupe [Medium]

- **Evidence**: `enroll_ecosystem_market_season` (`programs.ts:823-901`) generates a new `ECO-...` id from `records.length` and appends unconditionally (`:824-826,888-893`); `enroll_ecosystem_market` (`advanced-systems.ts:1582-1662`) does the same. No `ALREADY_ENROLLED` branch exists.
- **Impact**: a second enrollment for the same field and season charges a second 250¢/acre registry fee and creates two credit-bearing records.
- **Exact fix**: reject when a non-cancelled record already matches `programId`, `fieldId` and `startedYearIndex`; return `ALREADY_ENROLLED` with the existing record id.
- **Positive regression**: first enrollment OK; second returns `ALREADY_ENROLLED`, cash and records unchanged.
- **Negative regression**: a different field or year still enrolls.

## EW-03 — `soil_test` measurement is not backed by a soil-test record [Medium]

- **Evidence**: the catalog row declares `measurement: "soil_test"`; `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:336-388`) only calls `ecosystemFieldPracticeEligible`, which derives required actions from `requiredActionsForPractice(practice)` (`:203-208`). For `nutrient_management` the token contains no `spray`/`ipm`/`harvest`, so it requires a generic `plant` action (`:207`). The actual soil-test seam (`engine/soil-test.ts#soilTestResultAvailable`, described in `lat.md/information-programs.md:53`) is not read by any ecosystem helper.
- **Impact**: the documented soil-test evidence authority is not simulated; a filed `plant` action is sufficient to verify a nutrient-management credit.
- **Exact fix**: in `verifyEcosystemCreditsFromState`, when `program.measurement === 'soil_test'`, require a state-persisted, available soil-test record for the field/year (reuse `soil-test.ts` helpers) and include it in `reasons` when absent.
- **Positive regression**: a field with an available current-year soil test verifies; a field with only a `plant` action returns `REJECTED` with `missing_soil_test`.
- **Negative regression**: the carbon program (measurement `model`) continues to verify from operations-log evidence alone.

## EW-04 — Season term keeps catalog 3-year permanence [Medium]

- **Evidence**: `ecosystemShortTermProgram` (`ecosystem-markets.ts:54-61`) overrides `contract_years` only; `ecosystemEnrollmentRecordForSeason` (`:287-294`) stores `permanenceYears: 3` from the catalog. `ecosystemPermanenceClawback` (`:599-612`) debits 2× paid when `yearsHeld < permanenceYears`.
- **Impact**: a record that settles at its 1-year contract end still carries a 2× permanence penalty in the same season, contradicting the published short-term option.
- **Exact fix**: set `permanence_years: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` on the derived program, or compare clawback against `record.contractYears` for season records.
- **Positive regression**: a season record cancelled after settlement yields no permanence breach; a full 3-year catalog record cancelled in year 1 yields `paid × 2`.
- **Negative regression**: a reversal percentage on a season record still debits `paid × reversalPct/100`.

## Now-fixed / resolved

- Catalog row is the authority for practice/crop/fee/term/price/unit; a caller label cannot substitute.
- State-backed verification is live and ignores hand-built flags (`advanced-systems.ts:1713`; `ecosystem-markets.ts:174-200,349-370`).
- Settlement uses the catalog price with once-only note guard (`advanced-systems.ts:1783-1786,1769-1771`; `ecosystem-markets.ts:495`).

## Non-findings / verified-correct boundaries

`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.water_quality = 12` (`ecosystem-markets.ts:26-33`) and measurement uncertainty are engine-derived; `credit_unit: 'lb-N-reduced'` is published catalog metadata and the payment formula is `credits × credit_price_cents` with no caller price. The absence of a soil-test *record* (EW-03) is an evidence-authority gap, not a price mint.
