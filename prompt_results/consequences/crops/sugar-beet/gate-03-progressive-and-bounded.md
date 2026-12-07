# Gate 3 — Progressive and bounded

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

Degradation worsens monotonically under explicit clamps.

| Mechanism | Bound | Evidence |
|---|---|---|
| Late planting | Linear 0.008/day from day 111, floored at 0 | `timing-curves.ts:413`, `:433` |
| Sucrose decay in clamp | `sugarPct − min(elapsed,90)·0.015·mult` clamped to 11–21 | `crop-quality.ts:1547` |
| Tare rise in clamp | `tarePct + min(elapsed,90)·0.01·mult` clamped to 4–20 | `crop-quality.ts:1553` |
| Clamp condition multiplier | protected 1, warm 1.8, wet 2.4, frozen 3 | `crop-quality.ts:266` |
| Quality keep from regrade | `clamp(after/before, 0.6, 1)` | `crop-quality.ts:1566` |
| Frost per night | `clamp(-tMinC·0.005, 0, 0.05)` | `crop-quality.ts:471` |
| Cumulative storage loss | capped at 0.95 | `storage-state.ts` invariant; `crop-quality.ts:529` |

Every curve is clamped and integer-rounded at settlement. **Verdict: pass (source-verified).**
