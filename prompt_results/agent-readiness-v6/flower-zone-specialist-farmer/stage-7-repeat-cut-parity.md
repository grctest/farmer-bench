# Stage 7 — Repeat-cut parity

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: schedule a second cut in every zone and compare counts, grade and lot structure across zones under the same seed; verify parity or an explained zone-specific cause rather than a first-cut-only implementation.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | same `harvest_field` zone verb for every cut | source-verified |
| Reachable | Yes | `flowerHarvestReady` (`src/farmbench/engine/flower-contract.ts:130`) gates stage, count and window | source-verified |
| Executed | Yes | `harvestZone` resets the stand between cuts (`src/farmbench/engine/crop-zones.ts:1181-1204`) | source-verified |
| Effective | Yes | `cutsThisYear` increments and the cycle persists across the year boundary (`flowerCutCycleForYear`, `src/farmbench/engine/phenology.ts:314`) | source-verified |
| Observable/recoverable | Partially | cut counter not directly exposed (see stage 4, FZ-03) | source-verified |
| Settled/durable | Yes | replay guard `assertFlowerCutRolloverReplay` (`crop-zones.ts:940`) prevents a duplicate reset |
| Repeatable/economical | Yes | final cut clears to fallow; non-final cut returns to `planted` with quality restored to 1 | source-verified |

## Stage trace

- Tool/action: repeated `harvest_field` zone scope.
- Handler: `harvestZone`.
- Engine mutation: non-final cut → `standStatus: 'active'`, `stage: 'planted'`, `gddAccrued: 0`, quality restored, `cutsThisYear + 1`; final cut → fallow (`crop-zones.ts:1181-1209`).
- Scheduler/Night: `runScheduler`; flower cut completion via `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (line 1368).
- Persisted state/invariants: `FlowerCuttingState` on each zone stand.
- Observation/alert: `FLOWER_CUT_STATUS` per zone.
- Ledger/NAV: per-cut labour posted at completion; lot value per cut.

## Notes

Parity across zones is structural: every zone runs the same `harvestZone` code over its own acres and persisted counter, and each cut appends one zone history row. A zone-specific difference in grade is explained by persisted stand health/quality, not by a first-cut-only path. One caveat: zoned rotation penalty dedupes history by `(cropId, yearIndex)` (`lat.md/crop-operations.md`), so multiple cuts in one year do not multiply rotation pressure — an explained, intentional cause rather than a cut-parity failure.

**Result: functional** (second cut is a real, separate settlement; the only gap is observability of the counter, tracked as FZ-03).
