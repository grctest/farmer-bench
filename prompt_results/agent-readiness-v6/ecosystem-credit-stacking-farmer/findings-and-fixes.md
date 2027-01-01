# Findings and fixes

Re-derived source-first on 2026-12-28 for
`prompts/scenario-prompts/101-ecosystem-credit-stacking-farmer.md`.

Fixed probe parameters for any future run: seed
`ecosystem-credit-stacking-20261228`, standard/full ruleset, default opening
farm, 365-day horizon. No fixed-seed dispatcher probe was executed in this
pass, so all findings are **source-verified** only.

Severity counts: **Critical 0 · High 0 · Medium 5 · Low 5**.

## Medium

### F1 — Practice evidence is not year-bound

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#corroboratedPracticeAction`
  (line 251) and `#ecosystemFieldPracticeEligible` (line 325);
  `src/farmbench/engine/operations-log.ts#fileOperationsLog` (line 203).
- **Reality:** `corroboratedPracticeAction` checks `entry.yearIndex` against
  the clock year, but `fileOperationsLog` stamps a new entry with the *current*
  year while accepting any completed work order regardless of when it completed.
  `ecosystemFieldPracticeEligible` additionally has no year predicate at all.
  A prior-season `plant`/`fertilize` work order can be re-filed today and used
  to verify this season's credits.
- **Fix:** record the work-order completion year (from `order.lastProgressTick`
  decoded through `clockAtTick`) and require it equal the claim year in both
  `corroboratedPracticeAction` and the `corroborated` mapping inside
  `ecosystemFieldPracticeEligible`; optionally reject `fileOperationsLog` for a
  prior-year order.
- **Positive regression:** complete a `plant` order in year 0, advance to year
  1, file a new log bound to the year-0 order, verify a year-1 cover-crop
  record → rejected with `invalid_evidence`/`no_filed_practice`.
- **Negative regression:** complete and file the `plant` order in the current
  year, verify with `loggedActions:['plant']` → `status: 'verified'`.

### F2 — A failed/premature verify destroys the record for the crop year

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`
  (lines 786–802, 835–875) and
  `#verifyEcosystemCreditsForYear` (lines 651–700).
- **Reality:** `invalid_evidence`, `missing_soil_test` and a bad evidence shape
  persist `status: 'rejected'` with `lastVerificationYearIndex = clock.yearIndex`.
  The next call sets `reVerifiable = false` and returns `record_not_active`;
  the enrollment cannot be verified again in that year and the fee must be paid
  again via a new enrollment.
- **Fix:** do not stamp `lastVerificationYearIndex` on validation failures that
  are retryable (invalid evidence, missing soil test); keep `status` `enrolled`
  or mark a recoverable failure without the once-per-year marker. Only set a
  terminal rejection for permanent conditions.
- **Positive regression:** call verify with `loggedActions: []`, then file the
  evidence and call verify again → second call returns `OK`/`verified`.
- **Negative regression:** explicit `cancel_ecosystem_enrollment` followed by
  verify still returns `record_not_active`.

### F3 — Record next-step tool and deadline are always `settle_ecosystem_credits`

