# 01 — Orientation

Does `buildObservation` expose stone load, rock-risk zones and machine condition before fieldwork?

**Verdict: PARTIAL** — stone load and machine condition are exposed; the crop-specific stone
ceiling/risk block is wrong on the seed-1 zoned field, and `get_field_status` exposes only the raw
`stoneLoad`.

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` → `FieldObservation` carries
  `stoneLoad?: number` (observe.ts:1606) and `stoneCeiling?: number` (observe.ts:1607).
- `src/farmbench/engine/observe-views.ts` derives the readout:
  `stoneCeiling: stoneCeilingByCrop(cropId)`, `stoneBruiseRiskPct`, `stoneBruiseDockageShare`,
  `stoneStrikeOddsPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct`
  (observe-views.ts:5321–5340). `cropId` is `field.cropStand?.cropId` (observe-views.ts:5321).
- `src/farmbench/engine/observe-alerts.ts` raises
  `crop:stone_load:<field>` with `enablingTool: 'start_work_order'` when
  `stoneLoad > stoneCeilingByCrop(stand.cropId)` (observe-alerts.ts:1830–1852).
- `src/farmbench/tools/registry/observability.ts` (the `get_field_status` handler) publishes only
  `stoneLoad: field.stoneLoad ?? 0` (observability.ts:673) plus a fruit-only `stoneDockageNote`.
- Machine condition is exposed separately through `get_machinery_status`
  (state.machinery.machines[].condition) — reachable and read-only.
- Initial stone load is seeded at run open: `initialStoneLoadForTexture` is called from
  `scenario.ts:712` and `tools/registry/land-auctions.ts:67`; the state invariant bounds
  `field.stoneLoad` to 0..3 (`state/invariants-foundation.ts:59-63`).

## Runtime evidence (seed 1)

`probe-stone-bruise-season.ts`, STONY arm:

```json
"observation": {
  "stoneLoad": 2, "stoneCeiling": 1, "stoneBruiseRiskPct": 8,
  "stoneBruiseDockageShare": 0.08, "stoneStrikeOddsPct": 20,
  "stoneAfterPick": 1, "stoneAlerts": []
},
"fieldStatusStoneLoad": 2
```

- The seed-1 opening field `F-001` (40 ac, loam, stone load 2) has **two zones** (`Z-01`, `Z-02`).
  The planted potato stand lives on `field.zones[].cropStand`, so `field.cropStand` is `undefined`.
  Consequence: the observation reports the default ceiling `1` and the 1.0× sensitivity
  (`8%`) rather than potato's published ceiling `0` and the 1.5× root-crop risk (`12%`), and
  the stone alert never fires (`stoneAlerts: []`) even though the harvest docks quantity by 12%.
- `get_field_status` returns only `fields[0].stoneLoad = 2`; there is no ceiling, bruise risk,
  strike odds or before/after-pick projection in that read.

## What is broken or missing for an AI agent

1. **Zoned fields get the wrong crop ceiling and bruise risk** — an agent reading the observation
   on the default seed-1 field is told "load 2 vs ceiling 1, 8% risk", not "load 2 vs ceiling 0,
   12% risk". It also gets no `crop:stone_load` alert to prompt a pick pass.
2. **`get_field_status` has no stone decision support** — it cannot be used to plan the pick pass;
   the only enriched read is the ephemeral observation block (which is itself wrong for zoned fields).

## Fixes

- Resolve the crop for the stone readout from the zone stands when `field.zones` is present
  (e.g. worst zone crop by `stoneCeilingByCrop` / `stoneDockageSensitivityForCrop`), not from
  `field.cropStand` only:
  - `src/farmbench/engine/observe-views.ts:5321` — replace `const cropId = field.cropStand?.cropId`
    with a helper that returns `field.zones?.map(z => z.cropStand?.cropId).find(Boolean) ?? field.cropStand?.cropId`.
  - `src/farmbench/engine/observe-alerts.ts:1831` — resolve the stand crop the same way
    (iterate `field.zones` when `field.cropStand` is absent) so the `crop:stone_load` alert fires.
  - `src/farmbench/tools/registry-work-orders.ts:979` — the `stone_pick` gate
    (`stoneCeilingByCrop(field.cropStand?.cropId)`) has the same zoned-field hole: on a potato field
    with stone load 1 the gate would read the default ceiling 1 and refuse a pass potato needs.
- Add the same stone block (`stoneCeiling`, `stoneBruiseRiskPct`, `stoneStrikeOddsPct`,
  `stoneAfterPick`) to the `get_field_status` projection in
  `src/farmbench/tools/registry/observability.ts:673`.
