# Stage 5 — Effect on persisted state (`irrigation_controller`)

**Gate: FAIL — I-F1 (Critical). Two distinct paths are required; one is dead.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Tuning effect defined, +2/night | `automation-effects.ts#AUTO_IRRIGATION_UNIFORMITY_GAIN` (322), `#autoIrrigationTuning` (325–373) | source-verified |
| `AUTOMATION_NO_PIVOT` when no pivot | `#autoIrrigationTuning` (334–344) | source-verified |
| Timer work order uses `triggerPct ?? 40`, `amount ?? 6` | `automation.ts` (410, 511) | source-verified |
| Tuning effect has no live caller | `applyAutomationEffect` only called by `executeAutomationAsset`; `boundAssetIdsForRules:323` | source-verified |

## Complete trace

- **Path A (tuning) — dead.** `applyAutomationEffect(state,'irrigation_controller',...)` → `autoIrrigationTuning` maps tracked pivots to `pivotUniformityPct + 2` capped at 100 (357–361), emitting `AUTOMATION_IRRIGATION_TUNED` or `AUTOMATION_NO_PIVOT`. But no Night path reaches it: `boundAssetIdsForRules` skips `irrigation_timer` rules and the timer branch continues before asset execution. The advertised +2 uniformity/night never persists.
- **Path B (work order) — live but intent-only.** `runNightAutomations` proposes an `irrigate_run` work order at `triggerPct ?? 40` / `amount ?? 6` mm; the note explicitly states that tuning a pivot is a separate asset effect and does not deliver field water (518). Water is delivered only after `activate_work_order` on the work-order seam.
- **Conflation is a finding.** The prompt requires both paths traced to persisted field water; only the work-order path exists at runtime.
- **Recoverability:** a no-pivot field would correctly return `AUTOMATION_NO_PIVOT` if the effect were reachable.
- **Evidence:** source-verified; runtime not probed.

See I-F1 in `findings-and-fixes.md`.

## Renewal (current source, 2026-11-30)

**Stage 5 — Effect on persisted state (`irrigation_controller`)** is **mostly functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. Fully functional now: `autoIrrigationTuning` is reached through the Night `irrigation_controller` case. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
