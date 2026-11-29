# Stage 5 — Health, mortality and biosecurity (fish pond, rerun3)

Verified current: 0.005 daily mortality is applied at Night, count never goes negative, and poor water/overstocking compound stress; no named pond disease/treatment model. Verdict: mostly functional (FP-04).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 0.005 daily mortality | `FISH_DAILY_MORTALITY_RATE=0.005`, `advanceAquacultureNight` | source-verified | pass |
| Count non-negative | `Math.max(0, ...)` in mortality/stock updates | source-verified | pass |
| Stress compounding | `mortality = 0.005 * (1 + stress)` from water/ration | source-verified | pass |
| Named disease/treatment | absent | source-verified | FP-04 |

## Full trace

- **Tool/action:** `care_for_fish_pond`, water structures; no treatment tool.
- **Handler/Night:** mortality applied to persisted fingerling/fish count; observable in pond status.
- **Persisted state:** health/mortality; no caller health label.

## Findings / now-fixed

- FP-04 (Low): no named pond disease state or treatment tool.
- Now-fixed: FP-01's water-driven mortality is live (stage 2).
