# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

- Evidence class: `source-verified` only.
- Runtime probe: **not performed**. No dispatcher call, `bun test`, full check chain or live
  model provider was run.
- Probe configuration if one is later authorized: seed `audit-pivot-seam-01`, ruleset
  `realism_v1`, opening scenario `standard` (40-acre `home_place_40`, two strip zones),
  horizon 365 days / 1,460 ticks.

## Method

1. Read `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
   `lat.md/land-water.md`, `lat.md/precision-agronomy.md`, `lat.md/machinery-labor.md`,
   root `README.md` and `CHANGELOG.md` for the contract.
2. Resolved the registry and exported schemas by static module introspection of
   `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `providerVisibleTools`,
   `exportToolSchemas`, `isAgentAdmitted`), without calling a dispatcher or advancing state.
3. Traced each named engine symbol to its definition and live callers with `rg -w` over
   `src/` (excluding `*.test.ts`).
4. Traced the order-time gate (`assertIrrigationOrderGates`) and completion path
   (`applyCropWorkOrderCompletion` → `applyIrrigateCompletion`, plus the zoned branch in
   `scheduler/index.ts`).
5. Used source arithmetic only for impossibilities/invariants (default well flow, energy cost).

## Registry facts (static introspection)

All of the following have exactly **one** `TOOL_REGISTRY` entry, are not placeholders, have no
`agentSafe: false`, no `available` predicate and no `prerequisite`:

| Tool | domain | action | phase |
|---|---|---|---|
| `irrigate_field` | `field_work` | `irrigate` | `M/A/E` |
| `schedule_irrigation` | `field_work` | `schedule_irrigation` | `M/A/E` |
| `set_variable_irrigation` | `field_work` | `set_variable_irrigation` | `M/A/E` |
| `buy_water_right` | `water` | `buy_water_right` | `M/A/E` |
| `manage_water_ops` | `water` | `manage_water` | `M/A/E` |
| `inspect_pivot` | `field_work` | `inspect` | `*` |
| `winterise_irrigation` | `field_work` | `winterise` | `M/A/E` |
| `repair_burst_pipe` | `operations` | `repair_burst_pipe` | `M/A/E` |
| `get_water_status` | `water` | `get_status` | `*` |
| `get_field_status` | `observe` | `get_field_status` | `*` |
| `get_observation` | `observe` | `get` | `*` |

Schema checks (provider-facing `exportToolSchemas()`):

- `irrigate_field` admits `acres`, `field_id`, `mm`, `depth_mm`, `zones` (alias expansion adds
  `fieldId`, `depthMm` at validation time). No duplicate registration.
- `schedule_irrigation` admits `field_id`, `mm`.
- `set_variable_irrigation` admits `field_id`, `rates` (array ≤ 6).
- `buy_water_right` schema is the broad generated migration schema and admits `acres`.

## Source symbol anchors

| Anchor | File | Exported | Occurrences in `src/` (excl. tests) | Live callers |
|---|---|---|---|---|
| `water-rights.ts#checkIrrigationFeasibility` | yes | yes | 6 | `field-work-irrigation-gates.ts`, `observe-alerts.ts` |
| `water-rights.ts#pivotUniformityFactor` | yes | yes | 13 | `applyIrrigateCompletion`, `observe-alerts.ts`, `observe-views.ts` |
| `water-rights.ts#applyIrrigateCompletion` | yes | yes | 5 | `crop-completion.ts` (only) |
| `water-rights.ts#fieldWaterBudgetView` | yes | yes | 3 | `registry/observability.ts:675` |
| `variable-irrigation.ts#settleVariableIrrigation` | yes | yes | 4 | `applyIrrigateCompletion` (via water-rights import) |
| `water-operations.ts#servicePivot` | yes | yes | 5 | `registry/water-operations.ts`, `field-work.ts` |
| `water-rights.ts#fieldSetbackDistancesFromFeatures` | yes | yes | 3 | `scenario.ts`, consumers |
| `community.ts#waterSetbackGate` | yes | yes | 3 | live |
| `water-operations.ts#applyReplantFieldCompletion` | yes | yes | 2 | **only** `replantFieldWorkOrderAlias` (declaration-only wrapper) |
| `agronomy-field-weather.ts#blowoutProbabilityForField` | yes | yes | 4 | live |
| `crop-zones.ts#settledIrrigationMmForZone` | yes | yes | 1 | **none** |
| `water-operations.ts#replantFieldWorkOrderAlias` | yes | yes | 1 | **none in `src/`** (unit test only) |
| `water-rights.ts#pipeBurstIrrigationGate` | yes | yes | 1 | **none** (dead wrapper) |

