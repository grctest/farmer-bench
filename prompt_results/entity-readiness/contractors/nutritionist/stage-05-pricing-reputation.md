# Stage 5 - Pricing, rate curves and reputation

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fee fixed by `SPECIALISTS` | 12,000c base; only the vet is standing-scaled, so the nutritionist pays exactly 12,000c | source-verified: `src/farmbench/engine/consultation.ts:52-60,402-414` |
| Charged once to `professional_fees` | one ledger post per accepted request | source-verified: `consultation.ts:452-475` |
| Invariant enforces exact fee | non-vet specialists must equal the catalog fee | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1458-1475` |
| Accuracy/bias not caller-controlled | read from `SPECIALISTS` | source-verified: `consultation.ts:555-570` |
| Brief quality bounded | `clamp(0.6 + len/200, 0.5, 1)`; skill = accuracy * briefQuality | source-verified: `consultation.ts:434,555-556` |
| Conflict persisted and read | record flag from the catalog; `conflictNoted` at reply; the apply gate reads it | source-verified: `consultation.ts:436-450,639,810-815` |
| No cash mint | brief length only moves briefQuality within bounds; fee is a debit | source-verified: `consultation.ts:402-475` |

## Notes

- The conflict bias at reply (`actionDraw = draw - bias`) shifts a conflicted reply toward `treat`, but application requires a cleared second opinion, so the conflict cannot directly become a ration change.
