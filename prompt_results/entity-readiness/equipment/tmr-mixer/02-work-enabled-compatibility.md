# 02 — Work enabled and compatibility

## Scope

Verify the wagon has a real, reachable and effective work path: the registered `mix_tmr` action, its schema, provider visibility, availability predicate, dispatcher routing and handler; and whether the `construct` capability is bound to a work order for the wagon rather than shadowed by a second registration.

## Evidence matrix

| Gate | Public surface / symbol | Registration + availability | Handler + mutation | Scheduler / Night | Observation | Evidence |
|---|---|---|---|---|---|---|
| Mix action exposed | `mix_tmr` (order 51.1, `src/farmbench/tools/registry/inputs.ts:598`) | Registered once in `inputsToolEntries`; `TOOL_BY_NAME` throws on duplicates; no `placeholder` → `providerVisibleTools` shows it | Closed `inputSchema` listing `machineId`, `herdId`, hay/silage/grain/protein/mineral lot + kg aliases, pad/feed condition flags | Direct synchronous handler, not a work order | Returns `lotId`, `machineId`, `mixingHours`, `fuelBurnL`, `wearPoints`, `calibrationDebitPct`, `condition`, `herdId` | source-verified |
| Availability | `availableToolsForState` (`src/farmbench/tools/registry.ts:1086`) | `mix_tmr` is in `LIVESTOCK_ONLY_TOOLS`, so it requires `hasDomain(state, 'livestock')`; phase `M/A/E` (not Night, not Reflection) | n/a | n/a | `get_observation` / `get_action_capacity` do not list mix availability directly | source-verified |
| Schema admits handler args | `mix_tmr.inputSchema` | Both camelCase and snake_case keys present; `fallbackArgKeysFor` documents the same set (`src/farmbench/tools/input-schema-fallbacks.ts:646`) | Handler reads every listed alias via `tmrFirstLotId`/`tmrFirstKg`/`stringArgAny` | n/a | n/a | source-verified |
| Component validation | `mix_tmr` handler (`inputs.ts:618-1190`) | Any `mix_tmr` call | Requires hay, silage, grain (or protein alias) and mineral lots, each a feed kg lot from its allowed SKU; enforces grain share 40–85% and per-component min/max shares; rejects before any mutation | n/a | Rejection `INSUFFICIENT_INVENTORY` / `VALIDATION_ERROR` with `missing` or `component` | source-verified |
| Wagon binding | `mix_tmr` selection | Requested `machineId` or first `tmr_mixer` that is delivered, not grounded, not out of service, condition > 0, not laid up, service not overdue, lease not expired | Refuses a non-`tmr_mixer` with `NO_CAPABLE_EQUIPMENT` | n/a | `NO_CAPABLE_EQUIPMENT` names `repair_machine` / `schedule_maintenance` / `buy_machine` | source-verified |
| `construct` capability | `create_work_order(operation: 'construct')` (`src/farmbench/tools/registry-work-orders.ts:851`) + `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:440`) | Only for `structureId`/`assetId` construct jobs; `isYardOnlyMachine` (`capacity.ts:313`) keeps the wagon out of generic field capacity | Binds a `construct`-capable machine and an operator; validates attachment/loader gate | Scheduler dispatch, wear, breakdown, progress | Work-order observation + `get_machinery_status` | source-verified |
| Operator / crew gate on mixing | none | — | `mix_tmr` reads no operator, skill, crew-hour or capacity budget | The mix consumes no scheduler slot and no operator hours | none | source-verified |

## End-to-end trace

`mix_tmr` is a single synchronous tool call: validate components → validate wagon state → validate pad/feed flags → compute mixing hours and fuel → wear the wagon → post ledger → replace the four source lots with one `tmr-ration` lot carrying `components` and `tmrMix` → stamp `fedTMRUntilDay/Year` on the target dairy herd. It does not create a `WorkOrder`.

The `construct` capability on the catalog row is consumed only by generic construction work orders (`construct_structure` / `construct_infrastructure`) and by the `isYardOnlyMachine` exclusion that stops the wagon from contributing a field-machine capacity slot. That is correct for the wagon's identity, but it is **not** the ration loop: the ration loop is `mix_tmr`.

There is no second "construct" tool registration shadowing the wagon. `TOOL_REGISTRY` contains no duplicate names; `mix_tmr` is unique.

## Gate verdicts

- **Exposed:** pass — one `mix_tmr` registration, closed schema, provider-visible.
- **Reachable:** pass — livestock domain + `M/A/E` phase; the wagon must be bought/leased and delivered first.
- **Executed:** pass — validation, normalization and the real handler mutate state atomically.
- **Effective:** pass for the feed/ration side; **partial** for resource control — mixing ignores operator, skill, crew hours and scheduler capacity.
- **Observable:** pass — mix response publishes lot, fuel, wear, hours, calibration debit and herd top-dress; `Observation.tmrMixing` summarises TMR lots.
- **Settled:** pass — fuel and wear ledger postings occur in the handler; see TMR-F07 for the inventory-account drift.
- **Repeatable:** pass — repeated calls produce new `TMR-<year>-<day>-<n>` lots.

## Findings

- TMR-F06 (Medium): mixing bypasses operator/crew/capacity/work-order gates and has no published batch capacity.
- TMR-F11 (Low): missing-component rejections omit the enabling tool and the available kg.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **partially functional**.
