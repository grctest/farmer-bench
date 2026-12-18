# Stage 1 — Orientation

**Stage verdict: Fully functional** with one material observation caveat carried
to Stage 2 (CT-01). The agent can ground itself before any field pass: soil
water/temperature, texture, dynamic water-filled pore space (WFPS), persisted
compaction, tile/outlet condition, local weather and the consolidated work
window are all on provider-visible, phase-`*` reads. **Evidence class:
source-verified** unless noted. No runtime probe was performed.

## Public surface, registration, availability

| Tool / action | Exact source symbol | Registry entry | Phase / domain | Provider visibility |
|---|---|---|---|---|
| `get_field_status` | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (L495) | `observabilityToolEntries`, order 1.5 | `*` / `observe` | Generated schema, provider-visible, `readOnly` |
| `get_drainage_risk` | `observability.ts#getDrainageRisk` (L2449) | order 1.91 | `*` / `observe` | Generated schema, provider-visible, `readOnly` |
| `get_field_microclimate` | `observability.ts#getFieldMicroclimate` (L2378) | order 1.9 | `*` / `observe` | Generated schema, provider-visible, `readOnly` |
| `get_drainage_status` | `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status` (L954) | `infrastructureToolEntries`, order 60.01 | `*` / `operations` | Generated schema, provider-visible, `readOnly` |

`TOOL_REGISTRY` is assembled once (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`,
L844) and `TOOL_BY_NAME` throws on a duplicate name at construction (L908–917).
`availableToolsForState` (L1054) keeps `*` tools in all five phase lists, and
`providerVisibleTools` (L968) hides only placeholders. No duplicate or
placeholder registration was found for these four reads (source-verified).

## Exact schema / arguments observed

- `get_field_status`: `fieldId`/`field_id`, `field_ids`/`fieldIds`, `cursor`/`offset`,
  `limit` (25-row page), `include_zones`.
- `get_drainage_risk`: `fieldId`/`field_id`; unknown id → `UNKNOWN_ID`.
- `get_field_microclimate`: `fieldId`/`field_id` plus field-list keys; unknown id →
  `UNKNOWN_ID`.
- `get_drainage_status`: field-scoped read of drainage/condition/blowout odds.

## Handler → engine read → observation trace

| Observable | Source symbol | What is disclosed | Evidence |
|---|---|---|---|
| Trafficability flag | `observability.ts#getFieldStatus` L588 `trafficable: field.trafficable` | The agronomy-written flag (`agronomy.ts` L1562): `!floodActive && (isTrafficable(soil) OR tileReopensField(...) OR field.trafficOverride)`. | source-verified |
| Trafficability reason | `observability.ts` L639 `trafficabilityReason: soilTrafficabilityReason(field.soil)`; `get_drainage_risk` L2510 | Dynamic reason: `frozen` when `soil.temperatureC < 2`; `saturated` when plant-available water fraction ≥ 0.85 or WFPS ≥ 0.75; else `trafficable`. | source-verified |
| Dynamic WFPS | `observability.ts` L637–638 `waterFilledPoreSpace(field.soil)`; `soil.ts#waterFilledPoreSpace` L355–368 | `waterMm / (saturation × 1000)`, clamped 0–1; live soil water, not a stale saturation constant. | source-verified |
| Texture / capacity / infiltration | `soil.ts#fieldCapacityMmForTexture` L265, `#wiltingPointMmForTexture` L270, `#hydraulicConductivityMmPerHour` L275, `#infiltrationCapacityMm` L295 | Texture-derived capacities; hydraulic conductivity = base × (1 + OM%), infiltration = 2 × conductivity. | source-verified |
| Compaction, waterway, outlet, blowout | `get_drainage_risk` L2486–2512; `get_drainage_status` (infrastructure.ts L954+) | `waterFilledPoreSpace`, `pondDepthMm`, `tileInstalled`, `tileBlowout`, `tileConditionPct`, `outletBlocked`, `outletControl`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `blowoutProbability`, `sedimentLossKgHa`, and `enablingTool` (`repair_tile`/`install_tile`). | source-verified |
| Field microclimate / work window | `get_field_microclimate` L2393–2442 | Persisted profile, resolved location, local `tMinC/tMaxC/precipMm/windMs` from `weatherForField`, and `assessWorkWindow(state, field.trafficable)` spray/outdoor status + codes. | source-verified |

## Shared-gate check (the prompt's explicit question)

The observation flag and the scheduler/field-work gate **do** share the same
stored value in the common case: `field.trafficable` is written by the agronomy
tick (`src/farmbench/engine/agronomy.ts` L1457–1472, L1562) and read by
`field-work.ts#closedWindowBlock` (L195), `scheduler/index.ts#workWindowGateForDispatch`
(L604), `registry/work-windows.ts` L48, and `observability.ts` L588/L2395/L2831.

**Caveat (CT-01, source-verified):** the observation also publishes a second,
raw-soil signal (`soilTrafficabilityReason`, L639) that can disagree with the
flag. A tile-reopened but still-saturated field shows `trafficable: true`
beside `trafficabilityReason: 'saturated'` with no deciding input disclosed.
The two signals are not unified; see [02-wait-or-go.md](02-wait-or-go.md) and
[findings-and-fixes.md#ct-01-high](findings-and-fixes.md#ct-01-high--no-single-shared-trafficability-gate-drainage-reopening-ignored-by-plant-and-start_work_order-booking).

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — one entry per name, `*`, `observe`/`operations`, read-only, generated provider schema | Registry symbols above |
| Reachable | Pass — no domain/cash/certification prerequisite; seed used only for local weather derivation (`context.seed`) | `invokeToolCore`, `availableToolsForState` |
| Executed | Pass (N/A for reads) — dispatcher validation/normalization route to live handlers | `runner/dispatcher.ts#invokeToolCore` |
| Effective | Pass — values derive from persisted state/engine helpers; WFPS is dynamic | `soil.ts#waterFilledPoreSpace`, `agronomy.ts#settleFieldWeatherAndSoil` |
| Observable/recoverable | Pass — `UNKNOWN_ID`, paging codes; `enablingTool` on drainage row names `install_tile`/`repair_tile` | `get_drainage_risk` L2511–2512 |
| Settled/durable | Pass (N/A) — reads post no ledger entries | Handlers return unchanged `state` |
| Repeatable/economical | Pass — deterministic seed-addressed reads; 25-row cap bounds work | `observability.ts` paging |

## Material claims

- **source-verified**: all four reads are provider-visible, phase-`*`, and
  derive their numbers from named engine helpers; dynamic WFPS drives both
  `isTrafficable` and the trafficability reason.
- **not re-probed**: no dispatcher call was executed; reachability is inferred
  from static registry/guard evidence.
