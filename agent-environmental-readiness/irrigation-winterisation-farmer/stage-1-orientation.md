# Stage 1 — Orientation

The agent must first learn whether a field has an irrigation system, whether it is already winterised, and when the hard-freeze deadline falls. **System presence is inferable from reads, but winterisation status and the deadline are invisible to every agent-facing observation tool.** The only place the day-280 deadline is stated in text is the `winterise_irrigation` tool description.

## What works

- Field identity, soil and crop state are exposed by the standard reads: `get_field_status` / `get_fields` are live (`src/farmbench/engine/observe.ts:172-187,670-690`; [[lat.md/tool-catalog#Observation and memory]], [[lat.md/tools#Observations]]).
- Irrigation *presence* is inferable: `get_water_status` returns the whole `state.water` (rights, wells, irrigation events) plus per-field `windowAdvice` (`src/farmbench/tools/registry/water.ts:45-89`), and `manage_water_ops action=status` lists fields with `pivotUniformityPct !== undefined` under `pivots` (`src/farmbench/tools/registry/water-operations.ts:136-163`). Both mirror the real gate `hasIrrigationSystem` (`water-rights.ts:592-606`), which returns true for a tracked pivot or a `WR-<field>` right / `WELL-<field>` well.
- `inspect_pivot` is registered in `field_work` (`src/farmbench/tools/registry/field-work.ts:317-324`) and reads the uniformity state that `hasIrrigationSystem` keys on. Its schema exposes `uniformityPct` / `uniformity_pct` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.inspect_pivot`).
- The provider-facing names are reachable: `fallbackArgKeysFor` merges the common keys (including `fieldId`) into each generated tool schema (`src/farmbench/tools/input-schema-fallbacks.ts:115-119,240-244,253`; [[lat.md/tool-domains#Schema fallbacks]]). `manage_water_ops` exposes `action`, `fieldId`, `field_id`, `mode`, `verb` in the fallback inventory.
- The clock/phase surface exists for day tracking ([[lat.md/simulation#Phase clock]]), and `get_observation` publishes notices, deadlines, opportunities and alerts generally (`observe.ts#buildObservation`).

## What is broken or missing for an AI agent

- **F-01 — no winterisation state anywhere in observation.** A source-wide search of `src/farmbench/engine/observe.ts` finds no `winteris*` or `burst` term. `buildObservation` imports only `waterOpsAlerts` (`observe.ts:154,963`), whose sources are unresolved frost arms and frozen troughs (`water-operations.ts:408-444`). There is no `winterisedYearIndex`, `winterisedDay`, `overdue` or `dueDay` field in any observation view, so the agent cannot see "is this system closed out?" without calling a mutation tool.
- **No winterisation deadline in the observation deadline list.** `deadlines` is assembled from obligations, scheduled items, `namedDeadlines` and the RMA Dec-10 cutoff (`observe.ts:975-1000`); `namedDeadlines` covers contracts, insurance, leases, certification, compliance and similar seams (`observe.ts:1687-1760`) but never `WINTERISATION_DEADLINE_DAY`. The one date that actually triggers a $650 bill is therefore absent from the "deadlines" the agent is shown.
- **No read tool exposes status.** `get_water_status` (`tools/registry/water.ts:45-89`) reports rights/wells/energy only; `manage_water_ops action=status` (`tools/registry/water-operations.ts:136-163`) reports frostArms, troughChecks, heatedTroughs, pivots, outlets and alert IDs only. The pure `winterisationStatus` helper (`water-rights.ts:547-563`) is called only from the work-order creation path and the Night tick — never from a read path ([[lat.md/land-water#Irrigation hazards and frost]] describes the mechanic as if it were live, which it is, but not as something the agent can see).
- Day 280 is discoverable **only** from the `winterise_irrigation` description string (`tools/registry/field-work.ts:311-312`). A text-only agent that never lists that tool's documentation has no signal that a close-out deadline is approaching.
- Burst outcomes are posted as `NOTICE-BURST-PIPE-...` notices (`agronomy.ts:674-688`); notices are generally visible through observation, but there is no dedicated alert with an `enablingTool`, so a missed close-out has no prescriptive recovery hint.

## How to fix

- Add a per-field winterisation view to `FieldObservation` / `buildObservation` (`observe.ts:172-187,670-690`): `winterised`, `overdue`, `dueDay`, `daysUntil`, `winterisedDay`, produced by calling `winterisationStatus` (`water-rights.ts:547-563`) and `hasIrrigationSystem` (`:592-606`) per field.
- Add a `winterisationDeadline()` source to `namedDeadlines` (`observe.ts:1687-1710`) pushing `{ id: 'winterisation:<fieldId>', kind: 'winterisation', dueDay: WINTERISATION_DEADLINE_DAY, daysUntil, enablingTool: 'winterise_irrigation' }`.
- Add a `winterisationAlerts()` source to the alert assembly (`observe.ts:930-960`/`:963`) that warns from ~day 270 onward and reports an overdue/burst field with `enablingTool: 'winterise_irrigation'`.
- Echo the same fields in `get_water_status` (`tools/registry/water.ts:45-89`) and `manage_water_ops action=status` (`tools/registry/water-operations.ts:136-163`) so a focused water-agent never needs a mutation call to learn its standing.

## Evidence

Source-verified: `observe.ts:154,963,975-1000,1687-1760`; `tools/registry/water.ts:45-89`; `tools/registry/water-operations.ts:136-163`; `tools/registry/field-work.ts:317-324`; `water-rights.ts:547-563,592-606`; `water-operations.ts:408-444`; `input-schema-fallbacks.ts:115-119,240-244,253`; `input-schema-fallbacks.json`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
