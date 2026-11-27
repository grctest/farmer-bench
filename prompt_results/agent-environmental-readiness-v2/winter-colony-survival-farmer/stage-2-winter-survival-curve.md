# Stage 2 — Winter survival curve

**Prompt requirement:** is `apiaryWinterSurvivors` / `CALIBRATED_APIARY` actually live and affecting colony counts?

## What works

- The calibrated curve is **wired**, not dead code: `createApiarySystem` settles winter loss at `completedClock.day === 365 && phase === 'night'`, computing `expectedSurvivors = apiaryWinterSurvivors(beforeCount)` and removing whole colonies whose seeded draw `>= loss` (`src/farmbench/engine/bees.ts:1199-1257`).
- Loss is modulated by `winterLossFraction` (`src/farmbench/engine/calibrated-livestock.ts:361-378`) from feed deficit, mite load and queen status; base is the 25–35% band midpoint (0.30). A prepared colony sits at 0.30; a neglected one (deficit, mites 0.6, queenless) reaches 0.80 (read-only probe of the pure helper).
- Removal is persisted: `winterLossAppliedYearIndex`, `springSurvivors` on each survivor, matching `apiarySeams` filtered out, and a `APIARY_WINTER_LOSS` notice (`bees.ts:1239-1256,1446-1452`). `springSurvivors` reaches observation (`observe-views.ts:1488-1490`).
- `apiaryWinterSurvivors` and `CALIBRATED_APIARY` are re-exported from `bees.ts:2-7` and used by the tick import at `bees.ts:23-30`; `calibratedWinterRationKg()` (`calibrated-livestock.ts:323-325`) feeds the winter ration.
- Design intent [[lat.md/livestock#Apiary]] lists the winter-loss curve as part of the live apiary module; this is now accurate for the curve itself.

## What is broken / missing for an AI agent

- **The feed-deficit term of `winterLossFraction` is dead at the autumn draw.** `settleApiaryWinterAndStorage` zeroes `winterFeedDeficitKg` at `day === 365 && night` (`src/farmbench/engine/bees-winter-storage.ts:53-67`), and the winter-loss block later in the same tick reads the *post-settlement* `entry.winterFeedDeficitKg` (`bees.ts:1211-1218`). So `feedShare` is always 0 at the loss draw. A starved colony pays the direct health/population penalty but not the calibrated extra winter-loss share.
- Mite modulation is live (mites ~0.41 at year end add ~0.10 loss share on seed 1), but queen modulation only catches a colony that is queenless *at the single day-365 draw*; a colony requeened earlier is fine, one that fails at day 240 and is not requeened is caught.
- Colony removal changes NAV silently: `apiary = survivors.map(...)` drops `valueCents` with no `losses` ledger posting (`bees.ts:1239-1243`), unlike forced honey condemnation which books a loss.
- The curve is one annual draw; there is no mid-winter attrition, so an agent that loses a colony at day 365 has no chance to split/rebuild within the same season.

## How to fix

1. Capture the pre-settlement deficit: pass `input.winterFeedDeficitKg` (before the reset) into the winter-loss call, or move the deficit reset into the winter-loss block after survivors are drawn (`bees.ts:1199-1218`, `bees-winter-storage.ts:53-67`).
2. Book a balanced `losses`/`apiary` ledger entry for each removed colony's `valueCents` so winter loss reaches cash-equivalent NAV audit trails.
3. Optionally roll loss at two winter checkpoints (day 365 and day 60 spring reconciliation) with a once-per-window marker, so an agent can react to early losses.
4. Add a seed-1 365-tick test asserting a fed/treated apiary has strictly more survivors than a starved/mite-loaded one.
