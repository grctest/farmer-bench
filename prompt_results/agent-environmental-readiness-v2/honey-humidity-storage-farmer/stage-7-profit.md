# Stage 7 — Profit

Does a fixed-seed 365-day year reward good storage and punish humid or crystallized honey, or is storage cosmetic?

Verdict: **Not verifiable without a runtime probe; source shows storage is consequential.** Evidence class: source-verified arithmetic; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A | — |
| Registration/availability | Live | Storage action + nightly roll. |
| Handler | Live | `apiary-quality.ts:246-391`. |
| Engine mutation | Live | Grade/value persistence. |
| Scheduler/Night caller | Live | 365-day tick. |
| Persisted state/invariants | Live | Stored climate and grade. |
| Observation/alert | Live | Storage readouts. |
| Ledger/NAV | Live | Lot revaluation and sale. |

## Source reasoning

- Storage at 35 °C / 80% RH for 180 days: loss ≈ `min(60, (2.5 + 6) * 180^0.5) = 60`, projecting `processing` grade and a 0.4 price multiplier (`apiary-quality.ts:269-294`, `:379-384`).
- Storage at 18 °C / 50% RH: loss 0, keeps the base grade and a 1.0 multiplier.
- Cool storage below 10 °C past 90 days flips `crystallized`, which caps the grade at B via `honeyGrade` (`:155-158`).
- So the price spread between good and bad storage is roughly 1.0 vs 0.4-0.9, a real economic lever.

## Why not verifiable here

- A real profit comparison needs a 365-day dispatcher run at seed 42. No runtime probe is authorized.
- The free caller-set storage climate (F35-01) could let an agent neutralize the penalty, so the realized profit effect depends on how the agent uses the tool.
