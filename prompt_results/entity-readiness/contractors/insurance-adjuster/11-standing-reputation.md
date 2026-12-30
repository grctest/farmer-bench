# 11 — Standing and reputation

Verdict: **Fully functional, explicitly standing-neutral**. The adjuster relationship is designed to be standing-neutral: `INSURANCE_ADJUSTER_SERVICE.standingNeutral` is `true`, no code path calls `adjustReputation`/`applyRatingEvent` for a claim, appeal, denial or cancellation, and the descriptor states this. There is no hidden agency/counterparty standing band, so no standing band can override an indemnity. This is flagged as a deliberate design choice, not an omission.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Standing-neutral flag | `INSURANCE_ADJUSTER_SERVICE.standingNeutral` (`insurance-engine.ts:83`) | `true` | source-verified |
| No reputation write on claim | `rg reputation|standing` in `insurance-engine.ts`, `non-crop-insurance.ts`, `registry/insurance.ts` | no matching write; only the comment/flag | source-verified |
| No reputation write on appeal | `appeal_insurance_denial` handler | only ledger + notice | source-verified |
| No reputation write on cancel/deny | `enroll_insurance` cancel; settlement blocked | only policy/notice | source-verified |
| No standing band in pricing | premium/indemnity derive from calibrated tables/policy | no band lookup | source-verified |
| No counterparty band override | no buyer/counterparty record in the insurance paths | impossible | source-verified |
| Denial has a live consequence | yes: indemnity refused, `settledYear` set, `INSURANCE_CLAIM_BLOCKED` + denial notice (appeal currently unreachable, H-1) | live notice, dead appeal | source-verified |
| Returned payment | not a concept in this relationship (no recoupment of an already-paid indemnity exists) | N/A | source-verified |
| Lender covenant link | `cropPolicyActiveFor` feeds the `insurance_maintained` covenant (`lender.ts`) | indirect cross-domain consequence | source-verified |

## Trace

- **Tool/action & schema.** None of the nine insurance tools writes reputation. `insuranceToolEntries` / `non-crop-insurance.ts` import no reputation module.
- **Handler → engine.** Claim/denial/appeal handlers mutate only `insurance`, `programsState`, `ledger`, `finance.cashCents` and `notices`.
- **Scheduler/Night.** Settlement writes notices and ledger.
- **Observation/alert.** `get_insurance_status` description states "The adjuster is standing-neutral by design." No alert mentions standing.
- **Ledger/NAV.** Standing is not a NAV input in this relationship.
- **Invariants.** No standing invariant touches insurance.

## Notes and gaps

- **Explicit flag:** a claim, denial, appeal, cancellation or fraud does not move any standing or reputation band. This matches the descriptor and the prompt's fallback instruction to flag a standing-neutral relationship. If the benchmark wanted claim behaviour to affect the farm's commercial reputation, that would be a new requirement, not a wired feature.
- The only implemented consequence of a bad claim is economic/advisory: no indemnity, the premium stays spent, and (for fraud) a 25% fine.
