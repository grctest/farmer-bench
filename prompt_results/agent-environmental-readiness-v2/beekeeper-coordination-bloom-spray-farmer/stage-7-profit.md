# Stage 7 — Profit

Does a fixed-seed 365-day year reward coordinating with sprayers and punish careless bloom spraying, or is coordination cosmetic?

Verdict: **Not verifiable without a runtime probe; source shows coordination is consequential.** Evidence class: source-verified arithmetic; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A | — |
| Registration/availability | Live | All effects on live paths. |
| Handler | Live | `bees.ts`, `apiary-quality.ts`, `crop-completion-harvest.ts`. |
| Engine mutation | Live | Standing, fee dock, yield factor, drift health. |
| Scheduler/Night caller | Live | 365-day tick. |
| Persisted state/invariants | Live | Standing, colony health. |
| Observation/alert | Live | Buyer standing, drift exposure. |
| Ledger/NAV | Live | Contract fee and colony value. |

## Source reasoning

- Uncoordinated bloom spray with adjacent hives: −12 standing and −25% fee, plus up to 5 health points of drift, plus a 12% yield haircut on the sprayed field.
- Coordinated: no standing hit, no fee dock, no drift draw, and no 0.9 efficacy penalty.
- So coordination strictly dominates careless spraying in the model. The lever is not cosmetic.

## Why not verifiable here

- A real profit answer needs a 365-day dispatcher run at seed 42 comparing coordinated vs careless policies. No runtime probe is authorized.
- The magnitude of the standing/fee effects on final NAV is not knowable from source alone.
