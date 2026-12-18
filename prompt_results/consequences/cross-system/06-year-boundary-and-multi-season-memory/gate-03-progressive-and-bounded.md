# Gate 3 - Progressive and bounded

**Verdict: Partially functional.**

Most legacies age under published clamps and cannot run away or reset instantly. One disclosed legacy does not age at all on the persisted field, and one storage clock resets at day 1.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `get_observation` (`get_soil_report`, `get_field_status` readouts); field-work and livestock actions that create/relieve the legacy. |
| Registration and availability predicate | `get_observation` phase `*`; `get_soil_report` order 20 in the observe domain (`lat.md/tool-catalog.md`, committed-artifact). |
| Handler | `src/farmbench/tools/registry/observe.ts#observeToolEntries`; tillage and feed handlers. |
| Engine mutation | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (clamped 0..1, growth `0.06/day` escaped, `0.01/day` baseline, control `0.18`), `#decayHerbicideCarryover` (daily `min(0.5, 0.02 + organicMatter*0.006)`, clamped 0..1), `#projectWeedSeedbank` (advisory only); `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (daysRemaining decrements, severity floors at 0.1, prevalence bounded). |
| Scheduler/Night caller | `src/farmbench/engine/agronomy.ts` lines 1481-1497 runs on every phase tick with `days: 1 / AGRONOMY_TICKS_PER_DAY`; Night compaction relief at lines 1579-1587. |
| Persisted state | `FieldState.weedSeedbank`, `herbicideCarryover`, `compaction`, `deepCompaction`; `HerdState.disease.daysRemaining`; `PerennialBlockState.yieldHistory` (bounded by `src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY` = 4); `FieldState.fieldHistory` (bounded to 4 seasons by `src/farmbench/engine/field-history.ts#withFieldHistory`). |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` (persisted `weed:` ids at `settlementInput: true`; `weed_projection:` ids at `basis: 'advisory-projection'`, `settlementInput: false`, `forecast: true`, `projectionSeasons: 1`). |
| Recovery action | Control pass (`controlled: true` in `advanceWeedSeedbank`), cover crop (`coverCrop`), deep rip, prune. |
| Buyer/disposal gate | Weed pressure reaches stand quality/grade through `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`; carryover is a persisted sale-gate input in `sharedOutletLotBlock`. |
| Ledger/NAV settlement | `environmentalQualityBreakdown` reads compaction/deep compaction; herbicide carryover affects next-crop grade, not cash directly. |
| Exact source symbols | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`, `#projectWeedSeedbank`; `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`; `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`. |
| Evidence class | source-verified. |

## Proof
- Weed seedbank and herbicide carryover are clamped in the writer itself, so no unbounded carry is possible; the multi-season projection is a pure read (`projectWeedSeedbank` has no state write and its only production caller is `observe-alerts.ts` line 2531 plus the read-only observability tool).
- Rotation history is bounded to four entries and the maximum published interval is 3 (`src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`: potato 3, sugar_beet 3, dry_bean 3, alfalfa 3, canola 2, sunflower 2, pumpkin 2), so the bound does not truncate a still-relevant record in the normal one-record-per-year case.
- Seedbank `days` is validated finite and non-negative; herbicide decay validates current/organic matter/days.

## Gaps
- **F-06-01 (High):** `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ANNUAL_PERSISTENCE` (0.9) is only consumed by `deepCompactionCarryover`, whose only caller is `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` (lines 2790-2824). No writer applies the carried factor to `FieldState.deepCompaction`, while `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (line 609) prices the raw value. The legacy is therefore bounded but does not age as disclosed.
- **F-06-05 (Medium):** `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` sets `days = input.day === 1 ? 1 : ...` (line 373), so persisted honey storage age resets at every crop-year boundary through `src/farmbench/engine/bees-winter-storage.ts` (lines 108-118).
- Surface compaction decays at only `0.999`/night and not at all when water-filled pore space is high (`agronomy.ts`, lines 1579-1587) - bounded and slow by design, not a reset.
