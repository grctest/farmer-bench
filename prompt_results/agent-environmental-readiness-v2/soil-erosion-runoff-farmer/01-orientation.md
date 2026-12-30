# 01 — Orientation: can the agent see erosion and runoff exposure?

## Scope

`get_field_status`, soil cover, slope and drainage; does the agent see each field's erosion and runoff exposure before damage accrues?

## What the design promises

- `lat.md/crops.md#Soil` promotes `erosionLossKgHaPerYear` and `phosphorusPotassiumRunoffKgHa` as the priced erosion/nutrient loss, and `projectWeedSeedbank` as an observation-only read.
- `lat.md/environmental-systems.md#Environmental readiness integration` says "Agents perceive all of it through `environmentalReadinessAlerts` and `buildObservation`".
- `lat.md/land-water.md#Drainage` publishes `waterwaySedimentLossKgHa`, `get_drainage_risk`, and the tile/seepage state.
- `lat.md/tool-catalog.md` / `tool-domains.md` describe paginated reads and the schema fallbacks.

## What the current tree actually exposes

| Tool | Erosion/runoff fields | Evidence |
|---|---|---|
| `get_erosion_status` | `erosionLossKgHa`, `soilLostKgHa`, `standSoilLostKgHa`, `fieldErosionLossKgHa`, `slopePct`, `coverPct`, `runoffPKgHa`, `runoffKKgHa`, `waterwayConditionPct`, `enablingTool` | `runtime-probed` |
| `get_drainage_risk` | `waterFilledPoreSpace`, `pondDepthMm`, `slopePct`, `tileInstalled`, `tileBlowout`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `sedimentLossKgHa` | `runtime-probed` |
| `get_field_status` | `erosionLossKgHa`, `soilLostKgHa` (null before first managed tick + `notPublished` list), `tillageSystem`, `drainage`, `soil.{phosphorusKgHa,potassiumKgHa,organicMatterPct}`, `waterwayConditionPct`, `tileInstalled` | `runtime-probed` |
| `get_nutrient_status` | `soil.{nitrogenKgHa,phosphorusKgHa,potassiumKgHa,ph}`, `sufficiency` | `runtime-probed` |
| `get_observation` | `externalities.community.complaintChain`, `externalities.neighbours[].standing`; alerts `soil:erosion:<fieldId>` with `enablingTool: get_erosion_status` | `source-verified` |
| `get_community` | neighbour standing, complaint counts | `source-verified` |

Probe (`seed=1` seed run, opening state): `get_erosion_status` for `F-001` (soilClass `B`, 40 ac, P 38, K 200) returned `slopePct: 3`, `coverPct: 0.1`, `erosionLossKgHa: 0`, `runoffPKgHa: 0`, `enablingTool: "get_soil_report"`. `get_field_status` returned `erosionLossKgHa: null`, `soilLostKgHa: null`, `notPublished: ["erosionLossKgHa","soilLostKgHa",…]`. That is the intended "not yet published" distinction and is readable.

## What is broken or missing for an agent

1. **`get_field_status` does not publish slope, cover or live runoff.** The agent must know to call `get_erosion_status`; nothing in the field row names it. Slope and cover are only in `get_erosion_status`/`get_drainage_risk`. (Medium, `source-verified` + `runtime-probed`)
2. **`get_erosion_status` names `get_soil_report` as its `enablingTool`, but `get_soil_report` rejects the `fieldId` argument.** The generated read-tool schema (from `readToolArgKeys` over a description that never says "field") omits `fieldId`/`field_id` and returns `VALIDATION_ERROR` with `must NOT have additional properties`. Runtime-confirmed: `invokeTool(session,'get_soil_report',{fieldId:'F-001'})` is rejected; the handler itself reads `fieldId`/`field_id` (`src/farmbench/tools/registry/observe.ts:976`). The only way to use the named enabling tool is to call it with no arguments and filter the whole state yourself. (Medium, `runtime-probed`)
3. **The opening fallow field is invisible to the erosion lens.** `runoffForField` returns `{0,0}` unless the field is "managed" (`cropStand`, `residueKgHa`, `erosionLossKgHa`); `erosionLossKgHa` is likewise only set once managed. A bare opening field reports `erosionLossKgHa: 0`, `runoffPKgHa: 0` at `slopePct 3` even though it is the most erodible state in the model. The agent cannot see a risk before it acts. (Medium, `source-verified` + `runtime-probed`)
4. **`get_drainage_risk` shows `sedimentLossKgHa` for any `drainage` record**, while settlement only applies waterway sediment when `drainage.tileInstalled === true` (`agronomy.ts` line 1548). A read can therefore promise sediment that settlement will not charge (or vice versa). (Low, `source-verified`)
5. **The reported runoff value is not the settled value.** `get_erosion_status` passes daily `weatherForRead().precipMm` to `runoffForField`; settlement passes the quarter-day runoff depth (`Math.max(precip/4, waterFlux.runoffMm)`). Readings overstate event runoff ~4×. (Low, `source-verified`)
6. **Read formula duplication.** `observe-views.ts` (around line 5622) re-derives `slopePct` and `coverPct` inline and calls `phosphorusPotassiumRunoffKgHa`, even though the remediation note says `runoffForField` is the single authority for both reads. Any future change to `slopePctForField`/`coverFractionForField` will silently diverge the field record from the alert status. (Low, `source-verified`)

## Fixes

- Add `slopePct`, `coverPct`, `runoffPKgHa`, `runoffKKgHa` and `erosionLossKgHa` to the `get_field_status` row (or at least a `needsErosionRead: true` pointer).
- In `src/farmbench/tools/registry/observe.ts` (`get_soil_report` description) name the accepted field selector (`"Accepts fieldId/field_id"`), or add `fieldId`/`field_id` to `READ_ARG_ALLOWLIST` so `readToolArgKeys` keeps them, or ship an explicit `inputSchema`.
- Make a bare field a legitimate `managedField` case (e.g. treat `cropStand === undefined && residueKgHa === 0` as bare soil with `coverPct = 0.05`) so erosion and runoff are published before the first action.
- Compute `get_erosion_status` runoff with the same depth source as settlement (`runoffDepthMm` helper), and use `runoffForField` in `observe-views.ts` rather than re-deriving slope/cover.
- Gate `get_drainage_risk.sedimentLossKgHa` on `drainage.tileInstalled === true` to match settlement.

## Verification

Static anchors for the whole prompt are in [verification.md](verification.md). Probe log: `/tmp/probe1.ts`, `/tmp/probe3.ts`, `/tmp/probe_status.ts`, `/tmp/probe_schema.ts` (temporary scripts, not part of the tree).

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **exposed, with two agent-facing gaps**
