# Stage 2 — Evidence authority

## Scope

`ecosystemEvidenceValid` rejects hand-built `practiceVerified` or
`loggedActions` flags and stale dated records.

## Verdict

**Partially functional (Medium F1, Medium F2, Low F7).** The live verify tool
does not trust caller flags: `practiceVerified` is not even in its schema and
`loggedActions` are re-corroborated against persisted completed work orders.
However, practice evidence is not bound to the crop year at the work-order
level, and an invalid or premature verify attempt permanently rejects the
record for the year.

## Evidence matrix

| Gate | Public tool / action | Exact schema keys | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Source | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Verify gateway | `verify_ecosystem_credits` (`verify`) | `recordId` (required), `field_id`, `loggedActions`, `practice` | registry 1; phase `*`; no predicate | `verifyEcosystemTool` (`advanced-systems.ts:2299`) | `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:758`) | n/a (`verify` is explicit; Night only auto-settles) | record status `enrolled→verified`/`rejected`, `creditsIssued`, `lastVerificationYearIndex`, `lastVerificationDay`; `assertEcosystemRecord` | `get_ecosystem_markets`; observation `ecosystem` slice with `evidenceLogged`/`settlementQuoteCents` | none at verify (credit value in NAV only) | `ecosystem-markets.ts:280`, `:758`, `:786` | source-verified |
| Evidence shaping | `verify_ecosystem_credits` | `loggedActions`, `practice`, `field_id` | same | same | `ecosystemEvidenceValid` (`:280`) checks non-empty actions, `practice === record.practice`, field match, field exists and `acres <= field.acres` | n/a | read-only | `REJECTED` with `invalid_evidence` | none | `ecosystem-markets.ts:280–306` | source-verified |
| Work-order corroboration | implied by `verify` | n/a | n/a | `corroboratedPracticeAction` (`:251`) | requires `entry.action === action`, `entry.targetId === fieldId`, `entry.workOrderId`, `entry.yearIndex === clock.yearIndex`, complete order with matching operation/field | n/a | reads `state.extendedSystems.operationsLog` + `state.workOrders` | rejects `invalid_evidence` | none | `ecosystem-markets.ts:251–278` | source-verified |
| Practice action gate | implied by `verify` | n/a | n/a | `ecosystemFieldPracticeEligible` (`:325`) → `evaluatePracticeEvidence` | requires each `requiredActionsForPractice(record.practice)` action to have a corroborated agent-filed entry | n/a | reads same log/orders | rejects with `no_filed_practice:*` / `missing_practice_action:*` | none | `ecosystem-markets.ts:309–395`; `verification.ts:599` | source-verified |
| Soil / imagery evidence | implied by `verify` | n/a | n/a | `verifyEcosystemCreditsForYear` (`:651`) | soil_test requires `filedSoilTestForYear`; remote_sensing missing imagery sets 5% advisory | n/a | reads `field.soilTests`, `extendedSystems.imagery.orders` | `missing_soil_test` or `measurement_advisory` | reduces credits by 5% | `ecosystem-markets.ts:476–511`, `:700–730` | source-verified |

## Full trace

1. **Exposure.** `verify_ecosystem_credits` is registered once
   (`advanced-systems.ts:2299`), provider-visible, phase `*`. Its closed schema
   has `required:['recordId']` and only `recordId`, `field_id`,
   `loggedActions`, `practice`. A caller cannot pass `practiceVerified` (it is
   rejected as an additional property, not honoured).
2. **Handler.** It resolves the record and program, reads
   `fieldId`/`loggedActions`/`practice` (practice defaults to `record.practice`),
   checks `crpConservationConflict`, and calls
   `verifyEcosystemCreditsFromState(state,{record,program,evidence})`.
3. **Evidence authority.** `verifyEcosystemCreditsFromState`
   (`ecosystem-markets.ts:758`) requires the record be active or re-verifiable
   from a prior year, then calls `ecosystemEvidenceValid(evidence, record, state)`.
   That function requires shaped evidence, correct enrolled field, a real field
   with `record.acres <= field.acres`, and every caller-named action to have a
   `workOrderId` in the operations log whose work order is complete and on the
   same field with the same operation. Caller-supplied `loggedActions` alone has
   no authority.
4. **Required practice.** `ecosystemFieldPracticeEligible` then loads the
   program practice's required action set from
   `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`/`requiredActionsForPractice`
   (`:309`) and calls `evaluatePracticeEvidence`, which also demands
   `filedByAgent` and `advisory !== true`. An agent must therefore complete a
   work order and call `file_log_entry` bound to that work order
   (`records.ts:41`, `operations-log.ts:203`).
5. **Measurement extras.** For `soil_test` programs a current-year, result-
   available soil test is mandatory (`missing_soil_test`). For `remote_sensing`
   programs missing fresh imagery issues the credit with a 5% uncertainty
   haircut and `measurementAdvisory: true`.
6. **Persistence.** The handler writes the resulting record into
   `state.ecosystemMarkets.records`; `assertEcosystemRecord` validates the
   status, dates, credits and settlement fields.

## Gaps

- **F1 (Medium — still open):** practice evidence is not year-bound to the work
  order. `corroboratedPracticeAction` checks `entry.yearIndex`, but
  `fileOperationsLog` stamps a newly filed entry with the *current* clock year
  while allowing any completed work order, even one completed in a prior year;
  and `ecosystemFieldPracticeEligible` (`:325`) has no year filter at all. A
  prior-season `plant` work order plus a fresh `file_log_entry` therefore
  substantiates this season's credits. Fix at both symbols (check the work
  order's completion year from `lastProgressTick`/`createdTick`, and apply the
  same year filter in `ecosystemFieldPracticeEligible`).
- **F2 (Medium):** an `invalid_evidence` conflict (e.g. calling verify
  before filing a log, or with an empty `loggedActions`) persists
  `lastVerificationYearIndex = clock.yearIndex` alongside `status:'rejected'`.
  The next verify sees `reVerifiable=false` and returns `record_not_active`, so
  the record is unusable for the rest of the crop year and the agent must
  re-enroll and pay the registry fee again. `missing_soil_test` has the same
  terminal effect.
- **F7 (Low):** the `cropId` supplied at enrollment is not persisted or checked
  against the field's crop stand; only the program's eligible-id list is
  consulted.

## Confidence

`source-verified` for the live tool, the state-bound evidence path and the
rejection semantics; no fixed-seed dispatcher probe was run.
