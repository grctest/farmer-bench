# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## P28-01 (Medium) — Duplicate frost-tender authority diverges; perennial harvest frost is not gated

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/weather.ts:50` `FROST_TENDER_CROPS` vs `src/farmbench/engine/water-rights.ts:1202` `FROST_TENDER_CROPS`; consumer `weather.ts:1414` `frostHarvestGate`.
- Why: `water-rights.ts` derives the tender list from `FROST_CROP_HARDINESS_C` (14 ids incl. apple/grape/peach/cherry/strawberry, oats/barley). `weather.ts` keeps a private 5-id copy (`pumpkin`, `dry_bean`, `potato`, `corn_early`, `sugar_beet`) and `frostHarvestGate` uses it with a fixed 2 °C trigger. A perennial block harvest (e.g. strawberry, hardiness −1 °C) is therefore never gated for frost quality risk, even though the planting gate considers it tender. Two authorities for one concept can drift further.
- Exact fix: delete the local list in `weather.ts`; import `FROST_TENDER_CROPS` and `PLANTING_FROST_HARDINESS_C` from `water-rights.ts` and gate on `PLANTING_FROST_HARDINESS_C[cropId]` instead of the literal `2`.
- **Corrected scope (enhancement pass):** the duplicate authority is real (`weather.ts:50-56` private 5-id list vs `water-rights.ts:1202-1204` derived from `FROST_CROP_HARDINESS_C`; fixed 2 °C trigger at `weather.ts:1433`). But the stated consequence does not follow from the list alone: `harvest_perennial_block` never calls `frostHarvestGate` (`tools/registry/perennial-blocks.ts:343-373`), and the block-aware delegate `frostHarvestGateForField` (`engine/water-operations.ts:718-750`) has **no caller** anywhere in `src/farmbench`. Also `assertFrostHarvestGateParity` (`weather.ts:1471-1496`) compares the delegate against the canonical gate, and both use the same local list, so the assertion is tautological and cannot detect the water-rights divergence. The proposed fix would therefore not make the positive regression fire.
- **Improved fix:** do the list unification as proposed (import `FROST_TENDER_CROPS` + `PLANTING_FROST_HARDINESS_C`, drop the literal 2 °C), **and** either wire `frostHarvestGateForField` into `harvest_perennial_block` (passing `field.perennialBlock.cropId`) or delete the dead delegate; then make the parity test compare `frostHarvestGate` against `frostPlantingGate`'s tender list/hardiness for every crop id, not against itself.
- Regression scenario (positive): harvest a strawberry block with forecast −1.5 °C → gate fires with a quality-risk warning and an override path.
- Regression scenario (negative): harvest oats at −3 °C → no gate (hardiness −5 °C), parity preserved with `frostPlantingGate`.

## P28-02 (Low) — Dead `finalPlantingOverride` settlement branch

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-completion.ts:841` reads `effectData.finalPlantingOverride`; `src/farmbench/engine/state/invariants-foundation.ts:835` validates it; `src/farmbench/tools/registry-work-order-planting.ts:1238-1249` rejects the argument.
- Why: V28-01 is fixed at the tool boundary, so no public order can carry the override. The settlement and invariant branches are now unreachable; if any engine path ever writes the field, coverage void is silently bypassed.
- Exact fix: drop the `override` argument at `crop-completion.ts:841` (call `finalPlantingCoverage(crop.id, plantingJanDay)`), and either remove the `finalPlantingOverride` invariant branch or assert it is never set.
- Re-verified: `crop-completion.ts:837-844` still passes `effectData.finalPlantingOverride`; `invariants-foundation.ts:835-836` still type-checks it; `registry-work-order-planting.ts:1238-1249` (and a second rejection at `:1729-1735`) still return `VALIDATION_ERROR`; no writer of the effect field exists in `src/farmbench` (grep over `*.ts`). Confirmed Low.
- Regression scenario (positive): plant after the published final date → `void_uninsured` and 0.7 fitness applied.
- Regression scenario (negative): no tool accepts `finalPlantingOverride` (already `VALIDATION_ERROR`).

## P28-03 (Low) — Design-doc references point at missing files

- Evidence class: source-verified.
- File/symbol: prompt section 1 names `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`; none exists (directory listing of `lat.md/`).
- Why: an auditor following the brief cannot consult the "current implementation map"; it must fall back to direct source reads.
- Exact fix: regenerate those docs or update the brief to point at the surviving docs (`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/architecture.md`).
- Re-verified: a `lat.md/*.md` listing still has no `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or `navigation.md`; the brief (`prompts/scenario-prompts/28-planting-window-farmer.md:7`) still names all four. Confirmed Low.
- Regression scenario (positive): every brief-referenced doc resolves.
- Regression scenario (negative): a deliberately missing doc is reported by the doc-link check rather than silently skipped.

## Prior leads re-derived

- V28-02 (Medium, caller `plantingDay`/`rainMmLast48h` preferred): **not reproducible**. `get_replant_advice` reads `stand.plantingDay`/`stand.crustRain48hMm` and echoes caller fields in `ignoredArgs` (`observability.ts:2700-2704`, `:2753-2755`). Re-verified in the enhancement pass (source-verified); the prompt's "still open" note is stale.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| P28-01 | Corrected (Medium kept; duplicate authority confirmed, consequence and fix scope corrected - `harvest_perennial_block` never calls the gate and `frostHarvestGateForField` has no caller) |
| P28-02 | Confirmed (Low; source-verified) |
| P28-03 | Confirmed (Low; source-verified) |
| V28-02 | Confirmed resolved/not reproducible (prior lead) |

Counts: confirmed 2 (P28-02, P28-03), corrected 1 (P28-01), invalidated 0, new 0; prior lead V28-02 re-confirmed not reproducible. Runtime not re-probed.
