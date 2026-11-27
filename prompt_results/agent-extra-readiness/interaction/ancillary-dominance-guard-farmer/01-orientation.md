# Stage 1 — Orientation

## Question

Before calling an ancillary offer, does the agent see the cap, the remaining dominance headroom, and its strike status through the public observation/tool surface?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:11` says the published cap is enforced cumulatively within a phase and a capped call returns `OK` with the capped amount in `data`. `lat.md/tools.md#Observations:19-24` promises a compact agent view of farm truth; `lat.md/tool-catalog.md#Info, compliance, and systems:37-43` includes `get_profit_levers` as a read-only list of revenue levers with prerequisite tools. `lat.md/error-model.md#Tool result codes:13-19` says codes map to an agent-visible `ok`/`rejected` status, and `lat.md/tools.md#Dispatcher sessions:13-17` describes three-strike locks with `lockedUntilPhase`. Together these imply an agent can learn the cap and its current standing before spending a round on ancillary work.

## What works

- `get_observation` is live and reachable: with `--seed 1`, `invokeTool(session, 'get_observation', {})` returned `ok: true`, `code: 'OK'`.
- `get_profit_levers` is live and names the money path: its result contains `{ id: 'custom_work', label: 'Record custom-hire ancillary income', tool: 'record_ancillary_income', requires: 'a completed neighbour job' }` (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:290-294`).
- Both `post_custom_offer` and `record_ancillary_income` are provider-visible, phase `M/A/E`, and their schemas expose `offerId`, `rateCents`, `units`, `offFarmHours`, `completed`, `clientId`, and the cost fields.
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`) publishes 31 keys including `opportunities`, `cashFlow`, `notices`, and `workOrders`, matching the documented shape.

## What is broken or missing for an AI agent

- **No ancillary cap or headroom in the observation.** Serializing a fresh `--seed 1` observation (`ancillary-probe-v2.ts` A1 / `obs-terms-probe.ts` L1) found no `ancillary`, `capCents`, `phaseCap`, or `remainingCap` substring. The only `headroom` hit is `herds[].housingHeadroom`, i.e. livestock housing, not ancillary headroom. Because `state.extendedSystems.ancillary` is also `null` at the start, the agent cannot see even a zeroed cap state.
- **No strike/lock status in the observation.** `strike`, `failure`, and `lockedUntilPhase` are all absent. Strike state lives only in `ToolSession.failureCounts`/`lockedCalls` (`src/farmbench/runner/dispatcher.ts:269-270`), which is session-internal and not projected into any read tool.
- **The lever's prerequisite is wrong/incomplete.** `get_profit_levers` says "a completed neighbour job" but the handler rejects any call without a posted offer (`src/farmbench/tools/registry/finance.ts:1728-1800`); the enabling tool `post_custom_offer` is never named. An agent that follows the lever verbatim receives `NO_OFFER`, which is a strike-bearing rejection.
- **Provider schema hides wage inputs.** `wageCentsPerHour` and `ownerHours` are absent from the exported schemas of both ancillary tools while `additionalProperties` is `false` (probe K0), so a native tool-calling agent cannot supply them.

## Fix

1. Add an `ancillary` view to `buildObservation` carrying `phaseCapCents`, `recordedThisPhaseCents`, `remainingPhaseCapCents`, `seasonIncomeCents`, `remainingSeasonCapCents`, `dominanceBlocked`, and current strike count / `lockedUntilPhase` from session context (the dispatcher already attaches session context in `observationWithSessionContext`).
2. Change the `custom_work` opportunity `requires` string to "post_custom_offer with rateCents and units" and add `post_custom_offer` to `get_profit_levers` or to the observation's enabling-tool hints.
3. Add `wageCentsPerHour` and `ownerHours` to `ALL_TOOL_ARG_KEYS` (or a `TOOL_ARG_KEYS_BY_NAME` entry for `record_ancillary_income`) and regenerate `api-manifest.json`.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/tools/registry/finance.ts#financeToolEntries:138`, `:1664-1722`; `src/farmbench/engine/profit-opportunities.ts:290-294`; `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:241`, `#fallbackArgKeysFor:376`; `src/farmbench/runner/dispatcher.ts:269-270`; probe fields `A1.observation`, `A2.toolSchemas`, `A2.profitLevers`, `L1.*`.
