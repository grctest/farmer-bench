# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/program-04-eco-water-quality.md`.
Evidence class for every finding: **source-verified**. No runtime probe was
performed.

## Summary

| ID | Rank | Stage | Title |
|---|---|---|---|
| EWQ-01 | Critical | 4 | Corroboration gate rejects every machine-filed work-order entry |
| EWQ-02 | High | 3 | In-season tool rewrites the 3-year contract to 1 year |
| EWQ-03 | High | 5 | Overlap guard matches start year only; settlement key is per record |
| EWQ-04 | High | 5 | Settlement marker never cleared, so later contract years never pay |
| EWQ-05 | High | 2 | Eligible crop is caller-labelled, not the field's stand |
| EWQ-06 | Medium | 4 | Caller-declared uncertainty; soil-test condition data ignored |
| EWQ-07 | Medium | 4 | Observation `evidenceLogged` counts only `filedByAgent` |
| EWQ-08 | Medium | 5 | `reversal_pct` schema alias is admitted but never read |
| EWQ-09 | Medium | 5 | Post-permanence cancel returns OK but leaves the record verified |
| EWQ-10 | Low | 5 | Two Night authorities can expire a verified record unpaid |
| EWQ-11 | Low | 1/5 | Observation points unverified records at `settle_ecosystem_credits` |
| EWQ-12 | Low | 5 | `get_ecosystem_markets` NAV ignores the ledger once key |
| EWQ-13 | Low | 5 | Scoring NAV fallback reads only the notes mirror |
| EWQ-14 | Low | 4 | Ecosystem evidence/settlement tests encode the old log path |
| EWQ-15 | Low | 4 | Verify does not reject a record past its contract end |

---

## EWQ-01 — Critical — Practice-evidence gate rejects every corroborated work order

**Where**

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`
  (maps `filedByAgent: entry.filedByAgent`)
- `src/farmbench/engine/verification.ts#evaluatePracticeEvidence`
  (`entry.filedByAgent` filter)
- `src/farmbench/engine/operations-log.ts#autoLogEntryForWorkOrder`
  (`filedByAgent: false`)
- `src/farmbench/engine/operations-log.ts#fileOperationsLog`
  (`ALREADY_FILED` when a work order already has an entry)

**Why it breaks the loop**

`recordCompletedWorkOrder` writes the only entry a real completed `fertilize`
work order produces, with `filedByAgent: false`. `ecosystemFieldPracticeEligible`
then forwards that false flag into `evaluatePracticeEvidence`, which drops any
entry whose `filedByAgent` is not true. `file_log_entry` cannot repair it: once
the machine entry exists for that order, `fileOperationsLog` returns
`ALREADY_FILED`. `verify_ecosystem_credits` therefore always returns
`REJECTED` with `no_filed_practice:nutrient_management` /
`missing_practice_action:fertilize`, and the record never becomes `verified`.
No settlement, clawback or NAV entry is reachable.

**Fix**

Make work-order corroboration, not the filing actor, the acceptance criterion.
In `verification.ts`, extend `PracticeEvidenceRecord` with
`readonly corroboratedByWorkOrder?: boolean` and accept an entry when
`entry.filedByAgent || entry.corroboratedByWorkOrder === true`. In
`ecosystemFieldPracticeEligible`, set `corroboratedByWorkOrder: true` on the
entries it builds after checking the completed order. (Minimal alternative:
set `filedByAgent: true` on those mapped entries with a comment that the flag
means "admissible evidence" here.)

**Regression scenarios**

- Positive: on a field planted to corn, complete a real `fertilize` work order,
  file a current-year soil test, enroll `eco-water-quality`, call
  `verify_ecosystem_credits` with `loggedActions: ['fertilize']` → `OK`,
  `status: 'verified'`, `creditsIssued: 12 × acres`, `settlementQuoteCents`
  matches `ecosystemCreditPaymentCents`.
- Negative: hand-file `loggedActions: ['fertilize']` without a completed work
  order → `REJECTED` (`no_filed_practice:nutrient_management`), state
  unchanged apart from the documented rejection marker.

