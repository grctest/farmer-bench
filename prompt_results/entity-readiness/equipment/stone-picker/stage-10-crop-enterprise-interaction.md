# Stage 10 — Interaction with the crop and enterprise served

**Question:** Does `stone_pick` lower persisted stone load toward the ceiling, does downstream potato grading consume it, is the before/after observable, and does a below-ceiling pass behave?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `stone_pick` removes one class (0..3) and tramples young stand −3% | `src/farmbench/engine/crop-operations.ts:1926-1943` | source-verified | Pass |
| One class per pass regardless of acres | same block (no acres factor) | source-verified | **STONE-03** |
| Below-ceiling pass refused | `registry-work-orders.ts:518` (`BELOW_STONE_CEILING`) | source-verified | Pass |
| Gate when `stoneLoad` undefined | `field.stoneLoad ?? 0` `:519` | source-verified | **STONE-02: treated as 0, refused** |
| Stone load feeds potato bruise overlay | `src/farmbench/engine/crop-quality.ts:854` (`field.stoneLoad * 4`) | source-verified | Pass |
| Stone load feeds `potatoBlightQuality` | `potatoBlightQuality` — no stone input | source-verified | **STONE-01: no** |
| Bruise risk helper exposed | `stoneBruiseRiskPct` `engine/soil-grading.ts:383` | source-verified | Pass |
| Effect survives into harvest settlement | `field.stoneLoad` persisted; harvest overlay reads it | source-verified | Pass |

## Trace

`start_work_order stone_pick` → ceiling gate → order → completion `crop-operations.ts:1926` → `stoneLoad` decremented, stand yield ×0.97 if trampled → persisted field → harvest overlay `crop-quality.ts:854` → potato grade/dockage.

## Specifics and gaps

- **STONE-01:** the prompt names `potatoBlightQuality` as the consumer; stone actually enters the harvest bruise overlay and crop valuation, not blight quality.
- **STONE-02:** an undefined stone load is coerced to 0, so the pass is refused as below-ceiling rather than skipped or treated as unknown.
- **STONE-03:** a 1-acre pass and a whole-field pass both remove exactly one class.
