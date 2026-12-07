# Stage 4 - Evidence authority

**Verdict: Partially functional.**

`verify_ecosystem_credits` routes to `verifyEcosystemCreditsFromState`, which binds the
claim to a real field and to agent-filed operations-log entries, so hand-built
`practiceVerified`/`loggedActions` flags cannot self-attest. But for a `remote_sensing`
program like `eco-biodiversity`, a missing imagery order is only an advisory penalty, not
a rejection, and the catalog's `verification: third_party` field is never read.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `verify_ecosystem_credits` schema: `recordId`, `fieldId`/`field_id`, `loggedActions`, `practice` | `advanced-systems.ts:1705-1725` | source-verified |
| Executed | handler routes to state-backed verifier | `advanced-systems.ts:1751-1759` | source-verified |
| Executed | evidence must bind field + practice + agent-filed actions | `ecosystem-markets.ts:200-226`, `:498-532` | source-verified |
| Executed | `practiceVerified` is set internally, not from caller | `ecosystem-markets.ts:556` | source-verified |
| Effective | evidence-kind selector | `ecosystem-markets.ts:323-329` | source-verified |
| Effective | soil-test evidence is mandatory; imagery is advisory | `ecosystem-markets.ts:450-465` | source-verified |
| Effective | advisory sets 5% uncertainty and a flag, not a rejection | `ecosystem-markets.ts:471-490`, `:567-572` | source-verified |
| Exposed | `verification` catalog field | `programs.json:52`; no engine read (grep `\\.verification` finds only other domains) | source-verified |

## Trace

- **Public tool/action and schema**: `verify_ecosystem_credits` (`advanced-systems.ts:1705`).
- **Registration/availability**: no prerequisite.
- **Handler**: finds record and its program, builds evidence from caller `fieldId`,
  `loggedActions`, `practice` (`:1745-1758`).
- **Engine mutation**: `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:498-578`)
  -> `verifyEcosystemCreditsForYear` (`:421-491`) -> `verifyEcosystemCredits` (`:368-405`).
- **Scheduler/Night**: none.
- **Persisted state/invariants**: record status/credits/quote written back
  (`advanced-systems.ts:1762-1771`).
- **Observation**: `REJECTED`/`OK` with reasons `invalid_evidence`, field-practice
  reasons, `PROGRAM_CONFLICT`, `missing_soil_test`, `measurement_advisory`,
  `already_verified_this_year`.
- **Ledger/NAV**: no cash; NAV counts verified records (`ecosystem-markets.ts:581-598`).

## Notes

`ecosystemEvidenceValid` returns true when no state is supplied (`:212`), but the live
tool always supplies state, so that branch is not reachable from the public surface.