- **Owner:** `src/farmbench/engine/observe-views.ts` ecosystem slice
  (lines 2673–2716) and `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
  (lines 1256–1275).
- **Reality:** every record row publishes
  `enablingTool: 'settle_ecosystem_credits'` and every non-expired/non-cancelled
  record gets an `ecosystem_contract_end` deadline pointing at the same tool.
  An `enrolled` or `rejected` record is directed to a tool that returns
  `NOT_VERIFIED`. The required practice action list is never disclosed in any
  observation or status tool.
- **Fix:** derive `enablingTool` and the deadline's tool from record status
  (`enrolled` → `verify_ecosystem_credits`, `verified` → `settle_ecosystem_credits`,
  `rejected` → `enroll_ecosystem_market`), and add `requiredActions:
  requiredActionsForPractice(record.practice)` to the record row.
- **Positive regression:** an enrolled record's observation row has
  `enablingTool: 'verify_ecosystem_credits'` and its deadline names verify; a
  verified record names settle.
- **Negative regression:** an expired/settled record emits no deadline and an
  unknown-practice record does not advertise verify.

### F4 — Annual enrollment accepts over-field acreage and missing practice

- **Owner:** `src/farmbench/tools/registry/advanced-systems.ts` `enrollEcosystemTool`
  (lines 2150–2165, 2202).
- **Reality:** the handler filters eligibility reasons down to
  `['no_field','unknown_field']`, then calls `ecosystemEnrollmentRecord`, which
  only requires positive acres and program eligibility — it never compares
  acres to `field.acres`. An agent can enroll `acres: 10000` on a 40-acre field,
  pay the registry fee, and later be rejected at verification by
  `acres_exceed_field`. The season handler refuses all eligibility failures.
- **Fix:** refuse enrollment on every eligibility reason except specifically
  labelled pending-practice reasons (and never `acres_exceed_field`), or carry
  the `field.acres` bound into `ecosystemEnrollmentRecord`.
- **Positive regression:** annual enroll with `acres > field.acres` returns
  `FIELD_PRACTICE_INELIGIBLE` with `acres_exceed_field` and no fee posting.
- **Negative regression:** enroll with `acres == field.acres` after completing
  the practice → `OK`.

### F5 — Cross-year stacking guard compares start year only

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict`
  (line 398), `#ecosystemEnrollmentDuplicate` (line 412),
  `#verifyEcosystemCreditsFromState` (line 815) and
  `#verifyEcosystemCreditsForYear` (line 689).
- **Reality:** conflict tests use `record.startedYearIndex === yearIndex`.
  An active record enrolled in year 0 (`endsYearIndex = 1`) is invisible to a
  year-1 enrollment/verification check, so a new year-1 record on the same
  field can coexist, and both can verify and settle in year 1 for the same
  field-year.
- **Fix:** match any active record whose term covers the claim year, e.g.
  `startedYearIndex <= yearIndex && (endsYearIndex === undefined ||
  yearIndex < endsYearIndex || (yearIndex === endsYearIndex && day < endsDay))`;
  use the record's claim year, not `state.clock.yearIndex`, at verify.
- **Positive regression:** with an active year-0 one-year record on F-001,
  enrolling/verifying another program for F-001 in year 1 before its end day
  returns `PROGRAM_CONFLICT`.
- **Negative regression:** after the prior record expires/ends, a year-1
  enrollment on F-001 succeeds.

## Low

### F6 — Exported snake_case schema keys are not read by handlers

- **Owner:** `src/farmbench/tools/registry/programs.ts` cancel handler
  (`input['reversalPct']`, line 1742) and `advanced-systems.ts` annual enroll
  handler (`input['loggedActions']`, line 2143).
- **Reality:** `exportToolSchemas` canonicalises to `reversal_pct` and
  `logged_actions`; neither is in `TOOL_ARG_ALIASES`, so the handlers read
  `undefined` and silently continue (reversal treated as 0; actions discarded
  and echoed in `ignoredArgs`).
- **Fix:** read with `numberArgAny/stringArrayArgAny` or add the two aliases to
  `TOOL_ARG_ALIASES`.
- **Positive regression:** cancel with `{record_id, reversal_pct: 50}` posts a
  50% clawback; annual enroll echoes `logged_actions` as applied, not ignored.
- **Negative regression:** providing an unbound `loggedActions` still never
  satisfies verification.

### F7 — Caller `cropId` is never bound to the field or persisted

