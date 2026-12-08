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
- **Enhancement disposition:** Confirmed - `enroll_ecosystem_market` (`advanced-systems.ts:1576-1703`)
  filters only `no_field`/`unknown_field` (`:1610-1619`), appends the record and posts the fee
  (`:1660-1689`) without `ecosystemEnrollmentDuplicate` or `ecosystemStackingConflict`
  (`ecosystem-markets.ts:287-314`) (source-verified). Reference corrected: the later
  `PROGRAM_CONFLICT` rejection is `ecosystem-markets.ts:541-547`, not
  `advanced-systems.ts`. Shared root cause with `eco-biodiversity/EB-05` and
  `eco-water-quality/EW-P1-03`: one fix in the shared path, not three independent edits.

## EC-P1-02 - Stacking guard is start-year-only, not acre-year
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:287-298`, used `434-448`, `534-547`.
- **Why it matters:** `ecosystemStackingConflict` matches `record.startedYearIndex === yearIndex`. A 5-year carbon record started in year 1 occupies years 1-5, but a water-quality record started in year 2 on the same field is not a conflict, so overlapping multi-year claims on the same acre-year are allowed. This is the open EB-01/EW-01 acre-year stacking caveat.
- **Fix:** compare the record's active interval `[startedYearIndex, endsYearIndex]` against the claim year (and acre-year), not just the start year.
- **Positive regression:** overlapping intervals are rejected.
- **Negative regression:** non-overlapping contracts on the same field across different years are allowed.
- **Enhancement disposition:** Confirmed - `ecosystemStackingConflict` still matches
  `record.startedYearIndex === yearIndex` (`ecosystem-markets.ts:287-298`), called at
  `:434-448` and `:534-547` (source-verified). Shared root cause with
  `eco-biodiversity/EB-01` and `eco-water-quality/EW-P1-02`.

## EC-P1-03 - NAV does not net a pending permanence clawback
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:581-598`, `772-781`, `836-847`; `engine/scoring.ts:155`.
- **Why it matters:** NAV counts verified-unsettled credits at full value minus fee. `ecosystemPendingClawbackCents` is computed only in the `get_ecosystem_markets` observation (`advanced-systems.ts:273-276`), never in scoring, so a record that has not held its permanence years is over-scored.
- **Fix:** subtract `ecosystemPendingClawbackCents` from the scoring bucket (or cap the asset at net-of-clawback).
- **Positive regression:** a mature record (past permanence) scores full value.
- **Negative regression:** a just-verified record scores value minus pending clawback.
- **Enhancement disposition:** Confirmed - `ecosystemCreditsNavCents`
  (`ecosystem-markets.ts:581-598`) adds `ecosystemNavCents` (`:772-781`) for verified-unsettled
  records and never subtracts `ecosystemPendingClawbackCents` (`:836-847`), which is read only
  by the observation tool (`advanced-systems.ts:271-291`); the scoring bucket is
  `scoring.ts:155` (source-verified). Also filed as `eco-water-quality/EW-P1-05` and
  `eco-biodiversity/NEW-02`.

## EC-P1-04 - Two public tools expose the same enrollment capability
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `tools/registry/advanced-systems.ts:1576-1702`; `tools/registry/programs.ts:1013-1176`.
- **Why it matters:** the Exposed gate requires exactly one registry entry. `enroll_ecosystem_market` and `enroll_ecosystem_market_season` both enroll into the same record set with different terms and different integrity checks, so an agent cannot tell which is authoritative.
- **Fix:** keep one enrollment tool with an explicit `term` option, or make the season tool the only provider-visible one and route the catalog term through an option.
- **Positive regression:** one tool enrolls both terms.
- **Negative regression:** the removed duplicate name no longer resolves.
- **Enhancement disposition:** Confirmed - `enroll_ecosystem_market` (`advanced-systems.ts:1576-1703`)
  and `enroll_ecosystem_market_season` (`programs.ts:1010-1176`) both persist into
  `state.ecosystemMarkets.records` with different terms and integrity checks
  (source-verified). Shared with `eco-water-quality/EW-P1-06`.

