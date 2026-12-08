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
- **Enhancement disposition**: Confirmed - re-verified at
  `src/farmbench/engine/ecosystem-markets.ts:287-298`, with the verification-side callers at
  `:434-448` and `:534-547` (source-verified). Severity High holds.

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
- **Enhancement disposition**: Confirmed - `ecosystemEnrollmentRecordForSeason`
  (`:408-415`) still forces `contractYears = ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` (`:36`)
  and `permanenceYears: Math.min(input.program.permanence_years, contractYears)` (`:188`)
  is 1 for this row (source-verified). Shared root cause with
  `eco-carbon-cover/EC-P1-05` and `eco-water-quality/EW-P1-01`.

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
- **Enhancement disposition**: Confirmed - `advisory` at `:462-465` only sets
  `measurementAdvisory` and feeds a 5% uncertainty (`:471-490`); there is no rejection path
  for missing imagery (source-verified). Improved fix: the schema has no "advisory option"
  argument, so either implement the rejection outright or add an explicit
  `advisoryOnly` boolean to the verify schema before branching on it. No other program is
  affected (carbon uses `model`/operations-log evidence and water uses `soil_test`).

## EB-04 (reference corrected) - Catalog `verification: third_party` is never consumed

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
- **Enhancement disposition**: Corrected reference - the `verification: third_party` field for
  this row is `src/farmbench/catalog/data/ecosystem-markets/programs.json:48`, not `:52`
  (the row moved). The substance is confirmed: a grep of `src/farmbench` finds no engine
  read of `program.verification`; the only schema use is
  `src/farmbench/catalog/schemas.ts:1328` (source-verified). `eco-carbon-cover` carries the
  same unconsumed field (`programs.json:12`).

## EB-05 (Medium -> High) - Non-season enroll tool has no duplicate or stacking guard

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
- **Enhancement disposition**: Corrected severity (Medium -> High) - the code claim is
  confirmed (`advanced-systems.ts:1576-1703` appends the record and charges
  `professional_fees`/`cash` at `:1660-1689` without either guard), but the same shared
  defect is rated High in `eco-carbon-cover/EC-P1-01` and `eco-water-quality/EW-P1-03`.
  Because each duplicate poisons verification of every record on the field-year
  (`ecosystem-markets.ts:534-547`), the fee is unrecoverable and the credits unverifiable;
  High is the consistent grade. Improved fix: also reject when `eligibility.ok` is false
  (the non-season tool currently charges the fee and returns `pendingEvidence`,
  `advanced-systems.ts:1698`), and apply the guard in the shared helper so the two
  enrollment tools cannot drift again.

## EB-06 (scope corrected) - Caller can erase the remote-sensing uncertainty penalty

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
- **Enhancement disposition**: Corrected scope - the defect is worse than stated. The season
  tool always persists `measurementUncertaintyPct`, because
  `clampEcosystemPercentage(input['measurementUncertaintyPct'])` defaults to `0`
  (`programs.ts:1110-1112`, `:224-227`), so even an omitted argument records `0` and the
  `?? (advisory ? 5 : 0)` fallback at `ecosystem-markets.ts:471-474` is unreachable on the
  season path, not only when a caller explicitly passes `0` (source-verified).
  Improved fix: the proposed `Math.max(..., remote_sensing ? 5 : 0)` would penalize every
  remote-sensing verification by 5% even when fresh imagery exists. Instead clamp only
  against the advisory: `Math.max(callerValue ?? 0, advisory ? 5 : 0)`, or drop the record
  value for remote-sensing programs when `advisory` is true, and stop writing a default `0`
  at enrollment (omit the field when the caller did not supply it).

