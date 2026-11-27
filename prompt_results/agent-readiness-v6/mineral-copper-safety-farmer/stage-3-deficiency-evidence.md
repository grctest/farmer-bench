# Stage 3 — Deficiency evidence

## Stage verdict

Partially functional. `manage_livestock action=set_mineral_deficiencies` validates flag shape and persists flags that drive real nightly health loss, but there is no state-backed diagnosis and an empty flag array clears every deficiency for free (source-verified; runtime not re-probed).

## Scope

Trace `manage_livestock action=set_mineral_definities` aliases `set_deficiencies`/`record_deficiencies`: `deficiencyFlags` validation and whether caller-reported flags can create or clear economic/health effects without diagnosis.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` (phase `M/A/E`); `set_mineral_deficiencies` action in `src/farmbench/tools/livestock/registry-livestock-followups.ts:1055` action table. | source-verified |
| Provider schema / fallback / aliases | Fallback admits `deficiencyFlags`/`deficiency_flags`; `TOOL_ARG_ALIASES` maps snake_case to camelCase. | source-verified |
| Dispatcher validation | `validateToolArgs` requires an array; element validation rejects empty/over-64-character flags with `VALIDATION_ERROR`. | source-verified |
| Handler | `deficienciesFollowup` filters valid strings, calls `setMineralDeficiencies`, writes chain-audit evidence and returns the new flags/balance (:686-722). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-nutrition.ts#setMineralDeficiencies` (:213-222) overwrites `herd.minerals.deficiencyFlags` with a deduplicated ≤16-item list; no diagnostic check. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick-helpers.ts:268-274` uses `deficiencySeverity(flags)` to subtract up to 1.5 health per Night; `applyMineralTick` can clear flags when covered. | source-verified |
| Persisted state / invariants | Flags on `herd.minerals`, bounded at 16 by the helper; `assertLivestock` bounds state. | source-verified |
| Observation | `assess_mineral_status` labels flags `reportedDeficiencyFlags` and `basis:'caller-reported, not diagnosed'`. | source-verified |
| Ledger / NAV / scoring | No posting for flag changes; health/condition flow into `livestockNavValueCents`. | source-verified |

## Positive path

An agent records a genuinely observed deficiency flag; the herd suffers a real nightly health penalty until minerals are dosed or the Night balancing dose clears it.

## Negative / guard path

Malformed flags → `VALIDATION_ERROR`; passing `deficiencyFlags: []` clears all flags at zero cost and removes the nightly penalty without any diagnostic or inventory event (MN-01).

## Citations

`src/farmbench/tools/livestock/registry-livestock-followups.ts:686-722,1055`; `src/farmbench/engine/livestock-nutrition.ts#setMineralDeficiencies`, `#deficiencySeverity`; `src/farmbench/engine/livestock-tick-helpers.ts:268-274`; `src/farmbench/tools/registry/w3-read-tools.ts:481-490`.

## Stage findings

- **MN-01 — High:** caller-reported flags are the only authority for an economically effective health penalty, and clearance requires no state-backed diagnosis or mineral purchase.
