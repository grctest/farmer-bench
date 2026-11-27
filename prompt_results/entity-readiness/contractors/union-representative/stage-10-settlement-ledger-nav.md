# Stage 10 — Settlement, ledger and NAV

**Stage verdict: Fully functional (for the debit).** The 5,000¢ debit posts
exactly once per accepted request, cash and ledger agree at the same tick, and
NAV reads cash through the shared scoring fold. No second path reuses the same
consultation ID.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| One balanced posting: `professional_fees` debit / `cash` credit | `src/farmbench/engine/consultation.ts:246-262` | source-verified |
| `postLedgerEntry` rejects unbalanced postings and closed periods | `src/farmbench/engine/ledger.ts:132-159` | source-verified |
| `finance.cashCents` re-derived from ledger balance after posting | `consultation.ts:268-271`; `ledger.ts` `accountBalanceCents` | source-verified |
| Fee uses `SPECIALISTS.union_rep.costCents`, not caller input | `consultation.ts:223,254,259` | source-verified |
| NAV includes cash as an asset; `scoreFarmRun` uses `computeNav` | `src/farmbench/engine/scoring.ts:508,635-640,865-886,813` | source-verified |
| Idempotency key combines callId with name/args/phase/day/year; identical replay returns cached result | `src/farmbench/runner/dispatcher.ts:775-793,838-842,867` | source-verified |
| Ledger/cash invariant checked every tick | `src/farmbench/engine/state/invariants.ts:96,123`; `invariants-foundation.ts` | source-verified |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request',
  specialistId:'union_rep', topic:'labour', brief}`; no price or account
  argument admitted. `result.data.costCents` reports the engine-derived amount.
- **Registration / availability predicate.** Phase `M/A/E`; the cash guard
  (`consultation.ts:224-226`) is the only economic precondition.
- **Handler.** `registry/consultation.ts:31-63`.
- **Engine mutation.** `postLedgerEntry(state.ledger, clock,
  'Consultation: Union representative', [debit professional_fees 5000, credit
  cash 5000])` (`consultation.ts:246-262`), then
  `finance.cashCents = accountBalanceCents(ledger,'cash')` (`:268-271`). Because
  the debit and credit are equal, `assertSafeInteger` and balance checks pass
  (`ledger.ts:155-159,176-177`).
- **Scheduler / Night caller.** No Night posting: the fee books synchronously
  in the handler; `advanceConsultationNight` does not touch cash or ledger
  (`consultation.ts:291-344`).
- **Persisted state + invariants.** Ledger posting and consultation record are
  committed together in the returned state; `assertStateInvariants` checks
  `cashCents` vs ledger and consultation bounds at the tick boundary
  (`invariants.ts:96,123,133`). The posting is append-only with a deterministic
  sequence id (`ledger.ts:181-188`).
- **Observation / alert.** `manage_consultation status` returns cost-related
  data only in the request result; there is no ledger-reconciliation tool
  specific to consultations. `buildObservation` publishes cash and NAV
  generally (`lat.md/tools.md:21-24`).
- **Ledger / NAV settlement.** `computeNav`/`navCore` reads `state.finance.cashCents`
  (`scoring.ts:508`); `navAssetTotalCents` sums `breakdown.cash`
  (`scoring.ts:865-886`); `scoreFarmRun` shares this fold (`scoring.ts:813`).
  Thus a 5,000¢ debit lowers NAV by 5,000¢ at the same tick, with no receivable
  or compensating asset created.
- **Exact source symbols.** `postLedgerEntry` (`ledger.ts:132`),
  `accountBalanceCents` (`ledger.ts`), `requestConsultation`
  (`consultation.ts:183`), `idempotencyKey` (`dispatcher.ts:775`),
  `computeNav` (`scoring.ts:635`), `navAssetTotalCents` (`scoring.ts:865`),
  `scoreFarmRun` (`scoring.ts:813`).

## Findings referenced

- **M-3** — idempotency is content+round scoped, not consultation-content
  scoped, so later-round retries and letter-route duplicates each post another
  balanced 5,000¢ debit. No mint, but double spend.
- **M-1** — no reversing posting exists, so a cancelled/unwanted engagement
  cannot release the debit.
