# Stage 5 — Straw fate

Goal: trace `manage_harvest action=straw` (bale/chop/graze) from the handler
into field state and determine whether any residue, nutrient, erosion,
bale/grazing work-order or NAV consumer exists.

Evidence: **source-verified**. Provenance as recorded in [README.md](README.md).

## Public tool and schema

- `manage_harvest`, action `straw`, `tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`
  (order 115.1, `field_work`, `M/A/E`, no prerequisite).
- Handler reads `fieldId`/`field_id` and `fate`; validates `fate ∈ {bale, chop, graze}`
  before calling the engine (`VALIDATION_ERROR` otherwise).
- Provider schema (module evaluation of `exportToolSchemas`): includes `field_id`,
  `fate`, `action`, `verb`.

## Exact trace

| Layer | Symbol | Behaviour |
|---|---|---|
| Handler | `registry/harvest-logistics.ts#harvestLogisticsToolEntries` case `'straw'` | `setStrawFate(state, fieldId, fate)` |
| Engine mutation | `engine/harvest-logistics.ts#setStrawFate` (line 210) | finds the field; `UNKNOWN_FIELD` if missing; returns a new field with `strawFate: fate`; `costCents: 0` |
| Persisted field state | `engine/state/field-state.ts#FieldState` — `readonly strawFate?: 'bale' \| 'chop' \| 'graze'` | plain persisted optional field; no date/year, no `strawFateConsumed` flag |
| Scheduler / Night caller | **none.** No Night system reads or consumes `strawFate`. It is never cleared on harvest, planting or rotation. | dead seam |
| Harvest residue caller | `crop-completion.ts#residueKgHaForHarvest` (line 535) is called from `applyCropWorkOrderCompletion` with `(crop.id, harvestedYield, yieldUnit, stubbleFlag ? fraction : undefined)`; **no argument or read of `strawFate`** | residue unaffected |
| Field residue persistence | `crop-completion-harvest.ts#applyHarvestFieldChanges` writes `residueKgHa = carried + residueKgHaForHarvest(...)`; `crop-zone-commit.ts` mirrors it | unaffected by straw fate |
| Nutrient settlement | `crop-nutrients.ts#settleCropNutrientsAtHarvest` (reached via `applyCropWorkOrderCompletion`); no `strawFate` reference in `crop-nutrients.ts` | nutrient unaffected |
| Erosion | `field.erosionLossKgHa` and `field.cropStand.soilLostKgHa` are set by other systems; `strawFate` has no reference in any erosion helper | erosion unaffected |
| Bale / grazing work order | `crop-operations.ts` has a separate `bale_straw` operation (line ~2363) that converts `field.residueKgHa` at 85% recovery into `straw-bedding` inventory; it does not read `strawFate`. `intercropping.ts#grazeCoverCrop` grazes intercropped cover, not straw fate. | independent |
| Observation | `observe-views.ts` field rows include `strawFate` when set (line ~5270); `manage_harvest action=status` lists `strawFates`; `get_field_status` does **not** include it | display only |
| Ledger / NAV | none — zero cost, no ledger entry, `scoring.ts#computeNav` never reads `strawFate`; `environmentalQualityBreakdown` uses `residueKgHa`, not `strawFate` | money-neutral |
| Invariants | no invariant validates `strawFate` values beyond the TypeScript union (persisted state JSON must match the union on parse) | minimal |

## Is there an effect on production/settlement?

No. Searching `strawFate` across `src/` (excluding the web client and tests)
returns only:
`engine/state/field-state.ts` (type), `engine/harvest-logistics.ts` (writer and
status), `tools/registry/harvest-logistics.ts` (handler + status), and
`engine/observe-views.ts` (display). It is never read by a work-order creator,
harvest completion, nutrient settlement, erosion, `scoring.ts` or
`invariants-extra.ts`.

The only straw-related production seam is the pre-existing `bale_straw`
operation (independent of `strawFate`) and the harvest-time recovered-straw
credit for crops flagged `straw_yielding`
(`crop-completion-harvest.ts#STRAW_HARVEST_RECOVERY_FRACTION`, computed from
the yield, not the fate choice).

## Gate results

- **Exposed:** pass.
- **Reachable:** pass (any field, any phase `M/A/E`, any time; `UNKNOWN_FIELD`
  on a bad id).
- **Executed:** pass (field record written and returned by `status`).
- **Effective:** **fail** — no residue, nutrient, erosion, bale/grazing, ledger
  or NAV variable changes. V33-03 remains open as an advisory seam.
- **Observable and recoverable:** the value is visible in `status` and the
  observation field row, but `get_field_status` omits it; there is no way to
  clear it (setting `chop` is the only "reset").
- **Settled and durable:** it persists (including across year rollover, with no
  expiry), but because nothing consumes it there is nothing to settle.
- **Repeatable and economical:** rewriting creates no economics; a "graze"
  declaration grants no forage or grazing path (a genuine cover-crop graze
  needs `intercropping.ts#grazeCoverCrop` on an intercrop, not this field).

## Evidence matrix

| Question | Result | Class |
|---|---|---|
| Exposed, one entry, schema admits `field_id`/`fate` | pass | source-verified |
| Written to persisted field state | pass (`strawFate`) | source-verified |
| Read by harvest completion / residue | **no** | source-verified |
| Read by nutrient settlement | **no** | source-verified |
| Read by erosion / soil | **no** | source-verified |
| Read by bale or grazing work order | **no** | source-verified |
| Read by NAV/scoring | **no** | source-verified |
| Visible to agent | `status` + observation field row; not `get_field_status` | source-verified |
| Cleared/expired | never | source-verified |

## Stage verdict

**Not functional as residue/nutrient accounting — display-only record.**
Finding: **HL-02 (High)**.

---

## Implementation update (2026-12-31)

This stage's verdict is the pre-remediation record. `strawFate` is now consumed at the harvest that applies it: `bale` routes recovered straw to `straw-bedding` inventory and removes it from residue, `graze` removes half the residue, `chop` keeps the residue and returns organic N/P/K, and the field's `strawFate` is cleared afterwards. Persisted values are validated in `assertHarvestLogisticsState` (HL-02). Covered by `tests/unit/v6-harvest-logistics-farmer.test.ts`.
