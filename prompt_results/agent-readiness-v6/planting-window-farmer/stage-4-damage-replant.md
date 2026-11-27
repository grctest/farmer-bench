# Stage 4: Damage and replant

Verify crusting emergence loss, frost kill, population triggers and season feasibility are persisted by agronomy/Night and that recommendations match the live stand.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_replant_advice` (observability.ts:2426); replant expressed through `plant_field` with `replant:true` (registry-work-order-planting.ts:1058).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | observability.ts#getReplantAdvice | source-verified | Pass |
| Executed | observability.ts:2436-2485 | source-verified | Partial — caller day steers verdict |
| Effective | crop-zones.ts:1445 / :1467 | source-verified | Pass — persisted damage consumers |
| Observable | observability.ts:2462-2484 | source-verified | Partial — V28-02 |
| Recovery | plant_field replant branch :1058 | source-verified | Pass |
| Settled/durable | stand damage persisted | source-verified | Pass |
| Repeatable | pure replant curves | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_replant_advice` (`*`), `plant_field` with `replant:true` (`*`)
- **Registration and availability predicate:** Unique entries; replant path requires the same activation prerequisites as planting.
- **Handler / dispatcher validation & normalization:** Caller `plantingDay` is preferred over `stand.plantingDay` (observability.ts:2447-2450) and passed to `replantTriggered` (:2454).
- **Engine mutation:** `crustLossPct` and `replantRecommended` are stored on the crop stand by crop-zones.ts:1445/1467.
- **Scheduler / Night caller:** No separate Night job; stand effects persist through crop completion.
- **Persisted state and invariants:** Stand damage fields persisted and validated by state invariants.
- **Observation / alert / recovery:** `replantFeasible` uses `Math.max(0, 365 - state.clock.day) * 12` remaining GDD (observability.ts:2462-2468).
- **Ledger / NAV settlement:** Advice itself posts no cash; replant work order is priced normally.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V28-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
