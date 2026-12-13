# Gate 02 — Immediate and stateful

The failure stamps a persisted legacy field with cause and year/day identity.

## Trace tuple

- **Public tool/action and schema**: the late-season trigger.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler → engine mutation**: see table.
- **Scheduler/Night caller**: origin system.
- **Persisted state**: see table.
- **Observation/alert**: derived.
- **Recovery action**: gate 07.
- **Buyer/disposal gate**: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbol**: see table.
- **Evidence class**: source-verified.

## Assessment

| Legacy | Persisted stamp | Writer |
|---|---|---|
| Weed escape | `FieldState.weedSeedbank`, `herbicideCarryover` | [[src/farmbench/engine/soil.ts#advanceWeedSeedbank]], [[src/farmbench/engine/soil.ts#decayHerbicideCarryover]] |
| Wet compaction | `FieldState.compaction`, `deepCompaction`, `rootingDepthCm` | tillage work ([[src/farmbench/engine/crop-operations.ts]]) |
| Perennial care debt | block age, crop load, yield history | [[src/farmbench/engine/perennial-blocks.ts#recordBlockYield]] |
| Disease | `HerdState.disease`, `HealthEpisodeState`, `quarantineUntilDay` | disease pass / movements |
| Rotation memory | `FieldState.fieldHistory` (4 seasons) | [[src/farmbench/engine/field-history.ts#withFieldHistory]] |
| Debt | payables, term loans, overdraft marker | [[src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation]] |
| Standing | buyer/neighbour standing | [[src/farmbench/engine/community.ts#adjustNeighbourStanding]] |

All carry year/day identity or an ordinal. No gate-2 finding.

**Result: PASS.**
