# Path: ecosystem credits and evidence

Scope: whether credits fail closed without filed operations evidence, and
whether one field-year can be double-claimed. Docs:
`lat.md/marketing-channels.md#Ecosystem markets`.

## The integrity path

`verifyEcosystemCreditsFromState`
(`src/farmbench/engine/ecosystem-markets.ts:501`):

1. `ecosystemEvidenceValid(evidence, record, state)` - requires a non-empty
   trimmed `fieldId`, a non-empty `loggedActions` list of non-empty strings and
   `evidence.practice === record.practice` (`:201-212`); with state it also
   requires the field to exist, `record.acres <= field.acres`, and every
   logged action to be a `filedByAgent` operations-log entry targeting that
   field (`:213-227`).
2. `ecosystemFieldPracticeEligible` (`:243-276`) checks the field, acres and
   the practice's `requiredActionsForPractice` (`:230-240`) against the
   operations log through `evaluatePracticeEvidence`
   (`src/farmbench/engine/verification.ts:604-631`), which requires
   `filedByAgent`, `targetId === fieldId` and the exact required actions.
3. `ecosystemStackingConflict` refuses a second active record on the same
   field-year with `PROGRAM_CONFLICT` (`:288-299`, used at `:537-550`).
4. `verifyEcosystemCreditsForYear` issues exactly one year of credits and
   rejects a repeat verification (`:551-567`; `already_verified_this_year` at
   `:568-573`).

A rejection writes `status: 'rejected', creditsIssued: 0` (`:514-519`,
`:529-535`, `:544-550`, `:561-567`).

## Tool surface

`verify_ecosystem_credits`
(`src/farmbench/tools/registry/advanced-systems.ts:2049-2129`) always passes an
evidence object built from caller args plus the record (`:2095-2103`). Empty
`loggedActions` or a blank field id therefore fail `ecosystemEvidenceValid`
instead of being auto-filled; the fallback `verificationEvidenceForState` at
`ecosystem-markets.ts:525-527` is unreachable once evidence is required to be
valid. The result code is `OK` only for an accepted verified record, otherwise
`REJECTED` (`:2117-2125`).

## Assessment

PASS for objective 2: a credit cannot be issued from a caller string alone; it
must bind to a real field and agent-filed operations. The stacking guard covers
ecosystem-vs-ecosystem on one field-year. Cross-program stacking is covered in
`program-conflicts.md`.

Runtime behaviour not re-probed.
