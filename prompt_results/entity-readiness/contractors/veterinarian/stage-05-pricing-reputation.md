# Stage 5 - Pricing, rate curves and reputation

Verdict: **Fully functional** (one Low: the fee is standing-scaled, VET-05).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fee fixed by `SPECIALISTS` | `costCents: 25_000` is the catalog base | source-verified: `src/farmbench/engine/consultation.ts:36-43` |
| Charged once to `professional_fees` | one `postLedgerEntry` with `professional_fees` debit / `cash` credit per accepted request | source-verified: `consultation.ts:452-475` |
| Actual fee | `round(costCents * reputationServiceFeeMultiplier(vet score))`; multiplier = `2 - reputationPriceMultiplier(score)`; score 50 -> 1.0, 0 -> 1.05, 100 -> 0.95 | source-verified: `consultation.ts:402-414`; `src/farmbench/engine/reputation.ts:108-129` (VET-05) |
| Invariant bound on the fee | vet records accept 0.9x-1.1x of the catalog fee; other specialists must be exact | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1460-1475` |
| Accuracy/bias not caller-controlled | `accuracy`/`bias` read from `SPECIALISTS`; no tool argument is read for them | source-verified: `consultation.ts:555-570` |
| Brief quality bounded | `clamp(0.6 + len/200, 0.5, 1)`; skill = accuracy * briefQuality so it never exceeds published accuracy | source-verified: `consultation.ts:434,555-556` |
| Standing read from persisted state | `getReputationScore(state, COUNTERPARTY.vet)` | source-verified: `consultation.ts:402-414`; `reputation.ts:144-160` |
| No cash mint | fee is a positive debit; the reply writes no cash; cancel refunds nothing for vet | source-verified: `consultation.ts:452-475,1412-1500` |

## Notes

- At neutral standing the fee is exactly 25,000c; the ±5% band is the only deviation and it is disclosed in `manage_consultation action=status` through `vetStanding.price` (`consultation.ts:1532-1540`).
- Reliability 0.90 / bias 0.04 are constants in the catalog; the seeded draw adds ±0.1 noise to confidence, which is the published model.
