# Stage 9 — Settlement and ledger/NAV

**Verdict: fully functional.** `postLedgerEntry` debits `professional_fees` 15000¢ exactly once per consult, does not re-charge when the reply arrives, `cash` flows into NAV, and the consult/reply/expense survive the next tick and year boundary.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `professional_fees` is a valid expense account | `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` (`{ id: 'professional_fees', type: 'expense' }`) | source-verified | Settled | Pass |
| 15000¢ debited once at request | `consultation.ts:246-262` (`amountCents: specialist.costCents` = 15000) | source-verified | Settled | Pass |
| No re-charge when reply arrives | `advanceConsultationNight` `consultation.ts:282-345` has no `postLedgerEntry` | source-verified | Settled | Pass |
| `finance.cashCents` recomputed from ledger, not caller label | `consultation.ts:268-271` (`accountBalanceCents(ledger,'cash')`) | source-verified | Settled | Pass |
| `cash` included in NAV | `src/farmbench/engine/scoring.ts:508` (`cash: state.finance.cashCents` in `navCore`) | source-verified | Settled | Pass |
| Fee and reply persist across tick/year boundary | seam `extendedSystems.consultations` (`consultation.ts:138-148,172-180`); invariant `invariants-extra.ts:1006-1044` | source-verified | Durable | Pass |
| Balanced ledger enforced | `postLedgerEntry` `ledger.ts`, `assertLedgerBalanced` in `assertStateInvariants` (`ledger.md` mapping) | source-verified | Durable | Pass |
| Treatment triggered by advice posts its own costs once | `createSprayWorkOrder`/scheduler posts fuel/wear (`scheduler/index.ts`), independent of consult | source-verified | Settled | Pass |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'` books and charges (schema stage 1); `action:'status'` reads the record (no charge).
- **Registration / availability predicate.** Single `observe` entry phase `M/A/E` (`tools/registry/consultation.ts:21-24`).
- **Handler.** `tools/registry/consultation.ts:39-62` returns `data.id`/`costCents` on success.
- **Engine mutation.** `postLedgerEntry` debits `professional_fees` / credits `cash` 15000¢ (`consultation.ts:246-262`); `withConsultations` persists the record (`:263-272`). No ledger mutation in Night reply.
- **Scheduler / Night caller.** `advanceConsultationNight` in `finance-system.ts:139` resolves reply on Night without posting.
- **Persisted state + invariants.** `assertConsultationState` (`invariants-extra.ts:1006-1044`), `assertLedgerBalanced` via `assertStateInvariants` (`invariants.ts:133`), `postLedgerEntry` rejects unbalanced postings (`ledger.ts`).
- **Observation / alert.** `CONSULT_REPLY_READY` notice (`consultation.ts:340`); `status` echoes `costCents`? No — it omits `costCents`/`briefQuality` (`tools/registry/consultation.ts:70-80`); AGRO-005.
- **Ledger / NAV settlement.** Single debit reduces `cash`, which is a NAV asset (`scoring.ts:508`); `scoreFarmRun` uses the same ledger/state (`scoring.md:7-11`).
- **Exact source symbols / evidence class.** All `source-verified`; "settlement pays professional fees" is `committed-artifact` (`lat.md/information-programs.md:55`).
- **Named cross-checks.** `postLedgerEntry` `consultation.ts:246`, `CHART_OF_ACCOUNTS` `ledger.ts`, `computeNav`/`navCore` `scoring.ts:508`, `assertConsultationState` `invariants-extra.ts:1006`.

## Gaps carried forward

- No settlement defect found for this stage. (Economic *benefit* is absent — that is stage 13, not a settlement bug.)
