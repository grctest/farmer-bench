# Stage 3 - Evidence authority (`eco-carbon-cover`)

Whether verification reads persisted evidence and rejects hand-built
`practiceVerified` or `loggedActions` flags. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool | `verify_ecosystem_credits` (`ecosystem_markets`, phase `*`) | `advanced-systems.ts:2049-2129` | source-verified |
| Schema | `recordId` (required), `fieldId`/`field_id`, `loggedActions` (array of strings), `practice` | `advanced-systems.ts:2060-2071` | source-verified |
| `practiceVerified` argument | **not in the schema**; the tool always passes `practiceVerified: true` internally | `advanced-systems.ts:2095-2100`; `ecosystem-markets.ts:551-560` | source-verified |
| State-backed verification | `verifyEcosystemCreditsFromState` | `ecosystem-markets.ts:501-579` | source-verified |
| Evidence binding | field must exist, acres <= field, every action filed by agent with matching target | `ecosystem-markets.ts#ecosystemEvidenceValid` (`:201-227`) | source-verified |
| Required practice actions | `cover_crop` -> `['plant']` | `catalog/ecosystem-markets.ts:20-24`; `ecosystem-markets.ts#requiredActionsForPractice` (`:230-240`) | source-verified |
| Field/practice eligibility | `ecosystemFieldPracticeEligible` | `ecosystem-markets.ts:243-276` | source-verified |
| Caller `loggedActions` effect | used only by `ecosystemEvidenceValid` to check against the log; the `loggedActions` parameter of `ecosystemFieldPracticeEligible` is never read | `ecosystem-markets.ts:249`, `:264-275` | source-verified |
| Record status gate | none before verifying | `ecosystem-markets.ts:422-494`, `:501-579` | source-verified |
| Once-per-record-year gate | `lastVerificationYearIndex === yearIndex` returns the record unchanged | `ecosystem-markets.ts:467-469` | source-verified |
| Rejected record can be re-verified | yes - status is not checked | `ecosystem-markets.ts:422-494`, `:501-579` | source-verified |
| Operations-log author | `file_log_entry` writes `filedByAgent: true` entries with a free-text action and optional work-order binding | `src/farmbench/tools/registry/records.ts:24-63`; `operations-log.ts#fileOperationsLog` (`:192-258`) | source-verified |

## Trace

The verify tool cannot be handed a `practiceVerified` flag: its schema has no
such key, and the engine path sets it to true only after
`ecosystemEvidenceValid` resolves the evidence against state. `loggedActions`
from the caller are not trusted blindly - each must match an agent-filed
operations-log entry with the same action and `targetId` equal to the claimed
field.

What that proves is bounded: the operations log is itself agent-authored via
`file_log_entry` (action is a free-text string, a work order is optional), so
"state-backed evidence" means "the agent previously wrote a matching log
entry", not "the work was performed". That is the documented logbook design,
but an auditor should not read it as physical practice proof.

Verification never checks the record's status. A `rejected`, `expired` or
`cancelled` record can be verified again in a later year (the per-year gate only
compares `lastVerificationYearIndex`), which re-opens closed records (EC-02).

## Gate classification

- **Exposed: pass** - closed schema without a caller-verification flag.
- **Executed: pass** - real evidence resolution.
- **Effective: partial** - evidence is state-bound but agent-authored; no
  status gate.
