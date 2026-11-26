# Stage 10 — Settlement, ledger and NAV

**Stage verdict: Fully functional** — the 30,000¢ fee posts exactly once to a valid expense account, cash is recomputed from the ledger at the same tick, NAV reads that cash, and no second path recharges the consultation.

## Public tool / action and exact schema

- `manage_consultation action=request` (schema as stage 1); no caller amount field in the closed schema.

## Registration / availability predicate

Single M/A/E entry; settlement occurs synchronously inside the handler (`tools/registry/consultation.ts:39-62`), not in a Night pass.

## Handler / engine mutation

- `requestConsultation` calls `postLedgerEntry(state.ledger, clock, 'Consultation: Lawyer', [...])` with a balanced pair: `professional_fees` debit 30,000, `cash` credit 30,000 (`engine/consultation.ts:246-262`).
- Returned state replaces `ledger` and sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`263-272`), so cash and ledger agree at the same tick.

## Ledger authority

- `professional_fees` is a declared `expense` account (`engine/ledger.ts:112`); `postLedgerEntry` rejects unbalanced or closed-period postings (`ledger.ts:132-159`).
- `accountBalanceCents` for an expense/asset = debits − credits (`ledger.ts:194-211`), so the credit to `cash` reduces cash by 30,000.
- No other path references a consultation fee: exhaustive search shows `requestConsultation` is the only writer, and `advanceConsultationNight` never posts (it only writes advice/notices) (`consultation.ts:282-345`).

## Scheduler / Night caller

No Night settlement of the fee. `advanceConsultationNight` (`finance-system.ts:139`) does not post money, so no second charge occurs at reply.

## Persisted state and invariants

- `assertStateInvariants` requires ledger cash == `finance.cashCents` (`lat.md/invariants.md:11`, `invariants.ts:89`) and calls `assertConsultationState` (`invariants.ts:133`). `runTick` revalidates (`tick.ts:102-104`).
- Posting ids are `POST-${postings.length+1 padded}` (`ledger.ts:182`), unique per ledger.

## Observation / result

`status` returns `costCents` per request (`tools/registry/consultation.ts:76`); `get_balance_sheet`/`get_cash_flow_statement` derive from the same postings (`lat.md/finance.md:11`).

## NAV / scoring

`computeNav` breakdown includes `cash: state.finance.cashCents` (`engine/scoring.ts:508,635`), and `scoreFarmRun` scores terminal NAV from it (`scoring.ts:827-835`). The 30,000¢ debit therefore reduces NAV by 30,000 at the booking tick and persists into the terminal score. No separate "consultation asset" exists to offset it.

## Exact source symbols

| Symbol | File:line |
|---|---|
| fee posting | `src/farmbench/engine/consultation.ts:246-262` |
| cash recomputation | `src/farmbench/engine/consultation.ts:263-272` |
| `professional_fees` | `src/farmbench/engine/ledger.ts:112` |
| `postLedgerEntry` / `accountBalanceCents` | `src/farmbench/engine/ledger.ts:132-211` |
| NAV cash bucket | `src/farmbench/engine/scoring.ts:508,635` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:89,133` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | No caller amount | Pass | source-verified |
| Reachable | Cash guard before posting | Pass | source-verified |
| Executed | Balanced posting, cash recomputed | Pass | source-verified |
| Effective | Cash/NAV actually reduced 30,000 | Pass | source-verified |
| Observable | Fee in status and financial statements | Pass | source-verified |
| Settled | Exactly once; no Night recharge | Pass | source-verified |
| Repeatable | Deterministic posting id | Pass | source-verified |

## Regression scenarios

- **Positive:** before/after a valid `request`, `accountBalanceCents(ledger,'cash')` and `finance.cashCents` both fall by exactly 30,000, one posting with memo `Consultation: Lawyer` exists, and `computeNav` falls by 30,000.
- **Negative:** after `advanceConsultationNight` resolves the reply, no additional posting exists and cash is unchanged; a rejected request posts nothing and leaves NAV unchanged.

Runtime: **not re-probed**.
