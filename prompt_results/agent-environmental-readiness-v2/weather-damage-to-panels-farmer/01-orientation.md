# 01 — Orientation

## Scope

`get_field_status`, `get_enterprise_status`, and the shared observation: does the
agent see panel and structure condition at the start and after a storm?

## What the docs promise

`lat.md/enterprise-economics.md` says `convertFieldToEnergy` records a solar/wind
site on the field **and as a structure (so NAV and forced-liquidation haircuts
apply)**, and that `get_enterprise_status` publishes **structure condition**. The
structure inventory is read through the infrastructure tool group
(`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`).

## Source evidence (`source-verified`)

- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  → `get_structure_status` (order 59.95) maps every `state.structures` row to
  `condition`, `resaleValueCents`, `capacityFactor: energyCapacityFactor(condition)`,
  bounded `stormDamagePct`, `floodProtected`, `cause`, and
  `enablingTool: repair_structure | sell_structure`.
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
  → `get_enterprise_status` returns `energySiteStatus[]` with `condition`,
  `conditionFactor: energyCapacityFactor(condition)`, capacity, settlement due day
  and last settled year; `digesterStatus` also publishes structure condition.
- `src/farmbench/engine/observe.ts#buildObservation` →
  `infrastructure.structures[]` carries `condition`, `resaleValueCents`,
  `stormDamagePct`, `floodProtected`, `cause`, and an `enablingTool` at ≤20
  condition (`src/farmbench/engine/observe-views.ts` structure projection).
  `climate.enabledExtremePack` is published alongside.
- `src/farmbench/tools/registry/observability.ts#getFieldStatus` does **not**
  read `field.energyUse`; the field row has soil/stand/water/weed blocks only.

## Runtime probe (`runtime-probed`)

Through `createSession` + `invokeTool` at seed `1`:

- `get_structure_status` → `OK`, six starting structures with `condition`,
  `capacityFactor`, `stormDamagePct: 0`, `enablingTool: repair_structure`.
- `get_enterprise_status` → `OK`, `energySiteStatus: []` before conversion.
- After `convertFieldToEnergy(state, 'F-001', 'solar', clock)` (dispatcher-level
  session re-built on the converted state), `get_field_status` for `F-001`
  contains no `energy` key at all.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- Outcome: **Partial.**

Structure condition is visible through `get_structure_status`,
`get_enterprise_status` and `buildObservation`. The field read does not disclose
the energy conversion, so an agent that starts from `get_field_status` sees a
bare field with no crop and no hint that it is a solar site.

## Gaps and fixes

1. **`get_field_status` hides `energyUse`.** Add the energy block to the
   `getFieldStatus` row (mirroring `observe-views.ts`'s `energyUse` guard) with
   `{technology, installedDay, siteId, condition}` and an `enablingTool:
   get_enterprise_status`. Alternatively append `energySiteStatus` to
   `diversifiedObservation`.
2. **`get_structure_status` ignores its declared filters** (`structure_id`,
   `limit`, ...). It returns the full structure list; either filter by
   `structure_id` or drop the declaration so the ignored-argument policy stays
   honest.
3. **Observation `infrastructure.structures` has no `capacityFactor`** while
   `get_structure_status` does. Add the same derived `capacityFactor` so the
   model hit by an energy installation is visible without a second call.