## EC-P1-05 (Medium -> High) - Season enrollment shortens the 5-year contract to 1 year
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:408-415`, `68-75`, `188`.
- **Why it matters:** `ecosystemEnrollmentRecordForSeason` forces `contractYears = 1`, and `permanenceYears = min(program.permanence_years, contractYears)` becomes 1 instead of the catalog 10. The carbon permanence obligation is materially weakened on the season path.
- **Fix:** separate the settlement horizon from the permanence term (e.g. verify annually but keep `permanenceYears` from the catalog), or publish the shortened permanence explicitly.
- **Positive regression:** a season record still reports catalog permanence for clawback.
- **Negative regression:** cancelling early triggers the permanence clawback.
- **Enhancement disposition:** Corrected severity (Medium -> High) and scope. Confirmed at
  `ecosystem-markets.ts:36`, `:68-75`, `:188`, `:408-415`. Two additions: (a) the same
  `Math.min(permanence, contractYears)` also truncates the *catalog* path - carbon's
  10-year permanence becomes 5 because the catalog contract is 5 years - so the obligation
  is halved even without the season option; (b) the identical defect is rated High in
  `eco-water-quality/EW-P1-01` and `eco-biodiversity/EB-02`, so Medium was inconsistent
  (source-verified).
  Improved fix: keep `permanenceYears` equal to `program.permanence_years` on every path,
  keep `contractYears`/`termYears` as the settlement horizon, and add a regression for the
  catalog path: a carbon record cancelled in year 4 still breaches the 10-year permanence.

## EC-P1-06 (Low -> Medium) - Settlement dedupe relies on a free-form note
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `tools/registry/advanced-systems.ts:1807-1809`, `1845`; dead fields `engine/ecosystem-markets.ts:28-31`.
- **Why it matters:** `settledYearIndex`/`settledDay` are declared and read but never written; the guard is the literal note string. Any other writer of `note` could break or spoof the guard.
- **Fix:** stamp `settledYearIndex`/`settledDay` on settlement and base the guard on them.
- **Positive regression:** a settled record is rejected on retry.
- **Negative regression:** a different note value does not bypass the typed guard.
- **Enhancement disposition:** Corrected severity (Low -> Medium) - confirmed at
  `advanced-systems.ts:1845`; the note is a record-lifetime marker, so a multi-year carbon
  contract can be paid only for its first year: year-2 verification overwrites
  `creditsIssued` but the note persists, so both the settle tool (`:1807-1809`) and the
  Night expiry settle (`ecosystem-markets.ts:358-365`, `:681-689`) refuse to pay again, and
  NAV excludes the record (`:581-598`). `lat.md/marketing-channels.md:69` claims typed
  year/day fields are stamped; the manual path does not (source-verified).
  Improved fix: use a per-record-year ledger once-key (e.g.
  `ecosystem-settle:<recordId>:<yearIndex>`) so each verified crop year settles once,
  and stamp the typed fields in both settle paths.

## EC-P1-07 - Credit yield and unit are hardcoded by kind, not catalog
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:40-47`, `129-149`.
- **Why it matters:** `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` is keyed by program kind and the unit string (`tCO2e`) is never used in arithmetic, so the catalog row is authoritative only for price and eligibility.
- **Fix:** move the per-acre-year yield into the catalog row (or document the engine table as the authority) and carry the unit in the record.
- **Positive regression:** the catalog yield drives credits.
- **Negative regression:** an unknown kind is rejected rather than defaulting.
- **Enhancement disposition:** Confirmed - `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`
  (`ecosystem-markets.ts:40-47`) still governs credits via `ecosystemCreditUnits`
  (`:129-149`); the catalog `credit_unit` is copied to the record at verification (`:396`)
  but never used in arithmetic (source-verified).

## New findings (enhancement pass)

## NEW-01 - Eligible-crop gate trusts a caller label that is never persisted

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`), `#ecosystemEnrollmentRecord` (`:152-190`); `src/farmbench/tools/registry/programs.ts:1039`, `src/farmbench/tools/registry/advanced-systems.ts:1630`
- **Why it matters**: `cropId` is a tool argument checked only against `eligible_crop_ids`; it is never compared with the field's crop stand and never stored (`EcosystemMarketRecordState`, `advanced-systems-state.ts:291-316`, has no `cropId`). An agent can enroll carbon cover-crop on a field growing a non-eligible crop by passing an eligible id, and no later read can detect it.
- **Exact fix**: derive the crop from persisted state in both enroll handlers
  (`state.fields.find((f) => f.id === fieldId)?.cropStand?.cropId`) and persist it on the record for verification.
