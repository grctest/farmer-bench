# Stage 1: Orientation

Does the status view surface purchasable info tools, their costs and enabling actions before any spend?

- Stage gate: Exposed + Reachable
- Verdict: Functional on the normal path; the readout can hard-fail after a land sale (see NEW-01)

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Sensor catalogue with cost, hours, enabling tool | Pass | `info-value.ts:158-163` `enablingTool: buy_sensor` |
| Subscription catalogue with cost, duration, enabling tool | Pass | `info-value.ts:164-170` `enabling tool: subscribe` |
| Scouting cost and enabling tool | Pass | `info-value.ts:171-181` `enablingTool: scout_field_visit` |
| Trial cost and enabling tool | Pass | `info-value.ts:182-187` `enablingTool: run_strip_trial` |
| Forecast submission tool named | Pass | `info-value.ts:188` |
| Owned sensors / active subscriptions / scout / trial results listed | Pass | `info-value.ts:124-136` |
| Scouting cost shown for a field never scouted | **Fail** | `info-value.ts:171-181` iterates only existing `histories` |

## Trace

- Tool/schema: `get_value_of_information` (`info-value.ts:80`).
- Registration/availability: order 85.5, phase `*`.
- Handler: invoke at `info-value.ts:86-191`.
- Engine mutation: none (returns `state` unchanged at `:120-121`).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads `infoNetwork` (`readInfo(state)` at `:87`).
- Observation/alert: returns pricing rows with `enablingTool`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry/info-value.ts:80`
- Evidence class: source-verified

## What works

Before spending, the agent sees every purchasable information product, its price and the tool that buys it, plus what it already owns.

## What is broken or missing for an AI agent

Scouting cost is only listed for fields that already have a scouting history, so the first visit to a field has no quoted price. Tracked as [F09-03](findings-and-fixes.md#f09-03). In addition, the pricing loop resolves a missing field to `acres: 0` and passes it to `scoutingCostCents`, which throws; after a scouted parcel is sold this makes the whole tool fail. Tracked as NEW-01.
