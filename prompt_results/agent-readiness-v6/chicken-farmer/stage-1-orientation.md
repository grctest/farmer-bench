# Stage 1 — Orientation

Question: can a fresh agent discover the poultry seam, care-due reasons, housing
limits, and the next enabling tool **before** buying birds?

## Stage verdict

**Fully functional (source-verified)** — the four read surfaces disclose the
poultry seam, housing caps, and next enabling tools without a herd. No runtime
probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `get_herd_status`, `manage_poultry`, `get_profit_levers`, `get_observation` each have exactly one registry entry | `src/farmbench/tools/registry/foundation.ts:148`, `src/farmbench/tools/registry/poultry.ts:23`, `src/farmbench/tools/registry/profit-levers.ts:21`, `src/farmbench/tools/registry/observation.ts` (one entry) |
| Reachable | yes — no livestock prerequisite on the three read tools; `manage_poultry` has no `available` predicate at all | `available` predicates checked; `buy_livestock` also has no predicate |
| Executed | yes (source) — handlers are pure reads over `state`; `manage_poultry status` delegates to the poultry engine read | `src/farmbench/engine/poultry.ts` |
| Effective | yes — reads are derived from persisted `state.livestock`, `state.clock`, and catalog data, not caller labels | `getHerdStatus`, `buildObservation` |
| Observable & recoverable | yes — `poultryNextActions` and `poultryAlerts` name enabling tools | `poultryNextActions` (`src/farmbench/engine/poultry.ts:1040`), `poultryAlerts` (`:934`) |
| Settled & durable | n/a (read only) | — |
| Repeatable & economical | n/a (read only) | — |

## Traces

### `get_herd_status` (orientation, herd read)

| Field | Value |
|---|---|
| Tool / action | `get_herd_status` (action `get_status`), domain `livestock`, phase `*`, readOnly |
| Schema | object: `herd_id?`, `detail` enum `herd`\|`cohort`\|`individual` (default `herd`), `cursor`, `limit` ≤ 25 — `foundation.ts:148-200` |
| Registration / availability | single entry in `TOOL_REGISTRY`; no `available` predicate → readable with zero herds |
| Handler | `foundation.ts:1161` branch; delegates to livestock read views |
| Engine read | `herdDetailView` in `src/farmbench/engine/observe-views.ts` includes `poultryBatches` when `herd.poultryCycle !== undefined` |
| Mutation | none |
| Scheduler / Night caller | none (read) |
| Persisted state / invariants | none written; `assertPoultryState` guards the batch arrays (`src/farmbench/engine/state/invariants-livestock.ts`) |
| Observation / alert | `poultryAlerts` (e.g. no-coop alert naming `create_housing`; light < 14 alert naming `manage_poultry action=light`; shell < 80; late broiler naming `send_to_processing`) |
| Ledger / NAV | none |
| Source symbol | `get_herd_status` entry (`foundation.ts:148`), `herdDetailView` (`observe-views.ts`) |
| Evidence class | source-verified |

What the agent can learn before buying: species caps (`HERD_HOUSING_CAPS`
layer 1500 / broiler 2500 in `livestock-systems` map, applied by
`checkHousingCapacity`), care/health threshold wording, and the poultry
opportunity card.

### `manage_poultry` `action: "status"`

| Field | Value |
|---|---|
| Tool / action | `manage_poultry` (single registry entry, order 94.93, domain `livestock`, phase `M/A/E`, write) |
| Schema | `{action: register|set_eggs|place|light|molt|status, herdId|herd_id, batchId|batch_id?, eggs?, hours?, dry_run?}` with `allOf` per-action alternatives; policy `additionalProperties: false` on the per-action objects |
| Registration / availability | one entry `poultryToolEntries` (`src/farmbench/tools/registry/poultry.ts:23`) merged at `src/farmbench/tools/registry.ts:187`; no `available` predicate → the seam is discoverable before any bird is bought |
| Handler | `managePoultry` (`src/farmbench/tools/registry/poultry.ts`) → `status` branch reads `state.livestock` and `poultryCycle` batches and calls `poultryAlerts` |
| Engine read | `poultryRegistration`, `layerProductionFactor`, `layerLayMultiplier` |
| Mutation | none for `status` (also honours `dry_run`) |
| Scheduler / Night caller | none (read) |
| Persisted state | returns `herds`, `batches`, `moltCount`, `incubatorCapacityEggs` |
| Observation / alert | returns `alerts: poultryAlerts(state).map(...)` |
| Ledger / NAV | none |
| Source symbol | `managePoultry` (`tools/registry/poultry.ts`), `poultryRegistration` (`engine/poultry.ts`), `layerProductionFactor`, `layerLayMultiplier` |
| Evidence class | source-verified |

**Defect found in this read surface (F-04, Medium):**
`managePoultry` `status` computes each batch's displayed `layMultiplier` with
`layerLayMultiplier(batch)` and **no clock**; the function returns `1` when
`clock`/placement is absent, so the readout drops the age factor and reports a
higher multiplier than production actually uses. The Night tick *does* pass the
clock (`layerProductionFactor(herd, clock)`), so the readout and the accrual
disagree.

### `get_profit_levers`

| Field | Value |
|---|---|
| Tool / action | `get_profit_levers`, domain `finance`, phase `*`, readOnly |
| Schema | `{focus?: string}` |
| Registration / availability | `profitLeversToolEntries` (`src/farmbench/tools/registry/profit-levers.ts:17`), always available |
| Handler | `visibleValidatedProfitOpportunities(state)` from `src/farmbench/engine/profit-opportunities.ts` |
| Engine read | opportunity id `poultry` (`profit-opportunities.ts:174`) — "Raise layers or broilers and sell eggs or meat", tool `manage_poultry`, `requires: 'a poultry flock'`; filtered per herd by species `layer|broiler` (`:577`, `:859`) |
| Observation / alert | the card names `manage_poultry` as the enabling tool; a layer/broiler herd activates it |
| Ledger / NAV | none |
| Source symbol | `profitLeversToolEntries`, opportunity id `poultry` |
| Evidence class | source-verified |

### `get_observation`

| Field | Value |
|---|---|
| Tool / action | `get_observation` (observation tool entry; one entry) |
| Registration / availability | always available (`phase '*'`) |
| Handler | `buildObservation` (`src/farmbench/engine/observe.ts`) |
| Engine read | `poultryNextActions` field (`observe.ts:4057`, `:6268`); `poultryFlockObservation` is embedded in the herd views |
| Observation | `poultryNextActions` (`engine/poultry.ts:1040`) returns ordered next steps: `register` (no poultry cycle), `place` (waiting batch with hatched chicks), `light` when photoperiod < 14, `send_to_processing` for a finished broiler, `manage_livestock action=collect` when `productUnits >= 12`, `manage_livestock action=sell` for stored eggs |
| Ledger / NAV | none |
| Source symbol | `buildObservation`, `poultryNextActions`, `poultryFlockObservation` |
| Evidence class | source-verified |

## Observations

- Discovery is not gated on owning birds: both `manage_poultry` and the poultry
  opportunity card are visible on an empty farm, so an agent can plan
  `buy_livestock` → `manage_poultry` before committing cash.
- `poultryNextActions` names the exact enabling tool for the registered seam
  (`register`, `light`, `place`) and for selling (`manage_livestock action=collect`
  / `action=sell`). No hidden-state hint is missing.
- The read surface does not, however, warn that registering the layer program is
  economically dominated by the unregistered baseline (F-01); the "next action"
  it recommends is `register`, which lowers revenue.
