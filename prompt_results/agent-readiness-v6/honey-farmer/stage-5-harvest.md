# Stage 5 — Harvest — honey farmer

**Verdict: Partially functional. Evidence: source-verified.**

Evening `harvest` mints the `honey_extracted` lb lot after capacity/contract/withdrawal/labor/grade/storage checks; `extraction`/`extraction_plan` books labor and reduces colony honey **without** minting a lot. An agent must not confuse them.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `harvestApiaryHoney`, `manageBeesExtraction`, `manageBeesGrade`, `manageBeesStanding`, `manageBeesStorage` | `registry-apiary-harvest.ts`, `registry-livestock-bees-actions.ts`, `registry-livestock-bees-storage.ts` | distinct mutations | source-verified |
| Lot mint | `engine/apiary-quality.ts#harvestCapacity/#honeyGrade/#extractionLabour` | Evening harvest, integer-lb lot (`registry-apiary-harvest.ts:62,256`) | source-verified |
| Advisory extraction | `manageBeesExtraction` accepts `quantityKg`, books labour, reduces colony honey, mints no lot | result does not state `mintsLot: false` (HNY-02) | source-verified |
| Grade / standing | state-derived; caller overrides echoed via `ignoredArgs` (`registry-apiary-harvest.ts:385`, `registry-livestock-bees-actions.ts:245,709,1254`) | no dedicated `get_honey_grade`/`get_buyer_standing` alias (HNY-03) | source-verified |
| Withdrawal / hold | `engine/food-safety.ts#apiarySaleBlocked`, `#honeyLotHoldUntilTick` | blocks sale until window clears | source-verified |

## Trace

- **Exposed / reachable:** harvest is Evening-gated; extraction is advisory and distinct.
- **Executed / effective:** harvest mints an integer-lb lot with grade/storage checks; extraction changes colony honey and books labour only.
- **Observable / recoverable:** withdrawal holds retryable; caller overrides ignored and echoed.
- **Settled / durable:** unique lot ids; invariants hold after Night.
- **Repeatable:** second harvest cycle works; stale advisory confusion remains.

## What works
Evening lot minting, grade/labour economics, withdrawal holds and ignored-arg echo are live.

## What is broken or missing
HNY-02 (Medium) — extraction result does not advertise `mintsLot: false`. HNY-03 (Low) — no dedicated grade/standing status alias.

## How to fix
Add `mintsLot: false` and `enablingTool: 'manage_bees action=harvest'` to extraction results plus `harvestPhase: 'evening'` to `get_apiary_quality` (HNY-02); add `gradeSource: 'state'` and `standingAdjustedQuoteCents` to grade/standing results (HNY-03).
