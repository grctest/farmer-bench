# Findings and fixes - `eco-carbon-cover`

Severity counts: Critical 0, High 2, Medium 3, Low 2.

## EC-P1-01 - Catalog-contract enrollment skips duplicate/stacking guards
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:1610-1652`; guards at `engine/ecosystem-markets.ts:287-314`.
- **Why it matters:** `enroll_ecosystem_market` only rejects `no_field`/`unknown_field`. It never calls `ecosystemEnrollmentDuplicate` or `ecosystemStackingConflict`, so it persists a record and charges the registry fee for a field-year that is already claimed. Verification later rejects it with `PROGRAM_CONFLICT` (`advanced-systems.ts:541-547` in engine), so the fee is lost with no recoverable credit.
- **Fix:** run both guards in `enroll_ecosystem_market` exactly as `enroll_ecosystem_market_season` does, before charging the fee.
- **Positive regression:** a first enrollment on an empty field succeeds.
- **Negative regression:** a second enrollment on the same field-year returns `ALREADY_ENROLLED`/`PROGRAM_CONFLICT` and charges no fee.

## EC-P1-02 - Stacking guard is start-year-only, not acre-year
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:287-298`, used `434-448`, `534-547`.
- **Why it matters:** `ecosystemStackingConflict` matches `record.startedYearIndex === yearIndex`. A 5-year carbon record started in year 1 occupies years 1-5, but a water-quality record started in year 2 on the same field is not a conflict, so overlapping multi-year claims on the same acre-year are allowed. This is the open EB-01/EW-01 acre-year stacking caveat.
- **Fix:** compare the record's active interval `[startedYearIndex, endsYearIndex]` against the claim year (and acre-year), not just the start year.
- **Positive regression:** overlapping intervals are rejected.
- **Negative regression:** non-overlapping contracts on the same field across different years are allowed.

## EC-P1-03 - NAV does not net a pending permanence clawback
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:581-598`, `772-781`, `836-847`; `engine/scoring.ts:155`.
- **Why it matters:** NAV counts verified-unsettled credits at full value minus fee. `ecosystemPendingClawbackCents` is computed only in the `get_ecosystem_markets` observation (`advanced-systems.ts:273-276`), never in scoring, so a record that has not held its permanence years is over-scored.
- **Fix:** subtract `ecosystemPendingClawbackCents` from the scoring bucket (or cap the asset at net-of-clawback).
- **Positive regression:** a mature record (past permanence) scores full value.
- **Negative regression:** a just-verified record scores value minus pending clawback.

## EC-P1-04 - Two public tools expose the same enrollment capability
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `tools/registry/advanced-systems.ts:1576-1702`; `tools/registry/programs.ts:1013-1176`.
- **Why it matters:** the Exposed gate requires exactly one registry entry. `enroll_ecosystem_market` and `enroll_ecosystem_market_season` both enroll into the same record set with different terms and different integrity checks, so an agent cannot tell which is authoritative.
- **Fix:** keep one enrollment tool with an explicit `term` option, or make the season tool the only provider-visible one and route the catalog term through an option.
- **Positive regression:** one tool enrolls both terms.
- **Negative regression:** the removed duplicate name no longer resolves.

## EC-P1-05 - Season enrollment shortens the 5-year contract to 1 year
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:408-415`, `68-75`, `188`.
- **Why it matters:** `ecosystemEnrollmentRecordForSeason` forces `contractYears = 1`, and `permanenceYears = min(program.permanence_years, contractYears)` becomes 1 instead of the catalog 10. The carbon permanence obligation is materially weakened on the season path.
- **Fix:** separate the settlement horizon from the permanence term (e.g. verify annually but keep `permanenceYears` from the catalog), or publish the shortened permanence explicitly.
- **Positive regression:** a season record still reports catalog permanence for clawback.
- **Negative regression:** cancelling early triggers the permanence clawback.

## EC-P1-06 - Settlement dedupe relies on a free-form note
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `tools/registry/advanced-systems.ts:1807-1809`, `1845`; dead fields `engine/ecosystem-markets.ts:28-31`.
- **Why it matters:** `settledYearIndex`/`settledDay` are declared and read but never written; the guard is the literal note string. Any other writer of `note` could break or spoof the guard.
- **Fix:** stamp `settledYearIndex`/`settledDay` on settlement and base the guard on them.
- **Positive regression:** a settled record is rejected on retry.
- **Negative regression:** a different note value does not bypass the typed guard.

## EC-P1-07 - Credit yield and unit are hardcoded by kind, not catalog
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:40-47`, `129-149`.
- **Why it matters:** `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` is keyed by program kind and the unit string (`tCO2e`) is never used in arithmetic, so the catalog row is authoritative only for price and eligibility.
- **Fix:** move the per-acre-year yield into the catalog row (or document the engine table as the authority) and carry the unit in the record.
- **Positive regression:** the catalog yield drives credits.
- **Negative regression:** an unknown kind is rejected rather than defaulting.