---

## EWQ-02 — High — In-season tool converts the 3-year contract to 1 year

**Where**

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemShortTermProgram`
  (forces `contract_years: 1`)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason`
  (`contractYears: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord`
  (`permanenceYears: Math.min(program.permanence_years, contractYears)`)

**Why it is a defect**

`eco-water-quality` publishes `contract_years: 3` and `permanence_years: 3`.
The in-season path silently rewrites both to 1, shrinking the documented
three-year contract and the permanence clawback window to one year. The
observation slice publishes `terms.years: 1`, so the published program contract
and the enrolled contract disagree.

**Fix**

Keep the catalog term/permanence in the short-term option:
`ecosystemShortTermProgram` should not rewrite `contract_years`, or
`ecosystemEnrollmentRecord` should set
`permanenceYears: program.permanence_years` (not `min(..., contractYears)`) and
persist a separate `termYears` for the shortened settlement window. If a
one-season contract is genuinely intended, add an explicit catalog column
(e.g. `seasonal_contract_years`) and publish it in
`ecosystemProgramCatalogue`, rather than deriving it in code.

**Regression scenarios**

- Positive: enroll `eco-water-quality` via `enroll_ecosystem_market_season` →
  record `permanenceYears === 3` and `terms.years` equals the published term;
  cancel it within 3 years → 2× clawback.
- Negative: enroll via `enroll_ecosystem_market` → `contractYears === 3`,
  `permanenceYears === 3`.

---

## EWQ-03 — High — Overlap guard matches only the start year; settlement key is per record

**Where**

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict`
  (`record.startedYearIndex === yearIndex`)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentDuplicate`
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey`
  (`ecosystem:${record.id}:${fieldId}:${yearIndex}`)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` /
  `hasLedgerOnceKey` uses inside `verifyEcosystemCreditsFromState`

**Why it is a defect**

A multi-year record started in year N stays active in N+1/N+2 but the guard
only rejects another record whose `startedYearIndex` equals the current year.
An agent can therefore:

1. enroll a 3-year `eco-water-quality` record on field F in year 0 and verify
   it in year 1 (paid once);
2. enroll a second program (e.g. `eco-carbon-cover`) on field F in year 1 — the
   guard does not see the year-0 record;
3. verify the year-1 record — the conflict check excludes records started
   before the current year, so it verifies and settles.

The once key includes `record.id`, contradicting its own contract ("making a
field-year's credit payment at-most-once, even when two records claim the same
field-year"). Both records can be paid for field F in year 1.

**Fix**

Add `ecosystemRecordCoversYear(record, yearIndex)` using the record's active
term (`startedYearIndex <= yearIndex` and `yearIndex < endsYearIndex` for
active statuses) and use it in `ecosystemStackingConflict`,
`ecosystemEnrollmentDuplicate`, and the conflict checks in
`verifyEcosystemCreditsFromState` / `verifyEcosystemCreditsForYear`. Change
`ecosystemSettlementOnceKey` to `ecosystem:${fieldId}:${yearIndex}` (falling
back to the record id only when no field exists) so the ledger once key truly
matches the field-year.

**Regression scenarios**

- Positive: with an active year-0 `eco-water-quality` record on F, enrolling
  any second program on F in year 1 returns `PROGRAM_CONFLICT`.
- Positive: a field-year that was already paid under record A rejects a second
  payment under record B with `FIELD_YEAR_SETTLED`.
- Negative: enrolling on a different field in year 1 succeeds.

---

## EWQ-04 — High — Settlement marker is never cleared, so later contract years never pay

**Where**

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled`
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementMarker`
- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` /
  `#verifyEcosystemCreditsForYear`
- `src/farmbench/engine/ecosystem-markets.ts#settle_ecosystem_credits` handler

**Why it is a defect**

`ecosystemSettlementMarker` writes `settledYearIndex`, `settledDay` and
`note: 'credits settled'`. Re-verification in a later crop year replaces
`creditsIssued` and `lastVerificationYearIndex` but leaves the marker in place.
`ecosystemCreditsSettled` then returns true forever: `settle_ecosystem_credits`
returns `ALREADY_SETTLED` and `ecosystemNavCents` returns 0. Years 2 and 3 of a
three-year contract produce credits that can never be paid or valued.

**Fix**

Make the settled state per verification year: `ecosystemCreditsSettled(record)`
should compare `record.settledYearIndex` with
`record.lastVerificationYearIndex ?? record.startedYearIndex`, and
`verifyEcosystemCreditsForYear` should clear any stale marker when a *new*
verification year succeeds (e.g. return `{ ...verified, settledYearIndex:
undefined, settledDay: undefined, note: undefined }` or a dedicated
`ecosystemClearSettlementMarker(record)`).

**Regression scenarios**

- Positive: verify + settle in year 0, re-verify in year 1 →
  `settle_ecosystem_credits` returns `OK` and posts exactly one new payment.
- Negative: call settle twice in the same year → `ALREADY_SETTLED` and one
  ledger posting.

---

## EWQ-05 — High — Eligible crop is caller-labelled, not derived from field state

**Where**

- `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`
  (`cropId: stringArg(input, 'cropId')`)
- `src/farmbench/tools/registry/programs.ts` `enroll_ecosystem_market_season`
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` /
  `#ecosystemPracticeEligible`

**Why it is a defect**

The eligible-crop gate trusts the caller's `cropId`. Nothing compares it with
`field.cropStand?.cropId`, so a field growing an ineligible crop (e.g. alfalfa)
can be enrolled by naming `corn`. The gate is a label, not state evidence.

**Fix**

Resolve the crop from the field in both handlers:
`const planted = state.fields.find((f) => f.id === fieldId)?.cropStand?.cropId`,
pass that to `ecosystemEnrollmentRecord` (and reject when it is absent with the
enabling tool `plant_crop`), or have `ecosystemEnrollmentRecord` take the
`FarmState` and derive the crop itself.

**Regression scenarios**

- Positive: field F planted to `corn`, request `cropId: 'corn'` → `OK`.
- Negative: field F planted to `alfalfa`, request `cropId: 'corn'` →
  `VALIDATION_ERROR` (crop not eligible) and no ledger fee posted.

---

## EWQ-06 — Medium — Caller-declared uncertainty; soil-test condition data ignored

**Where**

- `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`
  (`measurementUncertaintyPct`)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemSoilTestEvidence`
- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear`

**Why it is a defect**

Credits are reduced by `measurementUncertaintyPct ?? 0` supplied by the caller
at enrollment; there is no state-derived uncertainty. A caller can enroll with
0 and earn full credits. The persisted `SoilTestRecord` carries
`uncertaintyMultiplier`, `warnings` and `invalidatedAnalytes`, none of which the
credit path reads — a soil test taken under detected contamination or an
invalidated analyte still satisfies the gate at full credit.

**Fix**

Derive the credit haircut in `verifyEcosystemCreditsForYear` from the resolved
soil-test record (`uncertaintyMultiplier`, `warnings`, `invalidatedAnalytes`),
and cap any caller-provided `measurementUncertaintyPct` at the derived value
(treat it as an advisory maximum, not authority).

**Regression scenarios**

- Positive: soil test with a moderate condition warning →
  `measurementUncertaintyPct` reflects the derived uncertainty.
- Negative: caller passes `measurementUncertaintyPct: 0` with a warning-flagged
  soil test → credits are still discounted.

---

## EWQ-07 — Medium — Observation `evidenceLogged` disagrees with the verification gate

**Where**

- `src/farmbench/engine/observe-views.ts` sales slice (`evidenceLogged` counts
  `entry.filedByAgent`)

**Fix**

Count the same corroborated entries the verification gate uses (target field,
required action, completed matching work order), independent of
`filedByAgent`. After EWQ-01 the composed observation and gate must agree.

**Regression scenarios**

- Positive: after completing a `fertilize` work order, the slice reports
  `evidenceLogged >= 1` while no agent entry was filed.
- Negative: a free-text `file_log_entry` note with no work order still reports
  0.

---

## EWQ-08 — Medium — `reversal_pct` schema alias is admitted but never read

**Where**

- `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`
- `src/farmbench/tools/registry/programs.ts` `cancel_ecosystem_enrollment`
  (`input['reversalPct']` only)

**Fix**

Add `reversal_pct: 'reversalPct'` (and `logged_actions: 'loggedActions'` for
symmetry) to `TOOL_ARG_ALIASES`, or read both spellings in the handler. The
published schema currently accepts `reversal_pct` but applies zero clawback
when the agent uses it.

**Regression scenarios**

- Positive: `cancel_ecosystem_enrollment` with `reversal_pct: 50` and
  `yearsHeld >= permanenceYears` → clawback is 50% of paid.
- Negative: `reversal_pct: 0` → no clawback.

---

## EWQ-09 — Medium — Post-permanence cancel returns OK but leaves the record verified

**Where**

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`
- `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord`

**Why it is a defect**

With `yearsHeld >= permanenceYears` and no reversal, `ecosystemPermanenceClawback`
returns `{ status: 'verified', reason: 'none' }`; `cancelEcosystemEnrollmentRecord`
then treats the record as still verified (`status` unchanged), and the tool
returns `OK` with `cancelled: false`. The agent asked to cancel and received a
success code.

**Fix**

Return an explicit non-success code (`PERMANENCE_COMPLETE` or `NOT_CANCELLABLE`)
when a verified record has finished its permanence and the caller passed no
reversal, or set the record to `cancelled` with `reason: 'none'` so the
`cancelled` flag and the state agree.

**Regression scenarios**

- Positive: cancel a verified record at `yearsHeld === permanenceYears` with
  no reversal → either record becomes `cancelled` or the tool returns a
  specific refusal code; never a silent `cancelled: false` under `OK`.
- Negative: cancel at `yearsHeld < permanenceYears` → 2× clawback and record
  `cancelled`.

---

## EWQ-10 — Low — Two Night authorities can expire a verified record unpaid

**Where**

- `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`
- `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState`
  (called from `engine/compliance.ts#sweepComplianceFilings`)

**Why**

Both passes expire and settle ecosystem records. `advanceFinancialLifecycles`
runs first in `finance-system.ts` and needs `options.ecosystemPrograms`; when
that option is absent it marks a verified record `expired` without payment, so
`expireEcosystemRecordsForState` (which reads the quote fallback) finds no
`verified` record and cannot settle. Standard catalog runs pass
`ecosystemPrograms`, but direct engine/session callers that omit it silently
lose the payment.

**Fix**

One authority: delete the ecosystem settle/expire block from
`advanceFinancialLifecycles` (delegate to `expireEcosystemRecordsForState`) and
let the quote-based pass own expiry and settlement.

**Regression scenarios**

- Positive: `advanceFinancialLifecycles` with no `ecosystemPrograms` still
  settles the expiring verified record from `settlementQuoteCents`.
- Negative: `expireEcosystemRecordsForState` after settlement posts nothing.

---

## EWQ-11 — Low — Observation points unverified records at `settle_ecosystem_credits`

**Where:** `src/farmbench/engine/observe-views.ts` sales slice
(`enablingTool: 'settle_ecosystem_credits'` for every record).

**Fix:** derive the hint from status (`verified` → `settle_ecosystem_credits`,
`enrolled`/`pending` → `verify_ecosystem_credits`, `rejected` → the failed
gate).

---

## EWQ-12 — Low — `get_ecosystem_markets` NAV ignores the ledger once key

**Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` used by
`get_ecosystem_markets`.

`ecosystemCreditsNavCents` excludes records already settled in the ledger
(`hasLedgerOnceKey`), but `get_ecosystem_markets` reports per-record `navCents`
through `ecosystemNavCents`, which only checks the marker flag. A ledger
settlement without the marker would show NAV in the read tool but not in
scoring. **Fix:** pass the ledger and apply the same filter.

---

## EWQ-13 — Low — Scoring NAV fallback reads only the notes mirror

**Where:** `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents`
(fallback branch checks `(record.note ?? '') === 'credits settled'`).

**Fix:** use `ecosystemCreditsSettled(record)` so a snapshot carrying the typed
`settledYearIndex`/`settledDay` without the note mirror is not double-counted.

---

## EWQ-14 — Low — Ecosystem evidence tests encode the old log path

**Where:** `tests/ecosystem-evidence.test.ts` (`loggedState` builds hand-made
log entries without a work order) and
`tests/unit/engine/ecosystem-settlement-once.test.ts`
(`fileOperationsLog` with a recordable action and no `workOrderId`). Under the
current corroboration gate these paths fail (`NO_WORK_EVIDENCE` /
`no_filed_practice`), so the tests are stale relative to source. Not modified in
this audit. **Fix:** drive the tests through a completed work order + soil test
once EWQ-01 is fixed.

---

## EWQ-15 — Low — Verification does not reject a record past its contract end

**Where:** `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool`
→ `verifyEcosystemCreditsFromState`.

**Why:** the status gate accepts `enrolled`/`verified` records without
consulting `ecosystemRecordExpired`. Between `endsYearIndex/endsDay` and the
next Night pass a record can still be verified (and then, given the marker
fixes, settled) past its term. **Fix:** return `record_expired` from
`verifyEcosystemCreditsFromState` when `ecosystemRecordExpired(record, clock)`
is true.

---

## Resolved items not re-reported

Per the prompt's current-implementation notes, `certificationHabitatWorkRecorded` /
`certificationLowDriftTicketRecorded`, `applyTaxElection`, `fsaElectionDayFor`,
`crpEnrollmentEffects` and the CRP/eco-program resolved items were treated as
closed and are not reported. EWQ-01 is a distinct defect in
`ecosystemFieldPracticeEligible` ↔ `evaluatePracticeEvidence`, not in those
resolved symbols.

---

## Implementation status (2026-01-01)

Every finding is implemented and verified by targeted regression tests. No
finding is blocked. Several fixes live in the shared ecosystem engine and were
layered on top of the parallel entity-readiness work already in the tree
(`ecosystem-markets.ts`, `observe-views.ts`, `scoring.ts`,
`financial-lifecycle.ts`, `registry-types.ts`, `advanced-systems.ts`,
`programs.ts`).

Regression suite: `tests/unit/entity-readiness/programs-eco-water-quality.test.ts`
(26 tests, `EWQ-01`..`EWQ-15` grouped by finding ID).

| ID | Sev | Status | Files / symbols | Test / probe evidence |
|---|---|---|---|---|
| EWQ-01 | Critical | Implemented and verified | `engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` maps corroborated work-order entries as admissible (`filedByAgent: true`); `practiceEvidenceAction` corrobates a completed work order in the claim year and its acreage coverage (`insufficient_practice_coverage`); `verification.ts#evaluatePracticeEvidence` unchanged | `programs-eco-water-quality.test.ts` EWQ-01 (2 tests: fertilize work order → `verified`, 456 credits, quote 410400; no work order → `no_filed_practice:nutrient_management` + `invalid_evidence`); `ecosystem-evidence.test.ts` |
| EWQ-02 | High | Implemented and verified (intentional behaviour change) | `ecosystemEnrollmentRecord` sets `permanenceYears: program.permanence_years` (catalog, never `min(..., contractYears)`); `ecosystemProgramCatalogueRows` publishes `contractYears` (3), `seasonContractYears` (1), `permanenceYears` (3) and `seasonEnablingTool`; `ecosystemEnrollmentRecordForSeason`/`ecosystemShortTermProgram` keep the documented one-season term | EWQ-02 (3 tests: annual 3y term + 3y permanence; season 1y term + 3y permanence ending day 365; catalog publishes both); `ecosystem-evidence.test.ts` season-term test |
| EWQ-03 | High | Implemented and verified | `ecosystemRecordCoversYear`, `ecosystemStackingConflict`, `ecosystemEnrollmentDuplicate`, `ecosystemEnrollmentGuards`, `ecosystemSettlementOnceKey` (now `ecosystem:${fieldId}:${yearIndex}`, record id only as fallback) | EWQ-03 (3 tests: shared field-year once key; active 3y record blocks a different program in year 1, other field succeeds; live annual tool returns `PROGRAM_CONFLICT`); `ecosystem-evidence.test.ts` field-year conflict; `programs-eco-carbon-cover.test.ts` EC-02/EC-06 |
| EWQ-04 | High | Implemented and verified | `clearPriorSettlementMarker` + `verifyEcosystemCredits` drops a prior verification year's marker so a later contract year re-verifies and settles; same-year settlement still blocked | EWQ-04 (2 tests: year 0 settle → year 1 re-verify → settle OK with two field-year once keys; double settle same year → `ALREADY_SETTLED`) |
| EWQ-05 | High | Implemented and verified | `cropStandConflicts` + `ecosystemFieldPracticeEligible` (`crop_stand_mismatch`); both enrollment handlers pass `cropId` into the state-bound gate | EWQ-05 (2 tests: alfalfa stand + caller `cropId: 'corn'` → `FIELD_PRACTICE_INELIGIBLE`/`crop_stand_mismatch`, no fee posted; corn stand → OK, 250¢/ac fee) |
| EWQ-06 | Medium | Implemented and verified (intentional strengthening) | `ecosystemMeasurementUncertaintyPct` derives the haircut from persisted evidence (5% soil-test floor × `uncertaintyMultiplier`, imagery confidence, 10% model fallback); `verifyEcosystemCreditsFromState` passes the derived value; the enrollment handlers ignore a caller `measurementUncertaintyPct` and echo it in `ignoredArgs`; `ecosystemSoilTestEvidence` now skips a soil test whose `invalidatedAnalytes` covers `nitrateNitrogenPpm` or `all` | EWQ-06 (3 tests: caller `measurementUncertaintyPct: 0` ignored/echoed; verified credits use the 5% soil-test uncertainty (456 < 480); a nitrate-invalidated (heavy-rain) soil test → `missing_soil_test`, retryable, 0 credits) |
| EWQ-07 | Medium | Implemented and verified | `ecosystemEvidenceSummaryForState` (shared `practiceEvidenceAction` gate) drives the `observe-views.ts` sales slice `evidenceLogged` and the read tool | EWQ-07 (2 tests: completed fertilize work order counted with no agent filing; operator filing counted once) |
| EWQ-08 | Medium | Implemented and verified | `tools/registry-types.ts#TOOL_ARG_ALIASES` adds `reversal_pct → reversalPct` and `logged_actions → loggedActions`; `verify_ecosystem_credits` schema/ handler accept `logged_actions` | EWQ-08 (2 tests: `reversal_pct: 50` past permanence → half the paid quote; `reversal_pct: 0` → no clawback); `programs-eco-carbon-cover.test.ts` EC-12 |
| EWQ-09 | Medium | Implemented and verified | `cancelEcosystemEnrollmentRecord` always removes the record from the active book (`status: 'cancelled'`, `creditsIssued: 0`); the tool returns `cancelled: true` (previously a post-permanence cancel was an `OK` + `cancelled: false` no-op) | EWQ-09 (2 tests: verified record at `yearsHeld === permanenceYears` cancels with 0 clawback; early exit inside permanence cancels with 2× paid) |
| EWQ-10 | Low | Implemented and verified | `engine/financial-lifecycle.ts#advanceFinancialLifecycles` prices from the verification quote via `ecosystemSettlementCents(record)` and no longer expires a verified record unpaid when `ecosystemPrograms` is omitted; shares the field-year once key with `expireEcosystemRecordsForState` | EWQ-10 (settles from quote with no `ecosystemPrograms` option, one once-key posting, status `expired` + marker); `ecosystem-settlement-once.test.ts` |
| EWQ-11 | Low | Implemented and verified | `observe-views.ts` sales slice picks `enablingTool` by status (`enrolled`→verify, `verified`→settle, others→enroll); `observe-alerts.ts` contract-end deadline is status-aware | EWQ-11 (enrolled → `verify_ecosystem_credits`; verified → `settle_ecosystem_credits`) |
| EWQ-12 | Low | Implemented and verified | `get_ecosystem_markets` (`advanced-systems.ts`) zeroes `navCents` when a ledger once key exists, matching `ecosystemCreditsNavCents` | EWQ-12 (ledger once key without a marker → per-record `navCents` 0 and `totalNavCents` 0) |
| EWQ-13 | Low | Implemented and verified | `engine/scoring.ts#defaultEcosystemCreditsCents` uses `ecosystemCreditsSettled(record)` and the ledger once key | EWQ-13 (typed-only marker not double-counted into NAV) |
| EWQ-14 | Low | Implemented and verified | `tests/ecosystem-evidence.test.ts` and `tests/unit/engine/ecosystem-settlement-once.test.ts` now drive the real work-order / soil-test path | both files: 15 pass, 0 fail |
| EWQ-15 | Low | Implemented and verified | `verifyEcosystemCreditsFromState` returns `contract_expired` when `ecosystemRecordExpired(record, clock)` | EWQ-15 (`contract_expired` before any credit is issued) |

### Intentional behaviour changes

- **EWQ-02:** the one-season `enroll_ecosystem_market_season` option keeps a
  1-year contract term and now carries the catalog 3-year permanence; both the
  annual and season terms are published in the catalog view
  (`contractYears`, `seasonContractYears`). The published term and the
  enrolled record agree and the permanence clawback window is not truncated.
- **EWQ-06:** a soil test whose sampling conditions invalidated nitrate/all
  analytes no longer satisfies the measurement gate at any credit; the record
  stays `enrolled` and reports `missing_soil_test` until a usable retest is
  taken.
- **EWQ-09:** `cancel_ecosystem_enrollment` always cancels the record; a
  verified record past permanence exits with `reason: 'none'` and zero
  clawback instead of an `OK` no-op.

### Verification run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/programs-eco-water-quality.test.ts` | 26 pass, 0 fail |
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts tests/ecosystem-evidence.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts tests/ecosystem-evidence.test.ts tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts tests/unit/entity-readiness/programs-eco-biodiversity.test.ts` | 52 pass, 0 fail |
| `bun test tests/unit/engine/enh-eco-clawback.test.ts tests/unit/engine/p0-energy-ecosystem-integrity.test.ts tests/unit/agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts tests/unit/engine/ecosystem-sales-readiness.test.ts` | 35 pass, 2 fail (unrelated: power-export `PHASE_NOT_ALLOWED` in `p0-energy-ecosystem-integrity`; concurrent-worker power tool change, out of this entity's scope) |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts tests/unit/engine/crp-carbon-double-dip.test.ts tests/unit/fail-closed-evidence.test.ts` | 21 pass, 2 fail (unrelated: A10 `appeal_contract_default` / `quote_elevator_inspection` `INVARIANT_VIOLATION` from a concurrent invariant edit, out of this entity's scope; the ecosystem tests in that file pass) |
| `bunx biome check src/farmbench/engine/ecosystem-markets.ts src/farmbench/tools/registry/advanced-systems.ts tests/unit/entity-readiness/programs-eco-water-quality.test.ts` | 0 errors, 4 warnings (3 pre-existing `noShadow` in `advanced-systems.ts`, 0 in the new test) |
| scoped `tsc --noEmit` over the three touched files | no diagnostics emitted within the 240 s cap (environment-limited; repo type check is multi-minute) |

Golden/reference artifacts: no golden or reference-year artifact depends on
these behaviours; none were regenerated (`golden:update`, `reference:year` and
`api:manifest` were not run, per the task bounds).
