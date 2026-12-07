# Stage 2: Zone factor

Does `zoneFactor` reflect the real per-zone effect on the multiplier?

**Verdict: Functional for the C-owned operations it serves**, but it is a proportional interim, not a whole-field multiplier.

| Trace field | Evidence |
|---|---|
| Tool/schema | `zoneFactor(legacyFactor, fraction) = legacyFactor ** fraction` (`zone-commit.ts:42-46`) |
| Registration/availability | exported; only caller `applyProportionalFieldEffect` (`zone-commit.ts:117-171`) |
| Handler | `applyZoneCompletion` → `applyProportionalFieldEffect` (`zone-commit.ts:82-84`) |
| Engine mutation | multiplies `residueKgHa`, `weedSeedbank`, `phosphorusStratification`; drops `stoneLoad`/residue on final zone |
| Scheduler/Night caller | `scheduler/index.ts:1064-1073` |
| Persisted state/invariants | field scalars written into `state.fields` |
| Observation/alert | field state read via normal field observation |
| Ledger/NAV | none directly |
| Source symbol | `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor` |
| Evidence class | source-verified |

Because the factor is exponentiated by `zoneAcres/orderAcres`, sequential zone commits multiply to `legacyFactor^(sum fractions)`. That equals the legacy whole-field factor only when the fractions sum to 1 (stage 6). It is applied only for `ZONE_COMMITTABLE_OPS` (till, mulch, roll, weed, stone_pick, bale_straw); D/E-gated operations record coverage and emit `ZONE_COMPLETE` without an agronomic effect here (their effect lives in `crop-zone-commit.ts`).
