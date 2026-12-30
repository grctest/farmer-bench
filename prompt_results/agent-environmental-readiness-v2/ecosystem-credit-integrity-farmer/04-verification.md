# 4. Verification

## Question

`verifyEcosystemCredits`, `verifyEcosystemCreditsForYear`; are credits checked
against practice?

## What the design says

`lat.md/marketing-channels.md#Ecosystem markets` says
`verifyEcosystemCreditsFromState` is the integrity path — evidence must resolve
to a real field and filed operations, `ecosystemEvidenceKind` selects a
current-year soil test or fresh imagery for soil-test / remote-sensing
programmes, and the one-year helper allows only one verification per crop year.

## What exists and what the integrity path checks

`verifyEcosystemCreditsFromState` (engine) and the `verify_ecosystem_credits`
tool (`advanced-systems.ts`, order 124) run, in order:

1. record active (`enrolled`/`pending`/`verified`, or a `rejected` record from a
   prior year);
2. `ecosystemEvidenceValid(evidence, record, state)` — evidence names the
   record's field, its `loggedActions` match the record practice, the field
   exists, `record.acres <= field.acres`, and each action is corroborated by a
   **completed work order** on that field this year
   (`corroboratedPracticeAction`, which ignores prior-year log entries);
3. `ecosystemFieldPracticeEligible` — required action set from
   `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` (cover_crop→plant,
   nutrient_management→fertilize, habitat_strip→plant), `evaluatePracticeEvidence`;
4. `ecosystemStackingConflict` (one field-year claim), `crpConservationConflict`;
5. `hasLedgerOnceKey` (field-year settled);
6. `verifyEcosystemCreditsForYear` — evidence mandatory, soil-test programme
   requires a current-year `SoilTestRecord`, remote-sensing misses cap at 5 %
   advisory uncertainty, one verification per crop year.

The integrity *intent* is genuinely state-backed: caller-supplied
`loggedActions` / `practice` cannot substitute for filed state, and the tool
wires `state` through.

## The blocking defect (Critical, F1)

The two evidence gates disagree about what a filed record is:

| Gate | Accepts |
|---|---|
| `ecosystemEvidenceValid#corroboratedPracticeAction` | any `operationsLog` entry bound to a completed work order (`filedByAgent` ignored) |
| `ecosystemFieldPracticeEligible` → `evaluatePracticeEvidence` | only `operationsLog` entries with `filedByAgent === true` bound to a field/action |

A completed plant work order is auto-logged by
`operations-log.ts#recordCompletedWorkOrder` with `filedByAgent: false` and the
work-order id. The public `file_log_entry` tool can never upgrade it:

- with `workOrderId` → `ALREADY_FILED` (an entry for that order already exists);
- without `workOrderId` → `NO_WORK_EVIDENCE` (recordable actions require a
  completed work order).

So the second gate always fails. Runtime proof
(`probes/probe-ecosystem-loop.seed1.out`):

- `practiceWork`: plant order `WO-001` **complete**, log entry
  `{action: plant, workOrderId: WO-001, filedByAgent: false}`;
- `fileBoundEvidence.code = ALREADY_FILED`;
- `fileUnboundEvidence.code = NO_WORK_EVIDENCE`;
- `seasonEnrollmentAfterPractice.code = FIELD_PRACTICE_INELIGIBLE`;
- `verificationAsShipped.code = REJECTED`, reasons
  `["no_filed_practice:cover_crop", "missing_practice_action:plant"]`.

That is the "paper-only" failure mode the audit was looking for, inverted: the
system correctly refuses paper claims, but it also refuses **real** completed
stewardship because it cannot record agent-filed evidence against a work order.

Downstream, when accepted evidence is present (probe injects one
`filedByAgent: true`, work-order-bound entry), the rest of the verification
chain is correct: `verify_ecosystem_credits` returns `OK`, `status: verified`,
`creditsIssued: 14`, `settlementQuoteCents: 25200`, and a repeat verification in
the same crop year is a no-op (`already_verified_this_year`).

## Related defect (High, F2)

The at-most-once settlement key `ecosystemSettlementOnceKey`
(`src/farmbench/engine/ecosystem-markets.ts`) is
`ecosystem:${record.id}:${fieldId}:${yearIndex}` — the record id makes it
per-record, not per field-year, despite its own comment ("even when two records
claim the same field-year"). With two records on one field-year, both settle:

- probe `/tmp` check reproduced via the dispatcher: `ECO-A -> OK`,
  `ECO-B -> OK`, cash +50,400 cents (two payments for one field-year);
- and `ecosystemCreditsNavCents` still counts the second record
  (`tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` fails at its
  `toBe(0)` assertion).

This is a correctness hole in the verification/settlement integrity boundary.
The enrollment guards normally prevent two active records for one field-year via
the tools, so this is a defence-in-depth failure rather than a reachable
double-enroll — but the ledger key is documented as the authority and the
existing tests demand it.

## Other gaps

- Failing repo tests treat this as a regression:
  `tests/ecosystem-evidence.test.ts` (4 failures),
  `tests/unit/engine/enh-slice-15b.test.ts` (2),
  `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` (5),
  `tests/unit/engine/ecosystem-settlement-once.test.ts` (3).
- Verification output is clear and actionable (`reasons`, `accepted`,
  `record.status`), but a `REJECTED` response carries no enabling tool hint.

## Evidence

- `probes/probe-ecosystem-loop.seed1.out` →
  `practiceWork`, `fileBoundEvidence`, `fileUnboundEvidence`,
  `seasonEnrollmentAfterPractice`, `verificationAsShipped`,
  `downstreamWithAcceptedEvidence.verify`.
- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`,
  `#ecosystemEvidenceValid`, `#ecosystemFieldPracticeEligible`,
  `#verifyEcosystemCreditsForYear`, `#ecosystemSettlementOnceKey`.
- `src/farmbench/engine/operations-log.ts#fileOperationsLog`,
  `#recordCompletedWorkOrder`.
- `src/farmbench/engine/verification.ts#evaluatePracticeEvidence`.

## Fix directions

1. Align the evidence contract. Either:
   - in `ecosystemFieldPracticeEligible`, build `filedActions` from the same
     corroborated work-order set as `ecosystemEvidenceValid` (a completed work
     order is the evidence); **or**
   - in `operations-log.ts#fileOperationsLog`, allow an operator filing when the
     existing bound entry is machine-filed (`filedByAgent === false`), replacing
     it in place (keep one entry per work order).
   The first is minimal and matches the docs; the second preserves the
   "agent must file its own record" requirement.
2. Drop `record.id` from `ecosystemSettlementOnceKey` when `fieldId` and the
   claim year are present: `ecosystem:${fieldId}:${yearIndex}`.
3. Return an `enablingTool` (`plant_field`, `file_log_entry`) on
   `FIELD_PRACTICE_INELIGIBLE` / `REJECTED` evidence failures.
