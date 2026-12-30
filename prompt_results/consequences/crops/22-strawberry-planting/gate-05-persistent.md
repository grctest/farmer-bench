# Gate 5 — Persistent

**Verdict: Pass (source-verified).** The persisted fields survive ticks, phases and the crop-year boundary; the one persistence gap is the skipped-year marker, which has no year-end writer.

| State | Writer | Survives next tick/phase | Survives day 365 | Notes |
|---|---|---|---|---|
| `perennialBlock.cropId/trainingSystem/establishedYearIndex/Day` | `establishBlock` | yes (plain field state) | yes | no reset path |
| `cropLoadPct` | `establishBlock`, `thinFruit` | yes | yes | no reset |
| `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` | `pruneBlock` → `applyBlockWork` | yes | yes | season identity spans New Year (`careSeasonStartYear`) |
| `lastThinYearIndex`, `lastThinDay` | `thinFruit` → `applyBlockWork` | yes | yes | per-year guard resets correctly because `yearIndex` changes |
| `yieldHistory` (max 4) | `recordBlockYield`, `backfillSkippedYears` | yes | yes | bounded, newest real harvest never evicted by skips |
| `field.lastPerennialHarvestYearIndex` | `harvestBlock` | yes | yes | field-level, so remove+replant in same year cannot harvest twice |
| `field.lastPerennialRemovalYearIndex` | `removeBlock` | yes | yes | blocks same-year re-establish; `establishBlock` checks it |
| `frostInjuryPct`, `lastFrostInjuryYearIndex` | `winterInjuryStampedField` → `recordBlockWinterInjury` | yes | yes | cleared only by paid prune |
| `diseasePressurePct` | `establishBlock` (successor only) | yes | yes | no live producer (F-02) |
| `structures[PERENNIAL-<field>]` condition/resale | `establishBlock`, `structuresWearNight` | yes | yes | monthly 0.5 wear via `applyStructureConditionWrite` |
| Lot `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` | `harvestBlock` | yes | yes (unsold lot persists) | re-disclosed by `sellPerennialFruitLot` |
| `skipped` history row | `backfillSkippedYears` only | n/a | **no at day 365** | only written at a later harvest; no year-end caller (F-03) |

**Snapshots / replay:** all of the above are plain `FarmState` fields (or module-augmented fields declared in `perennial-blocks.ts`), so `canonicalHash` includes them and snapshot restore returns them. No projection-only or in-memory store is used. Not runtime-probed.

**Evidence:** source-verified.
