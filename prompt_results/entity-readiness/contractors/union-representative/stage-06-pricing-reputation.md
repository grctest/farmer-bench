# Stage 6 — Pricing and reputation (fee, accuracy, bias, conflict)

**Stage verdict: Partially functional.** The 5,000¢ debit is engine-authoritative,
single-shot and balanced; accuracy/bias shape a confidence label. The fee is not
caller-adjustable and guards prevent phantom mints. But the accuracy/bias never
change an economic outcome, and the price/bands are not visible before paying.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Fee is `SPECIALISTS.union_rep.costCents = 5000`, read from state, not from args | `src/farmbench/engine/consultation.ts:57-64,223-238` | source-verified |
| Insufficient-cash guard rejects before any posting | `consultation.ts:224-226` | source-verified |
| Balanced posting `professional_fees` debit / `cash` credit, cash re-derived | `consultation.ts:246-271`; `src/farmbench/engine/ledger.ts:132-159` | source-verified |
| Fee is the cheapest of the six specialists | `consultation.ts:16-65` | source-verified |
| Accuracy 0.80 / bias 0.06 enter `confidence` and low-confidence branch, not an outcome | `consultation.ts:299-323` | source-verified |
| `conflict:false` for union rep, so it never forces `seek_second_opinion` on conflict grounds | `consultation.ts:63`; `:320` | source-verified |
| No cancellation/refund; fee posts at request time | `consultation.ts:246-262`; `registry/consultation.ts:30-85` | source-verified |
| Design intent: fee schedule, accuracy/bias, honest conflict posture | `lat.md/providers.md:1-5`; `lat.md/information-programs.md:51-55` | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request',
  specialistId:'union_rep', topic:'labour', brief}`. The generated schema admits
  no fee/price/amount key; the handler reads no numeric argument at all
  (`registry/consultation.ts:31-45`). Therefore the 5,000¢ fee is not
  caller-adjustable. `result.data.costCents` is output-only.
- **Registration / availability predicate.** Phase `M/A/E`; no cash predicate
  on availability — the cash guard lives in the handler and returns
  `INSUFFICIENT_FUNDS`, leaving state unchanged.
- **Handler.** `registry/consultation.ts:31-63`.
- **Engine mutation.** `requestConsultation` checks cash
  `state.finance.cashCents < specialist.costCents` (`:224-226`), then performs a
  single balanced posting and re-derives `finance.cashCents` from the ledger
  (`:246-271`). Brief quality is `clamp(0.6 + trimmed.length/200, 0.5, 1)`
  (`:232`), used only to scale `skill` at reply time.
- **Scheduler / Night caller.** `advanceConsultationNight` computes
  `skill = accuracy * briefQuality` and
  `confidence = clamp(skill - bias + (draw-0.5)*0.2, 0.3, 1)` on the isolated
  `consult.reliability` stream (`consultation.ts:299-315`). A low confidence
  (`<0.6`) or a `conflict` specialist selects `seek_second_opinion`
  (`:319-323`). The union rep's `conflict:false` means only the confidence path
  can degrade its advice.
- **Persisted state + invariants.** `costCents`, `briefQuality`,
  `conflictOfInterest`, `confidence` are persisted on the record
  (`consultation.ts:127-135`); invariants require `costCents >= 0`, confidence
  in 0..1, and a closed suggestion enum (`invariants-extra.ts:1026-1037`).
- **Observation / alert.** `manage_consultation status` exposes
  `conflictOfInterest` and `confidence` but not fee/lag/accuracy/bias
  (`registry/consultation.ts:69-80`). `consultationAlerts` reports status only.
- **Ledger / NAV settlement.** Exactly one posting per accepted request; no
  mint on rejection (early returns leave `state` untouched); no refund path on
  cancellation or failure. NAV effect is purely the cash reduction
  (`scoring.ts:508,865-886`).
- **Exact source symbols.** `SPECIALISTS` (`consultation.ts:16`),
  `requestConsultation` (`:183`), `postLedgerEntry` (`ledger.ts:132`),
  `advanceConsultationNight` (`consultation.ts:282`), `uniform`
  (`consultation.ts:300`), `assertConsultationState`
  (`invariants-extra.ts:1006`).

## Findings referenced

- **H-2** — accuracy/bias shape only a label; no economic or compliance effect.
- **H-3** — price and reputation bands not disclosed before the debit.
- **M-1** — no cancellation/refund; the fee is non-recoverable even when the
  engagement is useless.
