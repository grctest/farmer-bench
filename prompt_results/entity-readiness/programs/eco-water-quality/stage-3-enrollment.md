# Stage 3 — Enrollment

Status: **Partially functional (source-verified)**. The annual enrollment
persists one record per program/field/year with the 250¢/acre registry fee and
the catalog three-year term; duplicates and conflicting program-year attempts
fail safely. The in-season tool silently rewrites the three-year contract to
one year (EWQ-02), and the overlap guard only compares the start year so
multi-year records do not block later-year enrollments (EWQ-03).

## Evidence matrix

| Check | Source symbol / path | Evidence class |
|---|---|---|
| One record per program/field/start-year | `ecosystemEnrollmentDuplicate` + `ecosystemEnrollmentGuards` | source-verified |
| One active record per field/start-year across programs | `ecosystemStackingConflict` + `ecosystemEnrollmentGuards` | source-verified |
| Duplicate attempt returns `ALREADY_ENROLLED` and leaves state | `ecosystemEnrollmentGuards`, `enroll_ecosystem_market`, `enroll_ecosystem_market_season` | source-verified |
| Program conflict returns `PROGRAM_CONFLICT` | `ecosystemEnrollmentGuards`; both handlers | source-verified |
| Registry fee 250¢/acre | `ecosystemRegistryFeeCents` → `record.registryFeeCents`; debited to `professional_fees`, credited to `cash` via `postLedgerEntry` | source-verified |
| Three-year catalog term on `enroll_ecosystem_market` | `ecosystemEnrollmentRecord` with `contractYears = program.contract_years` (3); `endsYearIndex = year + 3` | source-verified |
| In-season term rewrite | `ecosystemShortTermProgram` sets `contract_years: 1`; `ecosystemEnrollmentRecordForSeason` forces `contractYears = ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` (1); `permanenceYears = min(3, 1) = 1` | source-verified — **EWQ-02** |
| Expired records do not block a new enrollment | `ecosystemRecordActive` excludes `expired`/`cancelled`/`rejected` | source-verified |
| Caller record id cannot overwrite/duplicate | `allocateEcosystemRecordId` (monotonic sequence); caller `recordId` is ignored and echoed in `ignoredArgs` | source-verified |
| Fee affordability | handlers return `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` | source-verified |
| Move-out-of-active-book on cancel without evidence | `cancelEcosystemEnrollmentRecord` (`enrolled`/`pending` → `cancelled`, credits 0) | source-verified |
| Multi-year overlap not blocked | `ecosystemStackingConflict` matches `record.startedYearIndex === yearIndex` only | source-verified — **EWQ-03** |
| Invariant shape | `assertEcosystemRecord` (`engine/state/invariants-advanced-systems.ts`) | source-verified |

## Complete trace

1. **Tool → handler.** `enroll_ecosystem_market` (phase `*`) resolves the
   catalog program, requires a field and positive acres, checks field/acres
   eligibility and CRP conflict, runs `ecosystemEnrollmentGuards`, allocates an
   id, calls `ecosystemEnrollmentRecord`, checks cash, posts the fee and
   appends the record.
   `enroll_ecosystem_market_season` (phase `M/A/E`) repeats the same path with
   `ecosystemShortTermProgram` and `ecosystemEnrollmentRecordForSeason`.
2. **Validation/normalization.** `validateToolArgs` (runner/tool-validation.ts)
   uses the closed schemas; `normalizeToolArgKeys` mirrors `field_id`, `crop_id`
   and `program_id` onto the camelCase keys the handlers read.
3. **Guard logic.** `ecosystemEnrollmentGuards` first calls
   `ecosystemEnrollmentDuplicate` (program/field/year), then
   `ecosystemStackingConflict` (any active program/field/year). Both compare
   `record.startedYearIndex === yearIndex`. The guards are satisfied by the
   same `records` read for both tools. The annual and season tools both call
   them before building a record.
4. **State mutation.** The record persists in `ecosystemMarkets.records` with
   `id`, `programId`, `fieldId`, `practice`, `creditUnit: 'lb-N-reduced'`,
   `status: 'enrolled'`, `acres`, `startedYearIndex/Day`,
   `endsYearIndex/Day`, `contractYears`, `termYears`, `permanenceYears`,
   `measurementUncertaintyPct?`, `registryFeeCents`, and the persisted
   `nextRecordSequence`.
5. **Ledger.** `postLedgerEntry` writes `professional_fees` debit / `cash`
   credit for `registryFeeCents`, then `finance.cashCents` is re-derived from
   `accountBalanceCents(ledger, 'cash')`.
6. **Availability predicate.** Both tools have no `available` predicate and no
   prerequisite domain, so enrollment is reachable in a crops-only opening
   state.
7. **Observation / alerts.** `get_ecosystem_markets` lists the record. The
   sales observation slice publishes `terms.years = ecosystemEnrollmentTermYears(record)`.
   A contract-end alert (`ecosystem_contract_end`, `enablingTool:
   settle_ecosystem_credits`) fires at `endsYearIndex/endsDay` (`observe-alerts.ts`).
8. **Invariants.** `assertEcosystemRecord` accepts the persisted shape
   (including `contractYears`/`termYears` bounded 1..1000).

## Findings for this stage

- **EWQ-02 (High)** — the in-season tool rewrites the catalog three-year
  contract to a one-year term and truncates `permanenceYears` to 1.
- **EWQ-03 (High)** — the overlap guard only checks the start year, so a
  multi-year record from year N does not block a new enrollment on the same
  field in year N+1 (and the settlement once key is per record, so both can
  be paid for the same acre-year).
- **EWQ-05 (High, from stage 2)** — the enrolled crop is a caller label, not
  the field's stand.
