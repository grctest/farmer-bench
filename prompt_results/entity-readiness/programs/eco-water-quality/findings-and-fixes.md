# Findings and fixes - `eco-water-quality`

Severity counts: Critical 0, High 3, Medium 3, Low 2.

## EW-P1-01 - Season enrollment collapses the 3-year contract to 1 year
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:408-415`, `36`, `68-75`, `188`.
- **Why it matters:** `ecosystemEnrollmentRecordForSeason` forces `contractYears = 1`, so `permanenceYears = min(3, 1) = 1`. The documented three-year water-quality term and permanence are not represented on the season path; a clawback after one year sees the term as satisfied.
- **Fix:** keep `permanenceYears` from the catalog row and let the season option only shorten the settlement horizon; or expose the shortened term explicitly in the record and readout.
- **Positive regression:** a season record reports `termYears: 1` but `permanenceYears: 3`.
- **Negative regression:** cancelling before year 3 triggers the permanence clawback.

## EW-P1-02 - Stacking guard is start-year-only, not acre-year
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:287-298`, used `434-448`, `534-547`.
- **Why it matters:** comparing only `startedYearIndex` lets a 3-year water-quality contract (years 1-3) overlap a carbon or biodiversity contract started in year 2 on the same field. This is the open EB-01/EW-01 acre-year stacking caveat.
- **Fix:** compare active intervals `[startedYearIndex, endsYearIndex]` for the claimed year.
- **Positive regression:** an overlapping carbon claim in year 2 is rejected.
- **Negative regression:** a claim on a different field or after the interval ends is allowed.

## EW-P1-03 - Catalog-contract enrollment skips duplicate/stacking guards
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:1610-1652`.
- **Why it matters:** `enroll_ecosystem_market` checks only `no_field`/`unknown_field`, charges the registry fee, and persists a record that verification later rejects with `PROGRAM_CONFLICT` - a non-recoverable fee loss.
- **Fix:** call `ecosystemEnrollmentDuplicate` and `ecosystemStackingConflict` before charging the fee.
- **Positive regression:** a clean field enrolls.
- **Negative regression:** a duplicate returns `ALREADY_ENROLLED`/`PROGRAM_CONFLICT` with no fee.

## EW-P1-04 - `programStackingAllowed` is not the ecosystem stacking gate
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:78-115`; ecosystem gate `engine/ecosystem-markets.ts:287-298`.
- **Why it matters:** the prompt (and any doc echoing it) says `programStackingAllowed` prevents overlapping carbon/biodiversity claims. That function only handles FSA program-id pairs and has no ecosystem caller. An auditor or agent trusting it would miss that ecosystem stacking is enforced elsewhere and only at the start year.
- **Fix:** correct the design doc/prompt to name `ecosystemStackingConflict`, and strengthen it per EW-P1-02.
- **Positive regression:** the doc names the real symbol.
- **Negative regression:** n/a (documentation).

## EW-P1-05 - NAV does not net a pending permanence clawback
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:581-598`, `772-781`, `836-847`; `engine/scoring.ts:155`.
- **Why it matters:** verified-unsettled records are scored at full value minus fee, while `ecosystemPendingClawbackCents` is only shown in the observation view. A record inside its permanence window is over-scored.
- **Fix:** subtract the pending clawback in the scoring bucket.
- **Positive regression:** a mature record scores full value.
- **Negative regression:** a fresh record scores net of the pending clawback.

## EW-P1-06 - Two public enrollment tools for one capability
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `tools/registry/advanced-systems.ts:1576-1702`; `tools/registry/programs.ts:1013-1176`.
- **Why it matters:** the Exposed gate wants exactly one registry entry; the two tools differ in term and integrity, so an agent cannot tell which is authoritative.
- **Fix:** one tool with a `term` option, or hide one behind an alias.
- **Positive regression:** one tool serves both terms.
- **Negative regression:** the duplicate name no longer resolves.

## EW-P1-07 - The `lb-N-reduced` unit is not modeled
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:40-47`, `129-149`; catalog row.
- **Why it matters:** credits are `acres * 12` from a hardcoded kind table, and payment is `credits * price`; the catalog `credit_unit` never participates. The "own unit" claim is cosmetic.
- **Fix:** carry the unit on the record and derive credits from the catalog (or document the engine table as authoritative).
- **Positive regression:** the settled record reports `credit_unit: lb-N-reduced`.
- **Negative regression:** an unknown kind is rejected instead of defaulting.

## EW-P1-08 - Cancellation `yearsHeld` disagrees with observation
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `tools/registry/programs.ts:1208-1211` vs `engine/ecosystem-markets.ts:825-833`.
- **Why it matters:** the cancel tool counts whole years without a day adjustment; `ecosystemPendingClawbackCents` uses a day-aware count. Observed pending clawback can differ from the actual clawback on the same day.
- **Fix:** use `ecosystemYearsHeld` in the cancel handler.
- **Positive regression:** observation and cancellation agree on a pre-anniversary day.
- **Negative regression:** a post-anniversary day still counts the full year.
