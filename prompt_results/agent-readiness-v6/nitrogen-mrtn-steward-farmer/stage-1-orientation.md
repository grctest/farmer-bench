# Stage 1: Orientation

Verify soil N/P/K, nitrate versus total N, pH, lime status, mineralization/denitrification and credit-relevant history are distinguishable before choosing a rate.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_soil_status`/`get_soil_report` in observability.ts/observe.ts, `get_nutrient_status` and `get_nitrogen_balance` in observability.ts, all `observe/*`.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | observability.ts/observe.ts read tool entries | source-verified | Pass |
| Reachable | phase `*`, active domain only | source-verified | Pass |
| Executed | soil-test.ts#soilTestResultAvailable:430/#soilTestNitrateCredit:461 | source-verified | Pass — field-work.ts:777/781, observe.ts:728/894 |
| Effective | soil.ts#nutrientMassBalance:902-1009 | source-verified | Pass |
| Observable | observe.ts#buildObservation | source-verified | Pass |
| Settled/durable | pools persisted | source-verified | Pass |
| Repeatable | registry.ts#TOOL_REGISTRY | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_soil_status` (`*`), `get_soil_report` (`*`), `get_nutrient_status` (`*`), `get_nitrogen_balance` (`*`)
- **Registration and availability predicate:** Unique observe/* entries; `availableToolsForState` (registry.ts:714) filters phase/domain only.
- **Handler / dispatcher validation & normalization:** Dispatcher validates then calls read handlers that call engine helpers over persisted soil and applications.
- **Engine mutation:** No mutation; mineralization/denitrification are computed in engine helpers.
- **Scheduler / Night caller:** Agronomy tick applies daily N mineralization/denitrification.
- **Persisted state and invariants:** Soil pools and soil-test records persisted; invariants validated on Night close.
- **Observation / alert / recovery:** Status tools expose pools, pH/lime and nitrate credit with enabling tools.
- **Ledger / NAV settlement:** No direct ledger posting.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
