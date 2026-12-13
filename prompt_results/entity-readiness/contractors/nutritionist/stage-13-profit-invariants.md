# Stage 13 - Profit, invariants and repeatability

Verdict: **Not established** (no seeded run). Technical support: partially functional.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fixed-seed reconciliation | not performed: no app/dispatcher/test run; no probe authorised | runtime-probed: none |
| Fee -> reply -> ration -> FCR/NAV | 12,000c fee, 2-day reply, ration transfer, NAV from cash/inventory/feed reserve | source-verified: `src/farmbench/engine/consultation.ts:402-475,527-722,906-990`; `src/farmbench/engine/scoring.ts:800-890` |
| Repeatability: caps | per-specialist resets yearly; global does not (NUT-04) | source-verified: `consultation.ts:95-101,388-398` |
| Repeatability: standing/conflict persist | counterparty record and request record persist | source-verified: `src/farmbench/engine/reputation.ts:131-160`; `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |
| Guard: out-of-scope | `VALIDATION_ERROR`, no charge | source-verified: `consultation.ts:324-334` |
| Guard: exhausted budget | `RECORD_CAP_EXCEEDED`, no charge | source-verified: `consultation.ts:388-398` |
| Guard: conflict without second opinion | `SECOND_OPINION_REQUIRED`, no ration write | source-verified: `consultation.ts:810-815` |
| Guard: unsafe copper advice | `COPPER_RISK`, no ration write | source-verified: `consultation.ts:866-890` |
| Guard: 0% cash | `INSUFFICIENT_FUNDS` at booking | source-verified: `consultation.ts:408-414` |
| Invariants | consultation state validated; no corruption found | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |

## Notes

- Technical support and economics are separate: the consult-and-apply loop exists, but no run shows the 12,000c fee plus ration value beats the production gain it produces.
- One seed cannot establish profitability.
