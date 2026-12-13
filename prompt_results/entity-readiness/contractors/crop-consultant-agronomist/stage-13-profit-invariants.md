# Stage 13 - Profit, invariants and repeatability

Verdict: **Not established** (no seeded run). Technical support: partially functional.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fixed-seed reconciliation | not performed: no app/dispatcher/test run; no probe authorised | runtime-probed: none |
| Fee -> reply -> action cost -> NAV | 15,000c fee, 3-day reply, action costs from spray/plan work orders, NAV from cash/inventory/crops | source-verified: `src/farmbench/engine/consultation.ts:402-475,527-722`; `src/farmbench/engine/scoring.ts:800-890` |
| Repeatability: per-year headroom | per-specialist cap resets yearly, global cap does not (AGR-01) | source-verified: `consultation.ts:95-101,388-398` |
| Repeatability: standing persists | both counterparty records persist across years | source-verified: `src/farmbench/engine/reputation.ts:131-160` |
| Guard: out-of-scope brief | `VALIDATION_ERROR`, no charge | source-verified: `consultation.ts:324-334` |
| Guard: exhausted budget | `RECORD_CAP_EXCEEDED`, no charge | source-verified: `consultation.ts:388-398` |
| Guard: conflict without second opinion | spray is held with `BELOW_ACTION_THRESHOLD`, no chemical consumed | source-verified: `field-work-resistance.ts:221-263` |
| Guard: PHI block | label checks refuse the application | source-verified: `src/farmbench/tools/work-order-label-checks.ts` |
| Guard: 0% cash | `INSUFFICIENT_FUNDS` | source-verified: `consultation.ts:408-414` |
| Invariants | consultation state validated; no corruption found | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |

## Notes

- Technical support and economics are separate: the advisory and gating loop exists, but no run shows the 15,000c consult beats the crop loss it avoids. One seed could not establish it either.
