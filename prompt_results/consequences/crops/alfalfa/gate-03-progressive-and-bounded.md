# Gate 3 — Progressive and bounded

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| Mechanism | Bound | Evidence |
|---|---|---|
| Stand age decay | `clamp(1 − max(0, age−1)·0.08, 0.65, 1)` | `crop-quality.ts:592` |
| Maturity feed factor | `clamp((0.55+q·0.45)·age − delay·0.02, 0.4, 1.05)` | `crop-quality.ts:1940` |
| Rain damage | capped at 1 from 4-day precip/30 | `crop-completion-harvest.ts:550` |
| Combustion loss | at most 20% in one night | `forage.ts:154` |
| Establishment | `clamp(..., 0.55, 1.05)` | `crop-quality.ts:588` |
| Forage quality | `clamp(quality·age·(1−delayPenalty−rainPenalty), 0, 1)` | `crop-quality.ts:606` |

Every decay is clamped and monotonic. **Verdict: pass (source-verified).**
