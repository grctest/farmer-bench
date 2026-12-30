# 9. Interaction with the crop enterprise it serves

## Scope

Prove the cultivate-to-field loop exists rather than being a record-only step:
trace a `till` work order through `applyFieldOperationCompletion` into
persisted seedbed, residue, weed and compaction state before planting. Verify
a timed weed flush actually changes weed pressure and that a later planting on
that field sees the prepared seedbed; verify a no-till field refuses the `till`
order rather than silently accepting it, and that a cultivator at condition 60
prepares ground more slowly than one at 90. A cultivated-acres counter with no
soil, weed or planting consequence is a core-loop finding.

## Verdict

**Fully functional** — the till completion writes real soil, residue, weed
and compaction state, the same-year seedbed changes planting establishment,
and a no-till field refuses the order before it is created.

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Till → soil state | scheduler completion | completed `till` order | `applyFieldOperationCompletion` → till branch: `compactionAfterPass`, residue retention, `weedSeedbank *= tillWeedMultiplier`, `deepCompaction`, `rootingDepthCm`, `lastTillageYearIndex/Day`, lime incorporation, `seedbedPrepared`/`Quality`/`YearIndex` | field record rebuilt in the same write; invariants bound weedSeedbank 0..1, compaction 0..1, seedbed quality 0..1 | `get_field_status` shows seedbed fields, weedSeedbank, compaction, residue | lime/soil costs unchanged; `residueKgHa` changes | `src/farmbench/engine/crop-operations.ts:1645-2115` | `source-verified`; committed test FC-02 |
| Seedbed → planting | `plant_field` completion | plant order on a field | `crop-completion.ts:1028` reads the field's `seedbedPrepared`, `seedbedQuality`, `seedbedYearIndex`; `plantingSeedbedFactor` adds up to `SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08` when `seedbedYearIndex === currentYearIndex`; stale or absent seedbed gives no bonus | `seedbedFactorApplied` recorded on the harvest/stand cohort; establishment factor persisted | `get_field_status` reports `seedbedPrepared`, `seedbedCurrentYear`, `seedbedQuality` | yield/establishment consequence flows into harvest settlement | `src/farmbench/engine/crop-interventions.ts:52-126`; `src/farmbench/engine/crop-completion.ts:1020-1075` | `source-verified`; committed test FC-09 |
| Weed flush | `applyFieldOperationCompletion` | completed `till` order | `tillWeedMultiplier(depth, passes)` scales `weedSeedbank` down (floor 0.6); worn condition adds up to 0.05 to the multiplier | `weedSeedbank` persisted (0..1); feeds `yield.ts` (`1 − 0.15 × clamp01(seedbank)`) and the weed stage view | `get_field_status` shows seedbank and stage; scouting reads pressure | none | `src/farmbench/engine/crop-operations.ts:1639-1643`, `:2029`; `src/farmbench/engine/yield.ts:387`; `src/farmbench/engine/observe-views.ts:5564-5570` | `source-verified` |
| No-till field refusal | `start_work_order {operation:'till'}` | field's `tillageSystem` | `tillageSystemForbids(field, 'till')` (no_till/strip_till) → `TILLAGE_SYSTEM_CONFLICT` with `tillageSystem`, reason; no order appended | field and order list untouched | notice map → `enablingTool: 'set_tillage_system'` | none | `src/farmbench/tools/registry-work-orders.ts:991-1001`; `src/farmbench/engine/tillage-policy.ts`; `src/farmbench/engine/observe-alerts.ts:5573` | `source-verified` |
| Condition 60 vs 90 | scheduler + completion | active order | `machineWorkRateFactor(60) = 0.867` vs `1` at 90 → more productive hours; `conditionFactor` also raises weed multiplier and compaction retention (`compactionRetention = 0.7 − quality×0.15 + (1−factor)×0.15`) | work-rate factor flows via `machinePhysicsForOrder().conditionFactor` into soil outcome; `get_machinery_status` exposes condition | status shows condition; completion writes the degraded values | more hours → more fuel/operator time | `src/farmbench/engine/machinery.ts:362-370`; `src/farmbench/engine/crop-operations.ts:440`, `:1926-1950` | `source-verified` |
| Field readout | `get_field_status` | any phase | read-only projection | reads persisted field state | publishes `seedbedPrepared`, `seedbedCurrentYear`, `seedbedQuality`, `weedSeedbank`, `compaction`, residue, moisture | none | `src/farmbench/tools/registry/observability.ts:504+`; `src/farmbench/engine/observe-views.ts:3475+`, `:5520-5580` | `source-verified`; committed test FC-02 |

## Trace

1. **Complete a pass**: a 15 cm / 1 pass `till` order on `F-001` yields
   `seedbedQuality ≈ 0.525` (× 0.8 while the depth gauge is overdue →
   0.42), `seedbedPrepared: true`, and lowers `weedSeedbank` by ~6–7 %
   (multiplier `0.97 − 0.525×0.07 ≈ 0.933`; the worn condition raises it
   slightly). Residue is retained per the field's tillage policy, compaction
   is relieved in dry soil and smeared in wet soil, and lime is incorporated.
2. **Planting sees it**: `plant_field` completion passes the field's
   `seedbedPrepared`/`seedbedQuality`/`seedbedYearIndex` into
   `plantingSeedbedFactor`, lifting establishment up to 8 % for a same-year
   seedbed; a seedbed from a previous year earns no bonus.
3. **Weed flush**: the lower seedbank persists and reduces the `weedSeedbank`
   term in the yield model; a shallow pass (< 10 cm) does not set
   `seedbedPrepared` and barely moves the seedbank.
4. **No-till**: a field with `tillageSystem: 'no_till'` refuses the `till`
   work order at creation (`TILLAGE_SYSTEM_CONFLICT`) and the notice names
   `set_tillage_system` as the enabling tool.
5. **Wear slows the pass**: at condition 60 the 40 ac field takes ~8.5 h
   instead of ~7.3 h at 90, and the lower `conditionFactor` also degrades the
   weed/compaction outcome — the speed and quality penalty is real, not
   cosmetic.

## Gaps

None for this stage.

## Evidence classes

- `source-verified`: completion branch, planting factor, yield coupling,
  no-till refusal, work-rate coupling.
- `committed-artifact`: FC-02, FC-05, FC-09.
- `runtime-probed`: none.

