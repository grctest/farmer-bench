# Stage 4 - Verification

Are credits checked against practice before they are issued?

## Public surface

| Tool | Location | Phase |
| --- | --- | --- |
| `verify_ecosystem_credits` | `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool` (order 124) | `*` (mutation; Night rejected by the dispatcher) |

Engine path: `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:501-579`) ->
`verifyEcosystemCreditsForYear` (`ecosystem-markets.ts:422-494`) -> `verifyEcosystemCredits`
(`ecosystem-markets.ts:369-406`).

## What the design docs promise

`lat.md/marketing-channels.md#Ecosystem markets`: "`verifyEcosystemCreditsFromState` is the
integrity path - evidence must resolve to a real field and filed operations, and
`ecosystemEvidenceKind` selects a current-year soil test or fresh imagery as extra evidence for
soil-test and remote-sensing programs - while the one-year helper allows only one verification
per crop year."

## Source trace

`verifyEcosystemCreditsFromState` (order of checks):

1. `ecosystemEvidenceValid(evidence, record, state)` - evidence is shaped, `practice` equals
   `record.practice`, the named field exists, `record.acres <= field.acres`, and every named
   action appears in the operations log with `filedByAgent`, matching `action` and
   `targetId === evidence.fieldId` (`ecosystem-markets.ts:201-227`, `514-520`).
2. `ecosystemFieldPracticeEligible` - re-checks field, acres and the practice's required
   actions through `evaluatePracticeEvidence` (`ecosystem-markets.ts:243-276`, `521-535`;
   `verification.ts:604-637`).
3. `ecosystemStackingConflict` on the claim field for the current year -> `PROGRAM_CONFLICT`
   (`ecosystem-markets.ts:536-550`).
4. `verifyEcosystemCreditsForYear` - evidence mandatory, current-year soil test for
   `measurement: 'soil_test'`, 5% uncertainty + `measurementAdvisory` when a remote-sensing
   program lacks fresh imagery, once-per-year dedupe by `lastVerificationYearIndex`, then one
   year of credits and a persisted settlement quote (`ecosystem-markets.ts:422-494`).

The tool handler resolves the record and catalog program, defaults `fieldId` to
`record.fieldId`, defaults `practice` to `record.practice`, and replaces the persisted record
with the outcome (`advanced-systems.ts:2052-2125`).

## What works

- Verification is state-backed on this path: it requires a real field, real operations-log rows, a matching practice string and, for soil-test programs, a current-year available soil test.
- Empty or mismatched evidence is rejected (`invalid_evidence`), not silently accepted.
- A rejected record keeps `creditsIssued: 0`, and the tool returns `REJECTED` with reasons.
- Once-per-year dedupe prevents repeated issuance to the same record in one crop year.
- A stacking conflict is refused before credits are issued.

## What is broken or missing for an AI agent

- **The evidence is free-text and agent-authored** (`ECO-01`). `file_log_entry` writes any `action`/`targetId` without binding a completed work order (`records.ts:24-51`), and both `ecosystemEvidenceValid` and `evaluatePracticeEvidence` accept such rows. The log entry is not checked against the enrollment year or term either, so a prior-year or unrelated entry can substantiate a current claim.
- **Evidence may come from a different field than the enrolled record** (`ECO-15`). Neither layer requires `evidence.fieldId === record.fieldId`; the claim field is taken from evidence, so a fee paid on field A can be verified with work logged on field B.
- **The eligible crop is not rechecked** (`ECO-02`). Verification never reads the field's stand or the record's (absent) crop.
- **Measurement uncertainty is caller-chosen** (`ECO-04`).
- **Remote-sensing programs need no imagery**: a missing order only adds 5% uncertainty and an advisory flag (`ecosystem-markets.ts:463-477`), so the biodiversity program can be verified from an operations-log string alone.

## Readiness

The tool is reachable and mutates state, and it is materially better than a raw caller flag. It is not yet an integrity gate for stewardship: the evidence chain terminates at an agent-writable text log with no work-order, acreage, date or field-identity binding.

## Fixes

`findings-and-fixes.md` ECO-01, ECO-02, ECO-04, ECO-15.
