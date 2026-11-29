# Stage 4 — Weather and thermal conditions

**Verdict: mostly functional (source-verified); C-F1.** Heat reaches intake and condition; a dedicated THI→conception/early-loss factor is missing.

| Claim | Evidence | Source |
|---|---|---|
| `weatherForRunDay` → `runWx` | source-verified | `livestock.ts:377,496` |
| Heat intake at tick | source-verified | `livestock-tick.ts:236-239` |
| Heat alert + enabling tool | source-verified | `observe-alerts.ts:1784-1788` |
| THI→conception / early loss | **gap** | `livestock-breeding.ts:317-328` uses condition/health/disease only (C-F1) |

Seasonality is real weather state; a drought/drought-event path exists. No runtime probe.
