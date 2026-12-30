# Stage 4 — Evidence authority

Status: **Not functional (source-verified impossibility)**. Verification is
intended to derive authority from persisted state — a completed `fertilize`
work order, a current-year soil test, no CRP conflict, no overlapping record,
no prior field-year settlement. The path reaches the state-bound evaluator, but
the evaluator rejects every machine-corroborated work-order entry (EWQ-01).

## Evidence matrix

| Check | Source symbol / path | Evidence class |
|---|---|---|
| Public tool is state-bound | `verify_ecosystem_credits` → `verifyEcosystemCreditsFromState` (`engine/ecosystem-markets.ts`) | source-verified |
| `practiceVerified` flag cannot be passed | tool schema is closed (`recordId`, `fieldId`, `field_id`, `loggedActions`, `practice`); handler passes `practiceVerified: true` only after state gates | source-verified |
| Evidence shape binds to the record's field/practice | `ecosystemEvidenceValid` (field match, `practice === record.practice`, non-empty actions, acreage ≤ field acres) | source-verified |
| Each claimed action must be a completed work order in the current year | `corroboratedPracticeAction` (entry.action, entry.targetId, entry.workOrderId, order.status `complete`, order.operation, order.fieldId, `entry.yearIndex === clock.yearIndex`) | source-verified |
| Required action set | `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS.nutrient_management = ['fertilize']` | source-verified |
| Machine-filed work-order entries | `autoLogEntryForWorkOrder` (`engine/operations-log.ts`) sets `filedByAgent: false`; written by `recordCompletedWorkOrder` (called from `engine/scheduler/index.ts`) | source-verified |
| Agent file path | `file_log_entry` → `fileOperationsLog` (`engine/operations-log.ts`) sets `filedByAgent: true`, requires a completed `workOrderId`, refuses duplicates (`ALREADY_FILED`) | source-verified |
| **Field-practice gate rejects machine evidence** | `ecosystemFieldPracticeEligible` copies `filedByAgent: entry.filedByAgent` into the record passed to `evaluatePracticeEvidence`, which filters `entry.filedByAgent` truthy | source-verified — **EWQ-01** |
| Soil-test evidence required for `soil_test` measurement | `ecosystemEvidenceKind` → `soil_test`; `ecosystemSoilTestEvidence` → `filedSoilTestForYear` (`engine/soil-test.ts`) with `soilTestResultAvailable` | source-verified |
| Soil test is obtainable through a public tool | `soil_test` (`tools/registry/field-work.ts`) writes `field.soilTests` | source-verified |
| Soil-test condition/warning data is ignored | `filedSoilTestForYear` only checks sampled year + availability; `SoilTestRecord.uncertaintyMultiplier` and `warnings` are never read by the credit path | source-verified — **EWQ-06** |
| Caller-declared uncertainty sets the haircut | enroll handlers accept `measurementUncertaintyPct`; `verifyEcosystemCreditsFromState` passes `record.measurementUncertaintyPct ?? 0` | source-verified — **EWQ-06** |
| CRP conflict gate | `crpConservationConflict` in handler and in `verifyEcosystemCreditsFromState` | source-verified |
| Overlap gate | `ecosystemStackingConflict(records without self, field, clock.yearIndex)` | source-verified (see EWQ-03) |
| One settlement per field-year guard | `hasLedgerOnceKey(ledger, ecosystemSettlementOnceKey(record, yearIndex))` → `FIELD_YEAR_SETTLED` | source-verified (key is per record — EWQ-03) |
| One verification per crop year | `verifyEcosystemCreditsForYear` returns the record unchanged when `lastVerificationYearIndex === yearIndex` (`already_verified_this_year`) | source-verified |
| Rejected record re-verification | `reVerifiable` when `status === 'rejected' && lastVerificationYearIndex !== current year` | source-verified |
| Credits are one year per pass | `verifyEcosystemCreditsForYear` overrides `creditsIssued` with `ecosystemCreditUnits(program, acres, 1, uncertainty)` | source-verified |
| Remote-sensing advisory | `measurementAdvisory` + 5% floor when imagery is absent (`ecosystemImageryEvidence`) — not used by `eco-water-quality` (soil_test) | source-verified |

## Complete trace

1. **Exposure.** `verify_ecosystem_credits` (domain `ecosystem_markets`, phase
   `*`, no prerequisite). Its closed schema accepts only the record id plus the
   evidence triple.
2. **Handler.** Resolves the record from `state.ecosystemMarkets.records`,
   the program from the catalog, checks `crpConservationConflict`, then calls
   `verifyEcosystemCreditsFromState(state, { record, program, evidence })`.
3. **State-bound evaluator.**
   - Status gate: accepts `enrolled`, `pending`, `verified`, or a `rejected`
     record from a prior year; everything else returns `record_not_active`.
   - `ecosystemEvidenceValid(evidence, record, state)` → field match,
     practice match, acreage bound, and every claimed action corroborated by
     a *completed* work order in the current year.
   - `ecosystemFieldPracticeEligible(state, ...)` → evaluates the required
     action against corroborated entries through
     `evaluatePracticeEvidence`.
   - Stacking conflict, CRP conflict, and `hasLedgerOnceKey` guard the
     field-year before any credit is computed.
   - `verifyEcosystemCreditsForYear` then runs the soil-test check
     (`missing_soil_test`), returns early when already verified this year, and
     calls `verifyEcosystemCredits` to issue credits; `settlementQuoteCents` is
     fixed from `ecosystemCreditPaymentCents`.
4. **State write.** The handler maps the returned record back into
   `state.ecosystemMarkets.records` and stamps `lastUpdateYearIndex/Day`.
   On rejection the record is persisted with `status: 'rejected'`,
   `creditsIssued: 0` and `rejectionReason` where applicable.
5. **Observability.** `get_ecosystem_markets` returns the record and its
   `navCents`/`pendingClawbackCents`; the sales slice reports `evidenceLogged`
   (only `filedByAgent` entries — EWQ-07) and `settlementQuoteCents`.
6. **Fail-safe.** A malformed or absent evidence payload is rejected with
   `invalid_evidence`; malformed `loggedActions` cannot mutate state.

## Critical finding

**EWQ-01 (Critical)** — `evaluatePracticeEvidence` requires
`entry.filedByAgent === true`, but the scheduler's completed-work-order entry
sets `filedByAgent: false`, and `file_log_entry` refuses to file a second entry
for that same order (`ALREADY_FILED`). The only admissible evidence is therefore
unreachable. Every legitimate `eco-water-quality` verification ends `rejected`
with `no_filed_practice:nutrient_management` / `missing_practice_action:fertilize`.
No credits are issued; settlement, clawback and NAV never come into play.

Other stage findings: **EWQ-06** (caller-declared uncertainty and ignored
soil-test condition data), **EWQ-07** (observation evidence counter disagrees
with the gate), **EWQ-03** (overlap guard, inherited from stage 3).
