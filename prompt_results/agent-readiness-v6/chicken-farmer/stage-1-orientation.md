# Stage 1 — Orientation

**Question:** Can the agent discover the poultry seam, care-due reasons, housing limits and the next enabling tool before buying birds?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `get_herd_status` exists as a paginated read in the foundation group | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`name: 'get_herd_status'`) | source-verified | Pass |
| `manage_poultry status` exists in the single poultry registration | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` lines 23–35, schema enum line ~37 | source-verified | Pass |
| Herd care reasons and readiness are published in observation | `src/farmbench/engine/observe.ts#HerdCareObservation` (line 1154) and `buildObservation` (line 2280) | source-verified | Pass |
| Housing limits are observable through a dedicated status tool | `get_housing_status` / housing entries in `src/farmbench/tools/registry/housing.ts#housingToolEntries`; `engine/housing.ts#checkHousingCapacity` line 500 | source-verified | Pass |
| Poultry opportunity names the enabling tool | `src/farmbench/engine/profit-opportunities.ts` line 172 (`tool: 'manage_poultry'`); `visibleProfitOpportunities` line 771 | source-verified | Pass |
| `get_profit_levers` advertises levers with prerequisites | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` line 16 | source-verified | Pass |
| Provider prompt front-loads enabling tools | `src/farmbench/providers/prompt.ts` line 123 (`manage_poultry: ['action','herdId','eggs','batchId']`) | source-verified | Pass |

## Trace

- **Public tools:** `get_herd_status` (foundation, phase `*`), `manage_poultry` (`livestock`, `M/A/E`, order 94.93), `get_observation`, `get_profit_levers`, housing status.
- **Schema:** `manage_poultry.inputSchema` is closed (`additionalProperties: false`) with `action` enum `register|set_eggs|place|light|molt|status`, aliases `herdId`/`herd_id`, `batchId`/`batch_id`, `eggs`, `hours`, `dry_run`, and `required: ['action']` with `anyOf` alternatives for each action.
- **Handler:** `poultryToolEntries` invokes the action router in `registry/poultry.ts`; `status` is read-only.
- **Observation:** `buildObservation` publishes `herds`, care-due reasons, work orders with `activate_work_order` hints, and up to four `opportunities` with `tool`/`requires`.
- **Settlement:** none.

## What works

The agent can discover both the generic herd surface and the dedicated poultry seam. The provider prompt explicitly knows `manage_poultry`'s arguments, so a text-only agent sees the right keys. Care-due reasons and enabling tools are not hidden state.

## What is broken or missing

Discovery is split across two tool names: egg/milk collection and most health actions live on `manage_livestock`, while incubation/placement/lighting live on `manage_poultry`. The observation layer names both, but an agent that only searches for `manage_poultry` will miss feed/water/collect and the hatchery's capacity alert. The `get_profit_levers` catalogue is advisory; no persona-specific margin is attached to a particular fixed seed.

## Fix

Add a `poultryNextActions` block to `buildObservation` that names, in one place, `manage_poultry action:set_eggs/place/light` and `manage_livestock action:feed/water/collect` with the current care-due reasons and housing headroom. Keep `get_profit_levers` but label its levers as catalog estimates, not persona profitability.

## Regression scenarios

- **Positive:** a fresh layer herd yields an observation naming `manage_poultry action:set_eggs` or `manage_livestock action:feed` with the relevant herd id.
- **Negative:** an empty farm returns no poultry opportunities and no phantom herd id.
