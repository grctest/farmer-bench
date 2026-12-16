# Stage 5 - Evidence

Verdict: **Fully functional** with an honestly advisory response grade.

Goal: `scoreEventResponse` is advisory-only unless a matching ledger or state mutation is proven.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Grader | `scoreEventResponse` (`src/farmbench/engine/events.ts:1382`) returns 0..1 from severity/stage and `mitigated|monitored|none|ignored`; it writes nothing | source-verified |
| Consumer | `respond_to_incident` tool (`src/farmbench/tools/registry/emergency-response.ts:92`) publishes `responseScore` with `responseBasis: 'event'`, or `responseBasis: 'ADVISORY_ONLY'` when no severity is resolvable | source-verified |
| Real consequence | the same handler posts the once-keyed `repairs`/`cash` debit and applies playbook asset effects (stage 3/4) - so the *action* settles even though the *score* does not | source-verified |
| NAV | response costs reduce cash; losses debit `losses`; both flow into `computeNav` through cash/ledger |
| Hazard count | `activeHazardCount` (`events.ts:1397`) read by the campaign tool (`src/farmbench/tools/registry/events.ts:222`) for disclosure | source-verified |

## Gate results

- Exposed: pass.
- Reachable: pass.
- Executed: pass - score is computed only from persisted event severity/stage.
- Effective: **advisory** - the grade changes no state; the ledger effect comes from the priced actions, which the audit proves separately.
- Observable: pass - the basis label tells the agent whether the grade is event-backed or advisory-only.
- Settled/durable: pass (for the action cost).
- Repeatable: pass.

No finding: the advisory grade is disclosed rather than presented as settlement.
