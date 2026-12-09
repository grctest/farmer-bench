# Findings and fixes — soil-erosion runoff farmer

Severity-ranked. Each finding cites the exact file/symbol and a concrete fix.

Enhancement pass (re-verified against current `src/farmbench`): Enhanced counts: High 1, Medium 3, Low 4. Dispositions: confirmed 5, corrected 1, invalidated 0, new 2. No runtime probe was run.

## High

### F-1: The persona profit lens is a soil-fertility proxy
`soil-erosion-runoff-farmer` is a `soilLens` over `soil.organicMatterPct + N` with arms `['conserved', 'eroded']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:789-795`). It does not vary cover, tillage, slope or rain, so the persona's NAV delta is not attributable to erosion management.

**Fix:** replace with a lens that holds nutrients constant and varies the erosion drivers — e.g. `tillageSystem` no-till vs conventional plus residue cover, or a rain arm that drives `runoffForField`/`erosionLossKgHaPerYear`. Add an assertion that the arm changes `erosionLossKgHa`.

Re-verified: `lifecycle-drivers-environmental.ts:789-795` still registers `soilLens(... 'soil.organicMatterPct + N', FERTILE, DEPLETED, ['conserved','eroded'])`, and `soilLens` applies only `soilTransform` (patch first field's `soil`, `:426-440`). (source-verified)

Fix assessment: Valid as written, but the `COUNTERFACTUAL_SPECS` table is shared with six sibling environmental lenses (`:774-816`), so the fix must edit only this entry and keep every other lens id, arm name and ordering stable. Regression scenario: the `conserved` arm must change `erosionLossKgHa` (not just soil N), and the other six lens specs must hash identically.

## Medium

### F-2: Runoff complaint trigger and magnitude ignore erosion severity
`causalComplaintSignals` fires when any field has `erosionLossKgHa > 25` (an annual rate that nearly always clears 25) and scales magnitude by the *count* of eroding fields (`src/farmbench/engine/community.ts:1026-1036`).

**Fix:** scale magnitude from the summed or maximum `erosionLossKgHa` (or `soilLostKgHa`) with a published band, and raise the trigger to a meaningful rate so a well-protected field does not generate a weekly complaint.

Re-verified: the threshold and count-based magnitude are unchanged at `community.ts:1026-1036`; nightly application with the 7-day cooldown is at `:1428-1463` and the standing hit at `:625-642`. (source-verified) The minimum annual rate on a managed field is already above 25 (`erosionLossKgHaPerYear` floors at `2_000 * 0.2 * rainFactor * 0.05`, `src/farmbench/engine/soil.ts:1242-1245`), so the trigger is effectively always on. Fix assessment: Valid as written.

### F-3: Waterway sediment only settles when tile is installed
Settlement adds `waterwaySedimentKgHa` only under `drainage?.tileInstalled === true` (`src/farmbench/engine/agronomy.ts:1460-1467`), while the observation computes it for any drainage record (`src/farmbench/tools/registry/observability.ts:2434-2441`).

**Fix:** gate settlement on the presence of a waterway (`waterwayFraction > 0`) rather than on tile, and share one predicate with the observation.

Re-verified: settlement gate at `agronomy.ts:1460-1467`; read at `observability.ts:2434-2441`. (source-verified) `waterwaySedimentLossKgHa` depends only on rain/runoff, slope, `waterwayFraction` and `waterwayCondition` (`src/farmbench/engine/tile-drainage.ts:617-636`) - tile plays no part in the physics, so the tile gate is wrong. Fix assessment: Valid as written.

### F-4: Read and settlement use different runoff transport depths
`get_erosion_status` passes `precipMm` with no `runoffMm` (`src/farmbench/tools/registry/observability.ts:2496-2499`), so `phosphorusPotassiumRunoffKgHa` uses precipitation as transport (`src/farmbench/engine/soil.ts:1434-1441`); settlement passes actual `runoffDepthMm` (`src/farmbench/engine/agronomy-field-weather.ts:353-360`).

**Fix:** pass the same `runoffDepthMm` (or persisted runoff stamp) into the observation so the read matches the debit.

Re-verified: read at `observability.ts:2496-2499`; fallback at `soil.ts:1434-1437`; settlement at `agronomy-field-weather.ts:353-366`. (source-verified)

Corrected scope: the same mismatch exists in `get_drainage_risk`, which passes `runoffMm: rainMm` into `waterwaySedimentLossForField` (`observability.ts:2434-2441`) while settlement passes `runoffDepthMm` (`agronomy.ts:1460-1466`). Fix both reads with the same persisted runoff stamp. Fix assessment: Needs improvement (one site covered, one missed).

## Low

### F-5: Cover fraction is a coarse proxy
`coverFractionForField` returns 0.6/0.1 by stand presence plus `min(0.2, residue/20000)`, ignoring tillage system, living cover and erosion history (`src/farmbench/engine/soil.ts:1369-1377`).

**Fix:** fold in `tillagePolicyFor(field).residueRetention` and the active cover/intercrop fraction so a no-till field is credited consistently with its erosion multiplier.

Re-verified: `coverFractionForField` unchanged at `soil.ts:1369-1377`. (source-verified) Fix assessment: Needs improvement - `erosionLossKgHaPerYear` already receives `residueKgHa` separately and prices it (`soil.ts:1241,1244`; `agronomy.ts:1453-1458`), so folding `residueRetention` into cover would double-count residue protection (see NEW-01). Fold in living cover/intercrop only, or restructure so residue is counted once.

### F-6: `get_erosion_status` description promises waterway sediment it does not return
The tool description says "waterway sediment" (`src/farmbench/tools/registry/observability.ts:2487-2488`) but the payload has only `waterwayConditionPct` (`:2515-2517`).

**Fix:** add `waterwaySedimentKgHa` (from `waterwaySedimentLossForField`) to the payload, or drop the claim from the description.

Re-verified: description at `observability.ts:2487-2488`, payload at `:2505-2519`. (source-verified) Fix assessment: Valid as written; `get_drainage_risk` already computes the number (`:2434-2441`), so returning it here needs no new physics.

## New findings (enhancement pass)

### NEW-01 (Low) Residue protection is double-counted in erosion settlement
- Evidence: settlement computes `coverPct = coverFractionForField({...field, residueKgHa: settledTillage.residueKgHa ?? 0})` (`src/farmbench/engine/agronomy-field-weather.ts:303-306`) and then calls `erosionLossKgHaPerYear({ coverPct, residueKgHa: settledTillage.residueKgHa ?? 0, ... })` (`agronomy.ts:1453-1458`). `coverFractionForField` already adds `min(0.2, residue/20000)` to cover (`soil.ts:1369-1377`), and `erosionLossKgHaPerYear` prices residue again as `min(1, residue/4000)` (`soil.ts:1241,1244`).
- Evidence class: source-verified.
- Why: the same residue mass is credited twice, so a high-residue field is over-protected relative to the published curve; the tillage lever appears stronger than it is.
- Fix: make `coverFractionForField` living-cover-only and let residue be the single residue term (or drop the separate residue argument); keep the runoff read's cover input unchanged since it has no residue term of its own.
- Positive regression scenario: with 4,000 kg/ha residue the protection term equals the published `0.7*cover + 0.25*residue` once, not twice.
- Negative regression scenario: a bare field with no residue is unchanged; `get_erosion_status` cover still reflects living cover.

### NEW-02 (Low) `get_erosion_status` advertises a cover-management lever but enables the wrong tool
- Evidence: the description promises "with the cover-management lever" (`src/farmbench/tools/registry/observability.ts:2487-2488`) but the response sets `enablingTool: 'get_soil_report'` (`:2518`); the actual lever is `set_tillage_system` (`src/farmbench/tools/registry/field-work.ts:1664-1689`).
- Evidence class: source-verified.
- Why: an agent following the advertised lever is pointed at a read tool, not the tool that changes cover, so the tillage lever is not discoverable from the read that advertises it.
- Fix: return `enablingTool: 'set_tillage_system'` (or a second `coverManagementTool` field) alongside the existing soil-report hint.
- Positive regression scenario: the response names `set_tillage_system`, and that tool remains registered and reachable.
- Negative regression scenario: existing consumers of `enablingTool` that expect `get_soil_report` keep it if a second field is added instead of replacing it.

## Enhancement pass summary

| ID | Disposition | Severity | Evidence |
|---|---|---|---|
| F-1 | Confirmed | High | source-verified (`lifecycle-drivers-environmental.ts:789-795,426-440`) |
| F-2 | Confirmed | Medium | source-verified (`community.ts:1026-1036,1428-1463`) |
| F-3 | Confirmed | Medium | source-verified (`agronomy.ts:1460-1467`; `tile-drainage.ts:617-636`) |
| F-4 | Corrected (scope extended to `get_drainage_risk`) | Medium | source-verified (`observability.ts:2434-2441,2496-2499`) |
| F-5 | Confirmed (fix needs improvement) | Low | source-verified (`soil.ts:1369-1377,1241-1244`) |
| F-6 | Confirmed | Low | source-verified (`observability.ts:2487-2488,2515-2517`) |
| NEW-01 | New - residue double count | Low | source-verified (`agronomy-field-weather.ts:303-306`; `soil.ts:1241,1369-1377`) |
| NEW-02 | New - wrong enabling tool | Low | source-verified (`observability.ts:2488,2518`; `field-work.ts:1664-1689`) |

Counts: confirmed 5, corrected 1, invalidated 0, new 2. Nothing required runtime probing; the fixed-seed profit question (F-1) remains unproven without a run (runtime not re-probed).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-1 | High | OPEN | `lifecycle-drivers-environmental.ts:789-795` still registers `soilLens('soil-erosion-runoff-farmer', 'soil.organicMatterPct + N', FERTILE, DEPLETED, ['conserved','eroded'])`, and `soilLens` only patches soil (`:426-440`); no erosion driver is varied. |
| F-2 | Medium | OPEN | `community.ts:1026-1036` still triggers on any field with `erosionLossKgHa > 25` and scales by field count; the managed-field annual floor is already above 25 (`soil.ts:1242-1245`). |
| F-3 | Medium | DUPLICATE | Same root defect as `prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer#F-49-M1`: settlement still gates waterway sediment on `drainage?.tileInstalled === true` (`agronomy.ts:1475-1482`). |
| F-4 | Medium | OPEN | `get_erosion_status` still omits `runoffMm` (`observability.ts:2496-2499`; fallback `soil.ts:1434-1437`) and `get_drainage_risk` still passes `runoffMm: rainMm` (`observability.ts:2434-2441`), while settlement passes `runoffDepthMm` (`agronomy-field-weather.ts:353-360`). |
| F-5 | Low | OPEN | `coverFractionForField` unchanged (`soil.ts:1369-1377`): stand presence plus residue only, ignoring tillage system, living cover and erosion history. |
| F-6 | Low | OPEN | The `get_erosion_status` description still promises waterway sediment (`observability.ts:2487-2488`) while the payload returns only `waterwayConditionPct` (`:2515-2517`). |
| NEW-01 | Low | OPEN | Residue is double-counted: `coverPct` comes from residue-bearing `coverFractionForField` (`agronomy-field-weather.ts:303-306`) and residue is passed again (`agronomy.ts:1453-1458`; `soil.ts:1241,1244,1375`). |
| NEW-02 | Low | OPEN | `get_erosion_status` still sets `enablingTool: 'get_soil_report'` (`observability.ts:2518`) while advertising a cover-management lever; the lever is `set_tillage_system` (`field-work.ts:1664-1689`). |

Counts: 8 dispositioned - 0 fixed, 1 duplicate, 0 by-design, 0 deferred, 7 open, 0 needs-runtime.
<!-- closure-pass:end -->