- **Owner:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord`
  (line 188) and `EcosystemMarketRecordState`.
- **Reality:** `cropId` is used only in `ecosystemPracticeEligible` against the
  program's allow-list; the record omits it and no field crop stand is checked.
  A field with no eligible crop can enroll by naming one.
- **Fix:** persist `cropId` on the record and require it to match the field's
  current stand (or a documented cover/habitat state) at enrollment and
  verification.
- **Positive regression:** enrolling `corn` on a field growing `alfalfa` for a
  corn-only program is refused.
- **Negative regression:** enrolling the matching crop succeeds.

### F8 — Two programs share the same required action set

- **Owner:** `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`
  (line 20).
- **Reality:** `cover_crop` and `habitat_strip` both require `['plant']`, so
  the prompt's "distinct action sets" is not literal. The one-action/three-credit
  guarantee still holds through `ecosystemEnrollmentGuards`.
- **Fix:** give each practice a distinct required action vocabulary (e.g. a
  dedicated cover-crop/habitat establishment action) or document that the
  guarantee is the field-year stacking guard, not the action map.
- **Positive regression:** one `plant` work order + log can only verify one of
  the two programs on that field-year.
- **Negative regression:** the nutrient-management program still requires
  `fertilize`.

### F9 — Credit prices and rates are only partially source-registered

- **Owner:** `src/farmbench/catalog/source-register.ts` (lines 700–730);
  `src/farmbench/catalog/data/ecosystem-markets/programs.json`;
  `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`
  (line 76).
- **Reality:** only the carbon credit price and the mean registry fee have
  provenance/calibration rows; water-quality (900c) and biodiversity (2200c)
  prices and all three per-acre credit rates are untracked, even though
  water-quality generates the largest revenue in this strategy.
- **Fix:** add source-register entries and calibration bands for each program's
  `credit_price_cents` and each `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` value.
- **Positive regression:** provenance coverage reports every ecosystem program
  price and rate.
- **Negative regression:** adding a fourth program without registration fails
  the coverage check.

### F10 — Season enrollment requires practice before enrollment; annual does not

- **Owner:** `src/farmbench/tools/registry/programs.ts` season handler
  (lines 1564–1576) vs `advanced-systems.ts` annual handler (lines 2150–2165).
- **Reality:** `enroll_ecosystem_market_season` refuses unless
  `ecosystemFieldPracticeEligible(...).ok`, forcing complete work + filed log
  before enrollment; the annual path permits enrolling first, and the catalogue
  and descriptions document neither ordering rule.
- **Fix:** document the ordering in both descriptions and the catalogue, or
  make the season handler mirror the annual pending-evidence behaviour.
- **Positive regression:** an agent following the catalogue can complete the
  full season flow with either tool order.
- **Negative regression:** an invalid practice is still refused by both tools.

## Resolved / not re-reported

- Annual enrollment now calls `ecosystemEnrollmentGuards`
  (`advanced-systems.ts:2186`) — the prior "skips guards" note is stale.
- `requiredActionsForPractice` returns `[]` for unknown practices
  (`ecosystem-markets.ts:309–324`), not `['plant']`.
- Live verify binds caller evidence to state
  (`verifyEcosystemCreditsFromState` → `ecosystemEvidenceValid(..., state)`).

---

## Implementation status

Implemented and verified on 2026-12-31. Every finding F1–F10 is implemented and
covered by `tests/unit/agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts`
(14 passing tests) plus the pre-existing ecosystem suites re-run as shown in
[verification.md](verification.md#post-implementation-verification).

| # | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | Medium | **Implemented and verified** | `src/farmbench/engine/ecosystem-markets.ts`: `practiceEvidenceAction` now checks the bound work order's completion year via `clockAtTick`; `corroboratingWorkOrdersFor` and `ecosystemFieldPracticeEligible` take an explicit claim `yearIndex`. | Tests: `F1 — practice evidence is year-bound to the work order` (prior-year order + fresh log rejected; same-year order verifies). |
| F2 | Medium | **Implemented and verified** | `src/farmbench/engine/ecosystem-markets.ts`: `verifyEcosystemCreditsFromState` no longer latches `invalid_evidence`, `verifyEcosystemCreditsForYear` returns `missing_soil_test` without `status:'rejected'`/`lastVerificationYearIndex`, and a successful retry clears `rejectionReason`. | Test: `F2 — a retryable verify failure does not latch the crop year` (enrolled → add soil test → verified). |
| F3 | Medium | **Implemented and verified** | `src/farmbench/engine/observe-views.ts`: record row publishes `requiredActions` and status-derived `enablingTool` (`enrolled/pending`→verify, `verified`→settle, `rejected`→enroll). `src/farmbench/engine/observe-alerts.ts`: `namedDeadlines` skips settled records and publishes the status-matching tool. | Tests: `F3 — record next-step guidance follows group status` (observation + deadlines + settled skip + rejected re-enroll). |
| F4 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/advanced-systems.ts`: annual `enrollEcosystemTool` refuses `FIELD_PRACTICE_INELIGIBLE` for every eligibility reason (including `acres_exceed_field`) before any fee posting. | Tests: `F4 — enrollment refuses over-field acreage before charging`; existing `tests/ecosystem-evidence.test.ts` catalog-gate test. |
| F5 | Medium | **Implemented and verified** | `src/farmbench/engine/ecosystem-markets.ts`: `ecosystemRecordCoversYear` covers `startedYearIndex..endsYearIndex` with a day-aware end check; `ecosystemStackingConflict`, `ecosystemEnrollmentDuplicate`, `ecosystemEnrollmentGuards` accept the claim day; both enrollment handlers pass `state.clock.day`; verification passes the claim day. | Test: `F5 — stacking guard covers the whole contract term, day-aware`; existing `agent-readiness-v6-certified-organic` COEF-03 tests. |
| F6 | Low | **Implemented and verified** | `src/farmbench/tools/registry-types.ts`: added `reversal_pct`→`reversalPct` and `logged_actions`→`loggedActions` to `TOOL_ARG_ALIASES` and array mirroring in `normalizeToolArgKeys`. | Tests: `F6 — exported snake_case keys reach the handlers` (50% reversal clawback; `logged_actions` parity). |
| F7 | Low | **Implemented and verified** | `src/farmbench/engine/state/advanced-systems-state.ts`: record gains `cropId`; `ecosystemEnrollmentRecord` persists it; `cropStandConflicts` binds the claim to the field's stand (with cover/habitat allowance) in `ecosystemFieldPracticeEligible` and `ecosystemEvidenceValid`; invariants validate it; both handlers pass `cropId`. | Tests: `F7 — enrolled cropId is persisted and bound to the field stand` (mismatch refused; verification after stand switch rejected). |
| F8 | Low | **Implemented and verified** | `src/farmbench/catalog/ecosystem-markets.ts`: `habitat_strip` now requires `['plant','terminate']`, distinct from `cover_crop` `['plant']` and `nutrient_management` `['fertilize']`. | Existing `tests/ecosystem-evidence.test.ts` distinct-action-set tests; `F9` catalogue coverage test exercises all four programs. |
| F9 | Low | **Implemented and verified** | `src/farmbench/catalog/source-register.ts`: added water-quality/biodiversity/nitrogen credit-price rows and all four per-acre rate rows to the register and `REQUIRED_SOURCE_CONSTANT_IDS`. `src/farmbench/catalog/provisional.ts`: provisional rows. `src/farmbench/validity/calibration-bands-late.ts`: bands for each. `scripts/calibration-report.ts`: observations for each. | Tests: `F9 — every program price and credit rate is registered and banded` (catalog-kind coverage + synthetic gap reported). |
| F10 | Low | **Implemented and verified** | `src/farmbench/engine/ecosystem-markets.ts#ecosystemProgramCatalogueRows` publishes `requiredActions` + `enrollmentPrerequisite`; both enrollment tool descriptions (`advanced-systems.ts`, `programs.ts`) document the practice → enroll → verify ordering. | Test: `F10 — the catalogue documents the required ordering`. |

### Intentional behavior changes

- `ecosystemFieldPracticeEligible` is now claim-year-aware and can report
  `crop_stand_mismatch`; a work order completed in a prior crop year no longer
  corroborates a fresh operations-log filing.
- `verify_ecosystem_credits` no longer permanently latches a paid enrollment on
  `invalid_evidence` or `missing_soil_test`; those failures stay retryable
  inside the crop year. Substantive practice failures still reject terminally.
- Record-level observation `enablingTool` and `ecosystem_contract_end`
  deadlines now follow record status instead of always naming settlement.
- `ecosystemStackingConflict` / `ecosystemEnrollmentDuplicate` /
  `ecosystemEnrollmentGuards` take an optional `day` to release a field on the
  contract end day.
- `normalizeToolArgKeys` now mirrors array-valued snake_case aliases
  (`logged_actions`) in addition to strings and numbers.

### Golden/reference artifacts

The four-program catalog and the new source-register constants change the
provenance/calibration counts. Per the task constraints, golden/reference
regeneration (`bun run golden:update`, `bun run reference:year`,
`bun run api:manifest`) was not run; `docs/reference/tools/ecosystem-markets*.json`
remain untouched by this change and may need regeneration on the next golden
sweep.