- **Regression scenarios**:
  - Positive: a corn field enrolls with `cropId: 'corn'` -> `OK`.
  - Negative: a corn field claims `cropId: 'soybean'` -> `VALIDATION_ERROR` with `crop_field_mismatch`.
- **Cross-report**: shared with `eco-biodiversity/NEW-01` and `eco-water-quality/NEW-01`.

## NEW-02 - Catalog `verification: third_party` is never consumed for this program either

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/catalog/data/ecosystem-markets/programs.json:12`; `src/farmbench/catalog/schemas.ts:1328`; no engine read in `src/farmbench/engine`
- **Why it matters**: this row also advertises `verification: third_party`, but no gate, fee or state record implements it; the evidence authority is the operations log only (`ecosystem-markets.ts:498-578`). The published capability does not match the code.
- **Exact fix**: implement a verification record/fee gate keyed by `program.verification` in `verifyEcosystemCreditsFromState`, or remove the field from the catalog and docs.
- **Regression scenarios**:
  - Positive: a `third_party` program rejects verification until a verification record exists.
  - Negative: a `registry` program (water quality) verifies without it.
- **Cross-report**: same defect as `eco-biodiversity/EB-04` (canonical).

## NEW-03 - `cancel_ecosystem_enrollment` reports success without cancelling

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (`:1186-1284`); `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (`:601-621`), `#ecosystemPermanenceClawback` (`:784-823`)
- **Why it matters**: the handler always returns `code: 'OK'`, `cancelled: true`, but the record only becomes `cancelled` when the clawback status is `cancelled`. For a non-verified record, or a verified record past permanence with no `reversalPct`, nothing changes while the agent is told it succeeded. The clawback is also computed from `creditsIssued` even when those credits were never settled, fining twice money the farm never received (`lat.md/marketing-channels.md:69` says "twice the paid amount").
- **Exact fix**: report `cancelled` from the resulting record status, return specific codes (`NOT_VERIFIED`, `PERMANENCE_SATISFIED`, `ALREADY_EXPIRED`), and base the clawback only on settled credits.
- **Regression scenarios**:
  - Positive: cancelling a verified in-breach record returns `cancelled: true` with the 2x fine.
  - Negative: cancelling an enrolled-only or verified-but-unsettled record posts no fine and does not report `cancelled: true` falsely.

## NEW-04 - Caller-supplied `recordId` collides unchecked and the duplicate-id invariant cannot catch it

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/advanced-systems.ts:1621-1623`, `src/farmbench/tools/registry/programs.ts:1096-1098`; `src/farmbench/engine/state/invariants-advanced-systems.ts:928-965`
- **Why it matters**: both enroll tools append an arbitrary caller `recordId` without checking existing ids. `assertEcosystemRecord` looks like it rejects duplicates (`ids.has(record.id)`, `:935`), but it never adds an id to the set (`ReadonlySet` parameter; the loop at `:918-921` has no `add`), so the guard is a no-op and duplicates persist. By-id tools address only the first record, while verify/settle map over every record with that id (`advanced-systems.ts:1766-1768`, `:1856-1858`) and overwrite both, silently losing the second record's credits.
- **Exact fix**: reject an existing `recordId` with `VALIDATION_ERROR` before building the record (or always auto-generate it), and register validated ids (`ids.add(record.id)`) so the invariant detects duplicates from any source.
- **Regression scenarios**:
  - Positive: a fresh id enrolls and stays addressable.
  - Negative: reusing an id returns `VALIDATION_ERROR`, state and cash unchanged; two same-id records fail the invariant.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| EC-P1-01 | Confirmed (High) |
| EC-P1-02 | Confirmed (High) |
| EC-P1-03 | Confirmed (Medium) |
| EC-P1-04 | Confirmed (Medium) |
| EC-P1-05 | Corrected severity (Medium -> High) and scope (catalog path also 10 -> 5) |
| EC-P1-06 | Corrected severity (Low -> Medium) |
| EC-P1-07 | Confirmed (Low) |
| NEW-01 | New (Medium) |
| NEW-02 | New (Medium) |
| NEW-03 | New (Medium) |
| NEW-04 | New (Medium) |

Counts: 5 confirmed, 2 corrected, 0 invalidated, 4 new. Runtime not re-probed: seed 42,
current ruleset, opening scenario "standard diversified farm", horizon 365 days.