## Key driver trace (source-verified)

- `irrigate_field` (`field-work.ts:448`) → `createIrrigateWorkOrder`
  (`registry-work-orders.ts:2503`) → `assertIrrigationOrderGates`
  (`field-work-irrigation-gates.ts:26`) → `checkIrrigationFeasibility`
  (`water-rights.ts:718`).
- Order completion: `scheduler/index.ts` → `applyCropWorkOrderCompletion`
  (`crop-completion.ts:1744`) → `applyIrrigateCompletion` (`water-rights.ts:1726`) →
  `settleVariableIrrigation` (`variable-irrigation.ts:101`).
- **Zoned branch:** `scheduler/index.ts` `deGated && deZoned` → `applyZoneDECommit`
  (`crop-zone-commit.ts:1089`) `case 'irrigate_run'` (`:1948`), and
  `applyCropWorkOrderCompletion` is skipped when `deGated && deZoned`.
- `get_field_status` → `fieldWaterBudgetView` (`water-rights.ts:2173`) at
  `registry/observability.ts:675`.
- `manage_water_ops` `pivot` → `servicePivot` (`water-operations.ts:683`); `inspect_pivot`
  non-service path writes `pivotUniformityPct` at `field-work.ts` around `:558-573`.

## `lat.md` references

All directly referenced documents resolve in the current tree (`lat.md/land-water.md`,
`lat.md/precision-agronomy.md`, `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md`).

## Cross-source arithmetic

- `LITRES_PER_ACRE_MM = 4_046.8564224`; a 10 mm pass over 40 acres =
  1,618,742.57 L = 1.6187 ML.
- Energy for that pass at `1.8 kWh/ML`, pump efficiency `0.65`, `12 c/kWh`:
  `1.6187 × 1.8 / 0.65 × 12 ≈ 54 c` (`irrigationEnergyCostCents` returns the rounded integer).
- Default lazy well from a 25 ML annual right: `25e6 / (365 × 1440) ≈ 47.56 LPM`, i.e.
  `47.56 × 1440 / (40 × 4046.856) ≈ 0.42 mm/day` on 40 acres (source-only implication; not a
  dispatcher test).
- Water-right NAV: `acres × 1,000 c` per non-expired right; unpurchased default right reaches
  this bucket via SEAM-01.

## Limitations

- No live dispatcher, provider, or 365-day run was executed, so no runtime success/profit
  claim is made.
- "Executed" and "Effective" gates are determined from static call paths; the concrete
  runtime witnesses in the regression scenarios are proposed, not observed.
- `plans/` and `deferred/` were not consulted for current status.


---

## Post-implementation verification (2027-01-02)

All sixteen findings (SEAM-01 … SEAM-16) were implemented and verified on 2026-01-02; the
audit-time `source-verified` claims above are historical and describe the pre-implementation
state. See the "Implementation status (2026-01-02)" section in `findings-and-fixes.md` for the
per-finding record (files, symbols, evidence).

### Command run

```bash
bun test tests/unit/entity-readiness/water-pivot-irrigation-field-seam.test.ts
```

### Result

```
20 pass
0 fail
57 expect() calls
Ran 20 tests across 1 file. [20.49s]
```

Exit code 0. The regression suite created for this report
(`tests/unit/entity-readiness/water-pivot-irrigation-field-seam.test.ts`) passes in full,
covering SEAM-01 through SEAM-16.
