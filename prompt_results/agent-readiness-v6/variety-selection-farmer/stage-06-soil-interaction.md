# Stage 6 — Soil interaction

**Public tools:** `get_field_status` (`*`), `get_soil_report` (`*`), `get_soil_status` (`*`).

**Verdict:** **fully functional.** Soil class, compaction, lime staleness and stone load all
reach establishment, cost and yield through live settlement callers. The fixed soil-class
ceiling is kept separate from pH sufficiency, as documented.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `SOIL_CLASS_YIELD_MULT` loaded from grading.json with published fallback | source-verified | `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT` L17-66 |
| `soilClassYieldMultiplier` neutral for unknown class, separate from `phQualityFactor` | source-verified | `soil-grading.ts#soilClassYieldMultiplier` L83-88; `lat.md/enterprise-economics.md` L55 (committed-artifact) |
| `compactionUplift` capped 0.25, halves under traffic lane, advisory projection vs persisted carryover | source-verified | `soil-grading.ts#compactionUplift` L97-123, `#COMPACTION_PROJECTION_ID` L131, `#deepCompactionCarryover` L150-207 |
| `compactionYieldFactor` floors at 0.75 | source-verified | `soil-grading.ts#compactionYieldFactor` L213-218 |
| Lime staleness horizon-scoped (`LIME_STALE_DAYS_WITHIN_HORIZON` ≈ 274d), 3-season rule reports `paybackBeyondHorizon` | source-verified | `soil-grading.ts#LIME_STALE_SEASONS` L386, `#LIME_STALE_DAYS_WITHIN_HORIZON` L397-399, `#limeStaleStatus` L432-494 |
| `limeStalenessYieldFactor` 0.97 when stale | source-verified | `soil-grading.ts#limeStalenessYieldFactor` L497-499 |
| `stoneDamageProbability` 0.1/load capped 0.3; sensitivity by crop | source-verified | `soil-grading.ts#stoneDamageProbability` L330-333, `#stoneDockageSensitivityForCrop` L312-321 |
| `soilGradingQualityFactor` has a live harvest caller | source-verified | `engine/crop-completion-harvest.ts` L918-952 |
| `yieldPotential` / `soilMemoryYieldFactor` have live callers | source-verified | `crop-completion.ts` L1051-1072; `engine/agronomy.ts` L1834; `engine/crop-zones.ts` L522 |
| Field status publishes the raw soil facts | source-verified | `observability.ts` L600, L640, L648, L692, L1115 |

## Complete trace

- **Exposed.** `get_soil_report` (observe.ts L905), `get_field_status` (observability.ts L495)
  and `get_soil_status` (observability.ts L2295) are single registrations, phase `*`,
  read-only, no enabling tool (source-verified).
- **Reachable.** No prerequisites; the agent can read all six facts before planting
  (source-verified).
- **Executed.** At planting completion, `soilClassYieldMultiplier(field.soilClass)` feeds
  `yieldPotential` (crop-completion.ts L834, L1051-1059); at harvest completion,
  `soilGradingQualityFactor` combines class ceiling, compaction (+wet uplift), stone dockage,
  rooting-depth and lime staleness (crop-completion-harvest.ts L918-952). The **class multiplier is
  passed `undefined` at harvest**, so it is applied exactly once, at planting — no double count
  (source-verified).
- **Effective (source arithmetic).** On a class-B field the ceiling is 0.85; a compacted field
  loses at most 25% (`compactionYieldFactor` floor 0.75); a stone load 3 on potato pays
  `0.04×3×1.5 = 0.18` bruise dockage; stale lime costs 3%. These are live factors in the yield
  and grade path, not advisory (source-verified). `compactionUplift` itself is advisory and is
  persisted into field compaction by planting; only `soilGradingQualityFactor` settles
  (`soil-grading.ts` L125-134) (source-verified).
- **Observable and recoverable.** `get_soil_report` and `fieldDecisionProjection` disclose
  lime staleness with the latest-test availability date, so a retest clears the stale flag in
  both the field read and harvest settlement (observe-alerts.ts L3433-3450;
  `lat.md/crops.md` L19, committed-artifact). `deepCompactionCarryover` names `get_soil_report`
  as enabling tool (L134, L204).
- **Settled and durable.** Class ceiling is applied once at stand creation and carried in the
  stand's yield terms; compaction/stone/lime are read from persisted field state at harvest;
  deep compaction carries across the year boundary by absolute ordinals (L185-198)
  (source-verified).
- **Repeatable and economical.** Reads are free; retesting or deep ripping changes the persisted
  field facts, so the factors update on the next settlement (source-verified; not runtime-probed).

## Finding pointers

- None at this stage. `compactionUplift` and `stoneDamageProbability` are correctly identified as
  advisory/persisted inputs rather than stand-alone settlement authorities.

## Notes / limitations

- The three-season lime rule **cannot mature in 365 days**; the engine uses the within-horizon
  window by default and discloses `paybackBeyondHorizon` when the three-season rule is requested
  (source-verified). This is a deliberate impossibility proof, consistent with the design docs.
- No runtime probe; all factor values are source-derived arithmetic.
