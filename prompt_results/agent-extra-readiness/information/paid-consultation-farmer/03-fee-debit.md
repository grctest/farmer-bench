# Stage 3 — Fee debit

`requestConsultation` charges the published fee as a real cash outlay. **Works.** [source-verified]

- Fee is `max(1, round(specialist.costCents * feeMultiplier))`, where the vet multiplier is state-derived from reputation (`src/farmbench/engine/consultation.ts:390-400`); caller cannot set the fee.
- `postLedgerEntry` debits `professional_fees` and credits `cash`, and `finance.cashCents` is recomputed from the ledger (`:441-458`). Insufficient cash returns `INSUFFICIENT_FUNDS` before booking (`:401-403`).
- Probe constants: `SPECIALISTS.accountant.lagDays = 5`, fee 20,000 cents (`consultation.ts:55-62`). [runtime-probed]

Verdict: not a free reply.
