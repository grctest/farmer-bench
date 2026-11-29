# Stage 4 — Weather and thermal conditions

**Verdict: mostly functional (source-verified); FF-F3.** THI/heat reaches intake and gain; a dedicated mud/cold-pen factor is missing.

| Claim | Evidence | Source |
|---|---|---|
| `weatherForRunDay` → `runWx` | source-verified | `livestock.ts:377,496` |
| Heat intake at tick | source-verified | `livestock-tick.ts:236-239` |
| Heat alert + enabling tool | source-verified | `observe-alerts.ts:1784-1788` |
| Thermal stress → carcass weight | source-verified | sale weight from persisted condition |
| Mud/cold-pen factor | **gap** | FF-F3 |

Drought raising feed cost is a live market/feed path. No runtime probe.
