# Stage 3: Fee debit

Does `requestConsultation` charge the documented fee as a real cash outlay?

- Stage gate: Executed + Effective + Settled
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Cash sufficiency checked first | Pass | `engine/consultation.ts:412-414` returns `INSUFFICIENT_FUNDS` |
| Fee derived from the specialist, not the caller | Pass | `engine/consultation.ts:400-411` uses `SPECIALISTS[id].costCents` |
| Vet fee uses persisted standing | Pass | `engine/consultation.ts:402-407` `reputationServiceFeeMultiplier` |
| Balanced ledger entry posted | Pass | `engine/consultation.ts:452-468` debit `professional_fees`, credit `cash` |
| Cash balance re-derived from the ledger | Pass | `engine/consultation.ts:469-476` `accountBalanceCents(ledger, 'cash')` |
| Fee recorded on the request | Pass | `engine/consultation.ts:441` `costCents: feeCents` |

## Trace

- Tool/schema: request action.
- Registration/availability: as stage 2.
- Handler: `requestConsultation`.
- Engine mutation: appends the record and rewrites `finance.cashCents`.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `ConsultationRecord.costCents`.
- Observation/alert: tool result `costCents`.
- Ledger/NAV: `professional_fees` debit, `cash` credit.
- Source symbol: `src/farmbench/engine/consultation.ts:408`
- Evidence class: source-verified

## What works

The fee is a genuine double-entry cash outlay; no caller-supplied price can override it.

## What is broken or missing for an AI agent

Nothing.