## EB-07 (Low -> Medium) - Manual settle does not stamp typed settlement fields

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
- **Enhancement disposition**: Corrected severity (Low -> Medium) - confirmed at
  `advanced-systems.ts:1845` (`settledRecord = { ...record, note: 'credits settled' }`),
  and the consequence is larger than "a note change could allow a second payment": the note
  is a record-lifetime marker, so after the first settlement a multi-year record can never
  be paid again. A year-2 verification overwrites `creditsIssued` but keeps the note;
  `settle_ecosystem_credits` then returns `ALREADY_SETTLED` (`:1807-1809`) and the Night
  expiry sweep skips it via `ecosystemCreditsSettled` (`ecosystem-markets.ts:358-365`,
  `:681-689`), and NAV excludes it (`:581-598`). `lat.md/marketing-channels.md:69` also
  claims settlement "stamps typed year/day fields alongside the note once-guard", which the
  manual path does not do (source-verified).
  Improved fix: key settlement by record *and* year - a ledger once-key such as
  `ecosystem-settle:<recordId>:<yearIndex>` - and derive `ecosystemCreditsSettled(record, yearIndex)`
  from it, so each verified crop year pays once. Stamp `settledYearIndex`/`settledDay`
  in both the manual and Night paths.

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
- **Enhancement disposition**: Confirmed - `ecosystemFieldPracticeEligible`
  (`ecosystem-markets.ts:242-275`) never reads `input.loggedActions`; it maps
  `state.extendedSystems.operationsLog` (`:267-271`). The same dead argument is passed by
  `enroll_ecosystem_market` (`advanced-systems.ts:1599-1609`). The secondary claim that the
  key is absent from the generated schema vocabulary was **not re-verified** (the generated
  table is a minified JSON that cannot be searched without running the tooling); the
  dead-argument defect stands regardless.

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
- **Enhancement disposition**: Confirmed - no `plan-prompts.md` exists under `lat.md/`
  today (glob of `lat.md/*.md`); only a stale parsed cache entry references it
  (`lat.md/.cache/parsed/...`, which the prompt tells auditors not to read). A grep of the
  current `lat.md/*.md` for `entity audit|individual-entity|entity-audit` finds nothing, so
  the contract has no current home to repoint to - the fix is to restore or rewrite the
  document, not just change the link (source-verified by absence; historical reference).

## New findings (enhancement pass)

## NEW-01 - Eligible-crop gate trusts a caller label that is never persisted

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`), `#ecosystemEnrollmentRecord` (`:152-190`); `src/farmbench/tools/registry/programs.ts:1039`, `src/farmbench/tools/registry/advanced-systems.ts:1630`
- **Why it matters**: `cropId` comes straight from the tool arguments, is checked only
  against the catalog's `eligible_crop_ids`, and is never compared with the field's actual
  crop stand nor stored on the record (`EcosystemMarketRecordState` has no `cropId`,
  `advanced-systems-state.ts:291-316`). An agent can claim a habitat-strip enrollment for
  `eco-biodiversity` on a field growing a non-listed crop by passing an eligible crop id,
  and no later read can detect it. This defeats the advertised "eligible crops" gate.
- **Exact fix**: in both enroll handlers derive the crop from persisted state
  (`state.fields.find((f) => f.id === fieldId)?.cropStand?.cropId`) and pass that to
  `ecosystemPracticeEligible`; persist `cropId` on the record so verification can re-check it.
- **Regression scenarios**:
  - Positive: a corn field enrolls `eco-biodiversity` with `cropId: 'corn'` -> `OK`.
  - Negative: a corn field claims `cropId: 'pumpkin'` for `eco-biodiversity` -> `VALIDATION_ERROR`
    with `crop_field_mismatch`, and a forged `cropId` never reaches the record.
- **Cross-report**: shared root cause with `eco-carbon-cover` and `eco-water-quality`
  (same helper and handlers).

## NEW-02 - NAV counts verified credits without the pending permanence clawback

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsNavCents` (`:581-598`), `#ecosystemPendingClawbackCents` (`:836-847`); `src/farmbench/engine/scoring.ts:155`
- **Why it matters**: the scoring bucket adds `ecosystemNavCents` (payment minus fee) for
  every verified-unsettled record, while `ecosystemPendingClawbackCents` is computed only
  for the `get_ecosystem_markets` observation (`advanced-systems.ts:271-291`). A record
  inside its permanence window is therefore scored as a full asset with no offsetting
  liability, even though cancelling it would trigger a clawback of twice the issued value.
- **Exact fix**: subtract `ecosystemPendingClawbackCents(record, program, state.clock)` in
  `defaultEcosystemCreditsCents` (`scoring.ts:151-170`) or cap each record at
  `max(0, ecosystemNavCents - pendingClawback)`.
