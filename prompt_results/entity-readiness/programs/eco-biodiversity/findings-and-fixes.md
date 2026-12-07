# Findings and fixes - `eco-biodiversity`

Ranked Critical / High / Medium / Low. Every finding is source-verified against the
current source at the cited symbol. No runtime probe was performed.

## EB-01 - Stacking guard only compares a record's start year

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict` (`:287-298`)
- **Why it matters**: `ecosystemStackingConflict` treats two records as conflicting only
  when `record.startedYearIndex === yearIndex`. A five-year carbon or water-quality
  record started in year 0 therefore does *not* conflict with a biodiversity record on
  the same field in years 1-4, even though the first record still occupies the
  acre-year. The same acre-year can earn two ecosystem programs, defeating the stacking
  intent and inflating paid credits (`ecosystem-markets.ts:534-547`).
- **Exact fix**: in `ecosystemStackingConflict`, replace the start-year equality with an
  active-span check, e.g. conflict when `yearIndex >= record.startedYearIndex &&
  yearIndex <= (record.endsYearIndex ?? record.startedYearIndex)` on the same
  `fieldId`, keeping the existing `ecosystemRecordActive` filter.
- **Regression scenarios**:
  - Positive: enroll carbon in year 0 on field F, advance to year 1, attempt
    `enroll_ecosystem_market_season` for `eco-biodiversity` on F -> `PROGRAM_CONFLICT`.
  - Negative: after the carbon record is `expired`, the same attempt is `OK`.

## EB-02 - One-season option collapses the five-year permanence

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason` (`:408-415`), `#ecosystemEnrollmentRecord` (`:188`), `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` (`:36`)
- **Why it matters**: the season path forces `contractYears = 1`, so
  `permanenceYears = min(program.permanence_years = 5, 1) = 1`. The advertised five-year
  habitat permanence (catalog `contract_years: 5`, `permanence_years: 5`) is never
  enforced on the only path that can settle inside a 365-day run; `cancel_ecosystem_enrollment`
  after one year avoids the permanence clawback (`ecosystem-markets.ts:784-806`,
  `programs.ts:1208-1217`). This is materially misleading and removes the permanence
  economics.
- **Exact fix**: decouple permanence from the settlement term: set
  `permanenceYears: input.program.permanence_years` in `ecosystemEnrollmentRecord`
  (rather than `min(..., contractYears)`), or add a `permanenceYears` override that
  `ecosystemEnrollmentRecordForSeason` keeps at the catalog value.
- **Regression scenarios**:
  - Positive: a season-enrolled biodiversity record cancelled in year 1 returns
    `reason: 'permanence_breach'` and a non-zero clawback.
  - Negative: a record held past its permanence years cancelled returns
    `reason: 'none'`, `clawbackCents: 0`.

## EB-03 - Remote-sensing evidence is advisory-only

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` (`:462-465`, `:471-490`)
- **Why it matters**: for `measurement: remote_sensing` (the `eco-biodiversity` row) a
  missing current-year imagery order only lowers credits by 5% and sets
  `measurementAdvisory`. `lat.md/marketing-channels.md:69` says fresh imagery is selected
  as evidence for remote-sensing programs. A habitat-strip claim can be verified with no
  remote-sensing evidence at all.
- **Exact fix**: in `verifyEcosystemCreditsForYear`, when
  `ecosystemEvidenceKind(program) === 'remote_sensing'` and
  `ecosystemImageryEvidence(state, claimFieldId) === undefined`, return a rejected
  record with `rejectionReason: 'missing_remote_sensing'` unless the caller explicitly
  accepts the advisory option.
- **Regression scenarios**:
  - Positive: verify with no imagery order -> `REJECTED` with `missing_remote_sensing`.
  - Negative: verify with a fresh imagery order for the field -> `OK`.

## EB-04 - Catalog `verification: third_party` is never consumed

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/catalog/data/ecosystem-markets/programs.json:52`; no engine read (`.verification` appears only in unrelated domains)
- **Why it matters**: the catalog advertises third-party verification for
  `eco-biodiversity`, but no gate, cost, or state record implements it. The only
  evidence authority is the operations log plus optional imagery.
- **Exact fix**: either add a verification record/fee gate keyed off
  `program.verification` in `verifyEcosystemCreditsFromState`, or drop the field from the
  catalog and docs so the published capability matches the code.
