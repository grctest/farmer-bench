# Stage 5 - Pricing, rate curves and reputation

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fee fixed by `SPECIALISTS` | 15,000c base; only the vet is standing-scaled, so the agronomist is charged exactly 15,000c | source-verified: `src/farmbench/engine/consultation.ts:44-51,402-414` |
| Charged once to `professional_fees` | one ledger post per accepted request | source-verified: `consultation.ts:452-475` |
| Invariant enforces exact fee | non-vet specialists must equal the catalog fee | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1458-1475` |
| Accuracy/bias not caller-controlled | read from `SPECIALISTS` | source-verified: `consultation.ts:555-570` |
| Brief quality bounded | `clamp(0.6 + len/200, 0.5, 1)`; skill = accuracy * briefQuality | source-verified: `consultation.ts:434,555-556` |
| Conflict persisted and read | `conflictOfInterest` on the record from the catalog; `conflictNoted` set at reply; the spray hold reads both | source-verified: `consultation.ts:436-450,639`; `field-work-resistance.ts:221-263` |
| No cash mint from brief/args | brief length only changes briefQuality within bounds; the fee is a debit | source-verified: `consultation.ts:402-475` |

## Notes

- The information-source twin is also priced 15,000c with the same 0.86/0.12 profile (`info-network.ts:75-84`).
