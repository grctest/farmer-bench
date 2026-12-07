# Gate 02 — Immediate and stateful

Each failure stamps a persisted legacy field with cause and year/day identity.

| Legacy | Persisted field | Evidence |
|---|---|---|
| Weed / carryover | `FieldState.weedSeedbank`, herbicide carryover | source-verified `state/field-state.ts`, `soil.ts:1249-1330` |
| Compaction | `FieldState.compaction`, `deepCompaction`, `rootingDepthCm` | source-verified `state/field-state.ts:97`, `crop-operations.ts:1821-1829` |
| Rotation | field history markers | source-verified `field-history.ts:688` |
| Disease | `HealthEpisodeState`, `HerdState.disease`, quarantine day | source-verified `state/foundation-seams.ts#HealthEpisodeState`, `state/herd-state.ts#HerdState` |
| Obligation | ledger obligation rows | source-verified `finance/obligations-night.ts:289` |
| Standing | buyer key + neighbour standing | source-verified `buyer-standing.ts:32,163`, `community.ts:570` |

The compaction projection `COMPACTION_PROJECTION_ID` is explicitly advisory and distinct from
the persisted `DEEP_COMPACTION_CARRYOVER_ID` (`soil-grading.ts:125-136`).

Verdict: **pass** (source-verified).
