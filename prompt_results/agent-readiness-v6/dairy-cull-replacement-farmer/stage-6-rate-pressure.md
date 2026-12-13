# Stage 6 - Rate pressure

Do replacement-rate/target calculations drive real decisions, or only advice? Is turnover cost balanced against lost production and empty-stall time?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Surface | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Replacement rate | read | `replacementRate({cullRate, mortalityRate, growthRate})` rounds to 4 dp and rejects values outside 0..1 | - | - | `src/farmbench/engine/livestock-genetics.ts#replacementRate` | source-verified |
| Replacement target | `get_herd_status`, depth read | `replacementTargetForHerd({speciesId, head, cullRate, mortalityRate, growthRate})` -> `replacementRate`, `replacementTargetHead`, `replacementDue` | - | herd view `replacement` | `src/farmbench/engine/livestock-genetics.ts#replacementTargetForHerd` | source-verified |
| Live callers | `src/farmbench/tools/registry/foundation.ts` line 449, `src/farmbench/tools/livestock/registry-livestock-depth.ts` line 959 | - | - | - | - | source-verified |
| Decision use | - | no handler purchases, culls or schedules from `replacementDue`; `buy_livestock` and `cull_livestock` never read it | - | - | - | source-verified |
| Empty-stall time | - | no state field or charge for an empty milking stall; housing occupancy is read-only headroom | - | - | - | source-verified |

## Findings

- **F4 (Low): replacement pressure is advisory only.** `replacementTargetForHerd` is live in two read surfaces (prior DC-02 resolved), but nothing acts on `replacementDue`, and there is no economic signal for an empty stall, so the agent must do the turnover arithmetic itself from the displayed rate. Fix: add a `replacement` opportunity/deadline to the observation that names `buy_livestock`, or price empty-stall time in the dairy tick.
- Turnover cost is otherwise visible: purchase cost and lactation premium (stage 3), cull receipts (stage 5), and lost milk from a lower head (lactation tick).
