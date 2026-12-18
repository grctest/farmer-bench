# Stage 2 — Evidence authority

**Verdict: Partially functional.** The live verify path binds the caller's `fieldId`/`loggedActions`/`practice` to persisted operations-log rows, so a hand-built `practiceVerified` flag or a fabricated action list is rejected. The remaining gap is that those log rows are not year-bound: a prior-year filed row satisfies a current-year claim (EC-02, Medium).

## Intent from the design docs (source-verified)

`lat.md/compliance-trade.md#Records and logbooks` says verification "with state ... requires a retained log row bound to the checked work-order id, so a hand-typed action cannot clear a record check", and `lat.md/marketing-channels.md#Ecosystem markets` says `verifyEcosystemCreditsFromState` is "the integrity path — evidence must resolve to a real field and filed operations". `lat.md/compliance-trade.md#Finance, certification and program authority` names `certificationEvidenceCorroborated` as the sibling dated-record corroborator.

## Evidence matrix

| Item | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Log filing | `file_log_entry` (`records.ts#recordsToolEntries`) | phase `*` | `fileOperationsLog` | appends bounded dated entry | `executeCommand` writes non-agent rows | `extendedSystems.operationsLog[]` (120 cap, `operations-log.ts:14`), `yearIndex`, `day`, `filedByAgent`, `targetId` | `operationsLogAlerts` in observation | — | `operations-log.ts#fileOperationsLog` (L199-248), `#OperationsLogEntryState` (L34-46) | source-verified |
| Shape + field binding | none (engine helper) | engine | `ecosystemEvidenceValid(evidence,record,state)` | none | — | requires `fieldId` non-empty, `loggedActions` non-empty, `practice===record.practice`, field exists, `acres<=field.acres`, each action in log with `filedByAgent && action=== && targetId===fieldId` | — | — | `ecosystem-markets.ts#ecosystemEvidenceValid` (L237-263) | source-verified |
| Practice evidence grade | none (engine helper) | engine | `ecosystemFieldPracticeEligible` → `evaluatePracticeEvidence` | none | — | maps log rows to `{action,targetId,filedByAgent}` **only** (drops `yearIndex`/`day`) | — | — | `ecosystem-markets.ts#ecosystemFieldPracticeEligible` (L279-312), `verification.ts#evaluatePracticeEvidence` (L599-626) | source-verified |
| Verify tool | `verify_ecosystem_credits` — `recordId` (required), `field_id`, `fieldId`, `loggedActions`, `practice`; `additionalProperties:false` | order 124, phase `*` | `verifyEcosystemTool` → `verifyEcosystemCreditsFromState` | record `status:verified`, `creditsIssued`, `lastVerificationYearIndex/Day`, quote | none (agent-invoked only) | `ecosystemMarkets.records[]`; invariant checks quote/year/day | result `record`, `accepted`, `reasons` | no cash at verify | `advanced-systems.ts#verifyEcosystemTool` (L2195-2292), `ecosystem-markets.ts#verifyEcosystemCreditsFromState` (L633-744) | source-verified |
| Extra evidence kinds | none (engine helper) | engine | `ecosystemEvidenceKind` + soil-test/imagery resolvers | none | — | soil_test: current-year filed test; remote_sensing: fresh imagery (+5% advisory if absent) | — | — | `ecosystem-markets.ts#ecosystemEvidenceKind` (L360-366), `#ecosystemSoilTestEvidence` (L369), `#ecosystemImageryEvidence` (L382) | source-verified |

## Full trace (source-verified)

1. `verifyEcosystemTool` (`advanced-systems.ts:2216`) finds the record by `recordId`, resolves the program by `record.programId`, checks the CRP conservation conflict, then builds evidence from caller `fieldId || record.fieldId`, caller `loggedActions` (filtered to strings), and `practice || record.practice` (L2235-2266).
2. `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:633`) checks record status `enrolled|pending|verified`, then calls `ecosystemEvidenceValid(evidence, record, state)` at L657. With `state` supplied, `ecosystemEvidenceValid` verifies the field exists, `record.acres <= field.acres`, and **every caller-declared action resolves to a persisted `filedByAgent` log row on that field** (L254-262). A fabricated `loggedActions` list or a hand-built `practiceVerified` flag cannot pass — the tool's closed schema does not even accept `practiceVerified`, and the state-backed helper hardcodes `practiceVerified: true` only after evidence passes (L722).
3. It then calls `ecosystemFieldPracticeEligible` (L664) → `evaluatePracticeEvidence`, which requires the catalog action set for the practice (`plant` / `fertilize` / `plant`+`terminate`) with the same agent-filed rows.
4. Stacking conflict (L680), CRP conflict (L694), and field-year settlement once-key (L704) are checked before `verifyEcosystemCreditsForYear` issues exactly one year of credits (L716).

## Resolved items (do not re-report)

- **Live verify binds caller evidence to operations-log rows** — confirmed at `ecosystem-markets.ts#ecosystemEvidenceValid` (L237-263) and its call at `verifyEcosystemCreditsFromState:657`. The older "practice evidence is forgeable / self-attested" finding is resolved; no hand-typed action passes without a persisted log row.
- **F101-01 distinct action sets** — confirmed at `catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`.

## Open finding

**EC-02 (Medium): evidence is not year-bound.** `OperationsLogEntryState` carries `yearIndex` and `day` (`operations-log.ts:34-46`), and the operations log retains up to 120 entries (`MAX_OPERATIONS_LOG_ENTRIES`, `operations-log.ts:30-31`). But `ecosystemEvidenceValid` matches on `filedByAgent && action && targetId` only (L254-262), and `ecosystemFieldPracticeEligible` maps log rows to `{action,targetId,filedByAgent}`, discarding the date before `evaluatePracticeEvidence` grades them (`ecosystem-markets.ts:304-309`). `evaluatePracticeEvidence`'s `PracticeEvidenceRecord` has no year/day field. Consequence: a `plant`/`fertilize` row filed in a prior crop year (still within the 120-row window) can substantiate a current-year credit claim, and one filed action set can be reused year after year without new work. For a "credits as the enterprise" season this defeats the per-year verified-credits premise. Exact fix and regression scenarios: `findings-and-fixes.md#EC-02`.

## Gate assessment

- **Exposed/Reachable/Executed:** pass — closed schema, one registry entry, state-backed handler.
- **Effective:** partial — year binding missing (EC-02); the distinct-action and field-binding halves are effective.
- **Observable/recoverable:** partial — rejection reasons (`invalid_evidence`, `missing_soil_test`, `PROGRAM_CONFLICT`, `FIELD_YEAR_SETTLED`, `already_verified_this_year`) are specific and non-destructive, but the observation slice does not disclose per-record evidence counts (EC-06).
- **Settled/durable:** pass — verification writes typed `lastVerificationYearIndex/Day` and a quote; no cash moves yet.

**Evidence class:** all rows source-verified; no runtime probe.