- **Regression scenarios**:
  - Positive: a program with `verification: third_party` rejects verification until a
    third-party verification record exists.
  - Negative: a `registry`-verified program verifies without that record.

## EB-05 - Non-season enroll tool has no duplicate or stacking guard

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` (`:1576-1703`)
- **Why it matters**: unlike `enroll_ecosystem_market_season` (`programs.ts:1060-1095`),
  `enroll_ecosystem_market` appends a record without calling
  `ecosystemEnrollmentDuplicate` or `ecosystemStackingConflict`. Two records for the same
  program/field/year are persisted and the registry fee is charged twice; only the later
  verify step notices the conflict.
- **Exact fix**: add the same duplicate and conflict checks used at
  `programs.ts:1061-1095` before appending the record in `advanced-systems.ts:1620-1652`.
- **Regression scenarios**:
  - Positive: second `enroll_ecosystem_market` for the same program/field/year returns
    `ALREADY_ENROLLED`.
  - Negative: enrollment in a different year or field returns `OK`.

## EB-06 - Caller can erase the remote-sensing uncertainty penalty

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/ecosystem-markets.ts:471-474`, `:553-555`; `programs.ts:1110-1112`, `advanced-systems.ts:1635-1643`
- **Why it matters**: `measurementUncertaintyPct` is caller-supplied at enrollment and is
  re-used at verification in preference to the 5% remote-sensing advisory. Passing `0`
  makes the advisory default unreachable, so an agent can maximize credits for a
  remote-sensing program with no imagery.
- **Exact fix**: at verification use
  `Math.max(record.measurementUncertaintyPct ?? 0, program.measurement === 'remote_sensing' ? 5 : 0)`
  or ignore the caller value for remote-sensing programs.
- **Regression scenarios**:
  - Positive: enroll with `measurementUncertaintyPct: 0`, verify without imagery ->
    uncertainty is 5 and `measurementAdvisory` is true.
  - Negative: a high caller uncertainty still lowers credits.

## EB-07 - Manual settle does not stamp typed settlement fields

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (`:1845`)
- **Why it matters**: the manual settle writes only `note: 'credits settled'`, whereas the
  Night path writes `settledYearIndex`/`settledDay` (`ecosystem-markets.ts:722-727`).
  `ecosystemCreditsSettled` relies on the free-text note for the manual path, so a note
  change could allow a second payment while NAV accounting (`:358-365`) disagrees.
- **Exact fix**: in the settle tool set the same typed fields:
  `{...record, note: 'credits settled', settledYearIndex: state.clock.yearIndex, settledDay: state.clock.day}`.
- **Regression scenarios**:
  - Positive: after manual settle, `ecosystemCreditsSettled(record)` is true from the
    typed fields and `settle_ecosystem_credits` returns `ALREADY_SETTLED`.
  - Negative: retry without the typed fields still rejects by the note.

## EB-08 - Dead `loggedActions` argument on the season enroll handler

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts:1042-1052`; `ecosystem-markets.ts#ecosystemFieldPracticeEligible` (`:242-275`)
- **Why it matters**: the handler reads `loggedActions` and passes it in, but
  `ecosystemFieldPracticeEligible` ignores the field and reads the persisted operations
  log instead; the key is also absent from the tool's generated schema vocabulary. It is
  dead surface that suggests a caller-controlled evidence path that does not exist.
- **Exact fix**: remove `loggedActions` from the handler input and from the
  `EcosystemEnrollmentInput`-adjacent eligibility call, or document it as advisory.
- **Regression scenarios**:
  - Positive: passing `loggedActions` changes neither eligibility nor the record.
  - Negative: removing it leaves all existing enroll tests unchanged.

## EB-09 - Stale doc reference to `lat.md/plan-prompts.md`

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: prompt references `lat.md/plan-prompts.md#Financial, input and certification entities`; the file does not exist under `lat.md/`
- **Why it matters**: an auditor following the prompt's "read these first" list hits a
  missing document and cannot find the stated entity-audit contract.
- **Exact fix**: repoint the reference to the current location of the entity-audit
  contract (or restore `lat.md/plan-prompts.md`).
- **Regression scenarios**:
  - Positive: every `lat.md` link in the prompt resolves.
  - Negative: an intentionally missing link is reported as a validation error.
