# Stage 6 — Ruleset gating

Question: are zone/cell overloads gated on a field carrying both a grid ref and zones, and is the requirement stated in agent-facing docs, not only the internals docs?

## The gate

`gridTickEnabled(state)` (`src/farmbench/engine/spatial/grid-tick.ts:612`):

```ts
return state.fields.some(
  (field) => field.gridRef !== undefined && field.zones !== undefined,
);
```

`applyGridTickToState` exits early when this is false. All per-cell nutrient/moisture kernels, the burn receipt and `qDayRollup` only run on fields that carry **both** a `gridRef` and `zones`.

- `SPATIAL_DEFAULTS` (`src/farmbench/engine/run-config.ts`) keeps zones and grid on at `cellM: 1` for `realism_v1`; the seed-1 field `F-001` has both (probe 1: `gridRef.cellM = 1`, zones `Z-01`/`Z-02`).
- `standard` state omits `zones`/`gridRef` (`lat.md/state-seams.md`), so the gate is effectively false there too.

## Is the requirement visible to the agent?

**No.**

- No tool description states that per-cell/zone burn needs a grid ref and zones. Probe 1: across 526 tools, there is no tool mentioning the threshold table, and the word "burn" appears in only one unrelated tool (`get_supply_shocks`, fuel burn).
- `get_field_status` rows include `zoneCount`/`zones` but not `gridRef`; `get_zone_detail` reveals `grid.cellM` only after the agent already knows to ask for a zone.
- The requirement is documented only in developer docs: `lat.md/spatial-realism.md` ("gridTickEnabled ... requires a field carrying both a grid ref and zones"), `lat.md/spatial-internals.md#Level of detail`, `lat.md/spatial-internals.md#Cell nutrient and spray health`.
- There is no agent-facing prompt text about grid/zone gating (no mention of `grid`/`zone` in `src/farmbench/season/attempt.ts` or the runner prompt builders).

## Consequence for a farmer

In `realism_v1` every seeded field already carries both, so the gate is never observed by an agent in the benchmark. The gap matters for any run where a field lacks a zone plan (e.g. a management-only zone field) — the agent would get no per-cell burn and no warning, because nothing in the tool surface says the mechanic is off. The tool description for `get_field_status` says "per-zone soil/stand/prescription summary", but its zone rows do not even carry soil (`01-orientation.md`), which reinforces the misleading impression.

## Verdict for this stage

The gate is **correct in code** but **undocumented agent-side**. Fix: surface `grid`/`zones` state and the gating condition in `get_field_status`/`get_zone_detail`, and publish the threshold table (finding **F1**, **F6**).
