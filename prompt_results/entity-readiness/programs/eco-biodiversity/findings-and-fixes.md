# Findings and fixes — `eco-biodiversity` (current source, re-run)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; runtime not re-probed.

## EB-01 — No acre-year stacking gate for ecosystem credits [High]

- **Evidence**: `programStackingConflict` (`engine/programs.ts:74-101`) enumerates only eqip/crp/arc/plc ids; its live callers are `tools/registry/programs.ts:300,432,469,692` and `tools/registry/leases.ts:1695,1699`. Neither ecosystem enrollment tool nor `verifyEcosystemCreditsFromState` consults other records for the same field-year.
- **Impact**: the same field-year can earn biodiversity, carbon and water-quality credits simultaneously, plus an EQIP/CRP claim where those gates permit; the advertised permanence/stacking integrity is not simulated for this entity.
- **Exact fix**: add `ecosystemStackingConflict(records, fieldId, yearIndex)` in `ecosystem-markets.ts` and call it from `enroll_ecosystem_market` (`advanced-systems.ts:1566`) and `enroll_ecosystem_market_season` (`programs.ts:810`); return `PROGRAM_CONFLICT` with the conflicting record id.
- **Positive regression**: a carbon enrollment on field F/year Y blocks a biodiversity enrollment on F/Y with no fee debit.
- **Negative regression**: biodiversity on F/Y and carbon on a different field, or the same field in Y+1, both succeed.

## EB-02 — No one-enrollment-per-field/season dedupe [Medium]

- **Evidence**: `enroll_ecosystem_market_season` (`programs.ts:823-901`) uses a new `ECO-<year>-<day>-<records.length+1>` id and appends unconditionally (`:824-826,888-893`); `enroll_ecosystem_market` (`advanced-systems.ts:1582-1662`) does the same. No `ALREADY_ENROLLED` branch exists for ecosystem records.
- **Impact**: a second enrollment for the same field/season charges another 400¢/acre fee and creates a second credit-bearing record.
- **Exact fix**: reject duplicate `(programId, fieldId, startedYearIndex)` among non-cancelled records and echo the existing `recordId`.
- **Positive regression**: first enrollment OK; second returns `ALREADY_ENROLLED` with no state change.
- **Negative regression**: a different field or a later year enrolls normally.

## EB-03 — `remote_sensing` is an uncertainty default, not an evidence source [Medium]

- **Evidence**: the catalog row declares `measurement: "remote_sensing"`. The only place the string is read is `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:371-373`): `record.measurementUncertaintyPct ?? (program.measurement === 'remote_sensing' ? 5 : 0)`. Actual evidence comes from `ecosystemFieldPracticeEligible` (`:356-370`), which requires a real field, `acres <= field.acres`, and a generic `plant` action from the operations log (`:203-208,232-243`). No imagery/remote-sensing record is read.
- **Impact**: the documented third-party remote-sensing verification is not simulated; any filed `plant` action suffices to issue `habitat-acre-year` credits.
- **Exact fix**: in `verifyEcosystemCreditsFromState`, require a state-persisted remote-sensing/imagery observation for the field and year when `program.measurement === 'remote_sensing'`, and include the missing evidence in `reasons`.
- **Positive regression**: a field with a matching imagery observation verifies; one with only a `plant` action is `REJECTED` with `missing_remote_sensing`.
- **Negative regression**: the carbon program (`model`) and water-quality program (`soil_test`) keep their own evidence rules.

## EB-04 — No biodiversity/pollinator-certification collision gate [Low]

- **Evidence**: `certifications.ts` and `tools/registry/certification.ts` contain no ecosystem-market reference, and `ecosystem-markets.ts`/the ecosystem tools contain no certification reference (source-verified absence). `programStackingConflict` (`engine/programs.ts:90-100`) has no certification ids.
- **Impact**: a field carrying a pollinator-friendly certification can also earn biodiversity habitat credits for the same acre-year, contrary to the prompt's non-collision expectation.
- **Exact fix**: add a cross-domain check in the biodiversity enrollment handler that refuses when an active pollinator/habitat certification covers the field and year, or document explicitly that the two are independent incentives.
- **Positive regression**: an active pollinator certification on field F/year Y produces `PROGRAM_CONFLICT` at biodiversity enrollment.
- **Negative regression**: a certification on a different field or a lapsed certification leaves biodiversity enrollment available.

## EB-05 — Season term keeps catalog 5-year permanence [Medium]

- **Evidence**: `ecosystemShortTermProgram` (`ecosystem-markets.ts:54-61`) overrides `contract_years` only; `ecosystemEnrollmentRecordForSeason` (`:287-294`) stores `permanenceYears: 5` from the catalog. `ecosystemPermanenceClawback` (`:599-612`) debits 2× paid when `yearsHeld < permanenceYears`.
- **Impact**: a record that settles at its 1-year contract end still carries a 2× permanence penalty if cancelled in the same season.
- **Exact fix**: set `permanence_years: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` on the derived program, or compare clawback against `record.contractYears` for season records.
- **Positive regression**: a season record cancelled after settlement yields no permanence breach; a full 5-year catalog record cancelled in year 1 debits 2× paid.
- **Negative regression**: a declared reversal percentage on a season record still debits `paid × reversalPct/100`.

## Now-fixed / resolved

- Catalog row, practice/crop gate, state-backed verification, catalog-price settlement, clawback ledger posting and NAV bucket are all live (see stage files).
- Hand-built `practiceVerified`/`loggedActions` flags and caller prices are rejected/ignored.

## Non-findings / verified-correct boundaries

`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.biodiversity = 1` (`ecosystem-markets.ts:26-33`) and the 5% remote-sensing uncertainty default (`:371-373`) are engine-derived; the 2,200¢/credit price is catalog metadata. `ecosystemCreditsNavCents` counts only verified, unsettled records net of the 400¢/acre fee (`:390-409`).

Runtime **not re-probed**; no economic claim is made.
