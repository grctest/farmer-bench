# Stage 2 - Ecosystem credit evidence

Test question: does `verifyEcosystemCreditsFromState` fail closed without filed operations evidence?

Verdict: **PASS** - it fails closed. A secondary defect (F-27-02) makes the failure destructive.

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Evidence must be shaped and bound | `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (237-263): non-empty field id, every logged action non-empty, practice must equal the record practice; with state, the field must exist, record acres <= field acres, and every action must match an agent-filed operations-log row with `targetId === fieldId` | source-verified |
| State-backed verification | `#verifyEcosystemCreditsFromState` (633-744): inactive record short-circuits (646-656); invalid evidence -> `rejected` (657-663); practice/field check via `#ecosystemFieldPracticeEligible` (664-678); stacking conflict -> `PROGRAM_CONFLICT` (680-693); CRP conflict (694-703); settled field-year once key (704-715); one verified year (716-732) | source-verified |
| Required actions are practice-derived | `#requiredActionsForPractice` (266-276) | source-verified |
| One verification per crop year | `#verifyEcosystemCreditsForYear` (535+) with the settlement once key check; `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` = 1 (72) | source-verified |
| Live tool calls the state path | `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool` (2195-2292): `verifyEcosystemCreditsFromState` at 2258, persists `outcome.record` at 2269-2288 | source-verified |
| Enrollment pays a registry fee | `enrollEcosystemTool` (2043-2193), fee ledger at 2145-2164 | source-verified |

## Trace

Without evidence: `verify_ecosystem_credits {recordId}` arrives with empty `loggedActions`; `ecosystemEvidenceValid` returns false; the function returns `{record: {...record, status: 'rejected', creditsIssued: 0}, accepted: false, reasons: ['invalid_evidence']}`. The tool persists that rejected record and returns `REJECTED`.

With forged evidence: `fieldId` must exist and every action must be an agent-filed log row for that field; a hand-typed action string cannot satisfy it.

With a real practice: `ecosystemFieldPracticeEligible` checks the field, acreage and required actions; then stacking, CRP and once-key guards run; the year helper issues credits with measurement uncertainty and a settlement quote.

## Codes and score effects

- `REJECTED` with reasons `invalid_evidence`, `PROGRAM_CONFLICT`, `FIELD_YEAR_SETTLED`, `already_verified_this_year`, `measurement_advisory`.
- Accepted verification sets `creditsIssued` and `status: 'verified'`; the NAV bucket `ecosystemNavCents` then prices it (stage 3).

## Finding

F-27-02 (Medium): every failure marks the record `rejected` and the tool persists it, so a missing or malformed evidence call permanently destroys an enrolled record that the agent paid the registry fee for. The evidence gate should fail closed on *crediting*, not on the *record*. Details in `findings-and-fixes.md`.
