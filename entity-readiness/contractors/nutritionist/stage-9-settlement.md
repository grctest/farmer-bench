# Stage 9 — Settlement and ledger/NAV

**Verdict: fully functional.** The 12000¢ fee posts exactly once as a balanced `professional_fees` debit / `cash` credit at request time; the Night reply posts nothing; cash is a scored NAV asset; the record, reply, notice and expense survive ticks and the year boundary.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `postLedgerEntry` debits `professional_fees` 12000¢ once | `src/farmbench/engine/consultation.ts:246-262`; `src/farmbench/engine/ledger.ts:112` (account), `:132-191` (balanced posting) | source-verified | Settled+durable | Pass |
| `cash` credited and `finance.cashCents` synced from ledger | `consultation.ts:257-260,268-271`; `ledger.ts:194-211` (`accountBalanceCents` asset sign) | source-verified | Settled+durable | Pass |
| Reply does not re-charge | `advanceConsultationNight` mutates only consultations + notices (`consultation.ts:331-344`); no ledger call | source-verified | Settled+durable | Pass |
| Ration change posts its own feed costs once | Independent ration tools post their own entries (`tools/registry/inputs.ts:480-549`; `tools/livestock/registry-livestock.ts:400`) — not consult-driven | source-verified | Settled+durable | Not applicable to consult loop |
| `scoreFarmRun` counts the fee via cash NAV | `src/farmbench/engine/scoring.ts:508` (`cash: state.finance.cashCents`), `:813` (`scoreFarmRun`), `:1302` (`computeDetailedNav`) | source-verified | Settled+durable | Pass |
| Consult/reply/expense survive next tick and year boundary | Seam persisted in `extendedSystems.consultations` (`consultation.ts:139-148,172-180`); `assertStateInvariants` on every tick (`tick.ts:102-104`) and persisted reads (`lat.md/remediation-state.md:15`, committed-artifact); ordinal dates cross years (`info-state.ts:196-205`) | source-verified | Settled+durable | Pass |
| Ledger balance invariant holds after posting | `assertLedgerBalanced` (`ledger.ts:213-219`) invoked by invariant hub | source-verified | Settled+durable | Pass |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'` — no caller price key admitted (`tools/registry.ts:243-256`; `tools/registry/consultation.ts:31-45`). Cost derived from `SPECIALISTS[specialistId].costCents` (`consultation.ts:238,253-260`).
- **Registration / availability predicate.** Single M/A/E entry (`tools/registry.ts:130`); engine cash gate `state.finance.cashCents < costCents` (`consultation.ts:224-226`) prevents negative balance from this path.
- **Handler.** Returns `data: { id, costCents, specialistId, arrivalDay }` on success (`tools/registry/consultation.ts:46-57`); failure code/data otherwise (`:58-62`).
- **Engine mutation.** `postLedgerEntry(state.ledger, clock, 'Consultation: Nutritionist', [debit professional_fees 12000, credit cash 12000])` (`consultation.ts:246-262`); `finance.cashCents` recomputed from `accountBalanceCents(ledger,'cash')` (`:268-271`). Because `cash` is an asset, `accountBalanceCents` returns `debits - credits` (`ledger.ts:208-210`), so the credit lowers cash by exactly 12000.
- **Scheduler / Night caller.** Reply resolution is in the always-on finance Night pass (`finance-system.ts:139`; `systems.ts:136-154,206-215`; `tick.ts:80-105`); no second posting there.
- **Persisted state + invariants.** `assertConsultationState` (`invariants-extra.ts:1006-1044`) via hub (`invariants.ts:133`); ledger balance and cash==`finance.cashCents` checked by hub (`lat.md/invariants.md:11`, committed-artifact). Notice id `NOTICE-CONSULT-${request.id}` is unique per record (`consultation.ts:336`).
- **Observation / alert.** `CONSULT_REPLY_READY` notice (`consultation.ts:340`) appears in observation notices (`observe-views.ts:2212-2237`) as a passive notice (no enabling tool, stage 11).
- **Ledger / NAV settlement.** NAV cash bucket at `scoring.ts:508`; no separate nutritionist receivable or asset bucket exists, so the fee is a one-way cash outflow.
- **Exact source symbols / evidence class.** All `source-verified`; double-entry/NAV design is `committed-artifact` (`lat.md/finance.md:7-11`, `lat.md/scoring.md:9-11`).
- **Runtime status.** Not re-probed; posting arithmetic is source-derived.

## Notes

No fee-charging defect found. The economic problem is that the 12000¢ outflow has no offsetting benefit path (stage 13), not that it posts incorrectly.