- **Regression scenarios**:
  - Positive: a record past its permanence years scores its full net credit value.
  - Negative: a just-verified record scores net of the pending clawback and never below zero.
- **Cross-report**: same root cause already filed as `eco-carbon-cover/EC-P1-03` and
  `eco-water-quality/EW-P1-05` (canonical detail there).

## NEW-03 - `cancel_ecosystem_enrollment` reports success without cancelling

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (`:1186-1284`); `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (`:601-621`), `#ecosystemPermanenceClawback` (`:784-823`)
- **Why it matters**: the handler always returns `code: 'OK'` and `cancelled: true`, but
  `cancelEcosystemEnrollmentRecord` only sets `status: 'cancelled'` when the clawback status
  is `cancelled`. For an `enrolled`/`pending`/`expired` record, or a verified record with
  `yearsHeld >= permanenceYears` and no `reversalPct`, the record is returned unchanged
  while the agent is told the cancellation succeeded. Separately, the clawback is computed
  from `creditsIssued` even when those credits were never settled, so an early cancel of a
  verified-but-unpaid record fines twice money the farm never received (the design doc says
  "twice the paid amount", `lat.md/marketing-channels.md:69`).
- **Exact fix**: derive the reported outcome from the returned record status
  (`cancelled: record.status === 'cancelled'`), return specific codes (`NOT_VERIFIED`,
  `PERMANENCE_SATISFIED`, `ALREADY_EXPIRED`) instead of a blanket OK, and base the clawback on
  `ecosystemCreditsSettled(record) ? creditsIssued : 0` (or on the settled payment) so only
  paid credits can be clawed back.
- **Regression scenarios**:
  - Positive: cancelling a verified in-breach record returns `cancelled: true` and a 2x-paid fine.
  - Negative: cancelling an enrolled-only record returns `NOT_VERIFIED`, leaves the record
    unchanged, and posts no fine; cancelling a verified-but-unsettled record posts no fine.

## NEW-04 - Caller-supplied `recordId` collides unchecked and the duplicate-id invariant cannot catch it

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/advanced-systems.ts:1621-1623`, `src/farmbench/tools/registry/programs.ts:1096-1098`; `src/farmbench/engine/state/invariants-advanced-systems.ts:928-965`
- **Why it matters**: both enroll tools append an arbitrary caller `recordId` without checking existing ids. The invariant looks like it rejects duplicates (`ids.has(record.id)` at `:935`), but `assertEcosystemRecord` never adds an id to the set (the parameter is `ReadonlySet` and the loop in `assertEcosystemMarkets` at `:918-921` has no `add`), so the check is a no-op and duplicate ids persist. Every by-id tool then addresses the first record only, while `verify`/`settle` map over *all* records with that id (`advanced-systems.ts:1766-1768`, `:1856-1858`) and overwrite both - silently losing the second record's credits.
- **Exact fix**: reject a `recordId` already present in `state.ecosystemMarkets.records` with `VALIDATION_ERROR` before building the record (or always auto-generate the id and report the caller value in `ignoredArgs`); and register validated ids (`ids.add(record.id)` at the end of `assertEcosystemRecord`, with a mutable set parameter) so the invariant actually detects duplicates from any source.
- **Regression scenarios**:
  - Positive: a fresh caller id enrolls and remains addressable by that id.
  - Negative: reusing an existing id returns `VALIDATION_ERROR`, leaves state and cash unchanged; an invariant test with two same-id records throws `TypeError`.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| EB-01 | Confirmed (High) |
| EB-02 | Confirmed (High) |
| EB-03 | Confirmed (Medium) |
| EB-04 | Corrected reference (`programs.json:52` -> `:48`) |
| EB-05 | Corrected severity (Medium -> High) |
| EB-06 | Corrected scope (season path always writes 0) |
| EB-07 | Corrected severity (Low -> Medium) |
| EB-08 | Confirmed (Low; schema sub-claim not re-verified) |
| EB-09 | Confirmed (Low) |
| NEW-01 | New (Medium) |
| NEW-02 | New (Medium) |
| NEW-03 | New (Medium) |
| NEW-04 | New (Medium) |

Counts: 5 confirmed, 4 corrected, 0 invalidated, 4 new. Runtime not re-probed: seed 42,
current ruleset, opening scenario "standard diversified farm", horizon 365 days.
