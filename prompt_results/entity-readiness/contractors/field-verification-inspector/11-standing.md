# Stage 11 — Standing and reputation

**Verdict: Pass.** Passing inspections are standing-neutral; a *failed* spray-card check deliberately debits a neighbour's standing, and no failed path silently improves standing. The clean-audit credit is the only pass-side value effect (and is unreachable per VER-C1).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `verificationFieldsFor` derives fields only from persisted outcomes, log and chain | `verification.ts#verificationFieldsFor:841-908` (no community/reputation import) | source-verified |
| PASS side moves no standing/reputation band | `verification.ts:313-577` (no standing write on PASS); `recordVerificationOutcome:752-838` (no standing write) | source-verified |
| Failed spray card debits neighbour standing by 5 and adds a complaint | `scheduler.ts:1004-1027` | source-verified |
| Credit is the only pass-side standing-adjacent effect | `lat.md/compliance-trade.md:67-69`; `verification.ts:911-913` | source-verified |
| Delegation review telemetry counted, not rewarded with standing | `verification.ts#delegationVerificationTelemetry:722-737` | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field`, `verify_ecosystem_credits` (no standing/price override keys).
- **Registration/availability:** as stage 1.
- **Handler:** neighbour standing write only inside the `spray_card` ISSUE branch (`scheduler.ts:1012-1026`); no pass-side write.
- **Engine mutation:** none to community or reputation state on PASS; failed ecosystem claims set record status `rejected` only (`ecosystem-markets.ts:657-678`).
- **Scheduler/Night:** no Night standing pass triggered by verification.
- **Persistence/invariants:** neighbour standing validated by `invariants-community.ts` (out of scope except for this write).
- **Observation/alert:** reasons and `downstreamCode` reflect the standing debit; `get_verification_status` has no standing field.
- **Ledger/NAV:** standing affects NAV through the general standing bucket (`scoring.ts`), not a verification-specific payout.
- **Evidence class:** source-verified.

## Findings

- None. Explicitly flag: verification is standing-neutral on pass; the only standing move is a negative one on a failed spray card, consistent with the design docs.
