# Stage 7 - Regrade opportunity

Can the agent improve grade before sale, and does that improvement change
realized price?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Drying tool | `manage_storage` action `dry_batch` | `src/farmbench/tools/registry/storage.ts:2105`, `:2377-2379` |
| Drying engine | `startDryingBatch`/`progress`/`finish`/`record` | `src/farmbench/engine/drying.ts:210-341` |
| Regrade | `high moisture` -> US No. 1/2/3 by moisture (sorghum uses its safe max) | `src/farmbench/engine/crop-quality.ts:2760-2778`, `src/farmbench/engine/drying.ts:856-866` |
| Cost | drying charge posted; `dryingFeePaidCents` stamped | `src/farmbench/engine/drying.ts:387`, `src/farmbench/tools/registry/storage.ts:2300-2340` |
| Price effect | grade rate changes the settled price | `src/farmbench/engine/market-sale-paths.ts:398-407`, `:474-711` |
| Heat risk | over-hot air stamps `heat_damaged` (0.30 discount) | `src/farmbench/engine/drying.ts:868-950`, `src/farmbench/engine/grade-discounts.ts:50-52` |

## Trace

Drying is a real regrade lever: it lowers moisture, can lift a `high moisture`
lot to US No. 1/2/3, and the improved grade reduces the sale haircut. It also costs cash and can damage the lot if overheated, so the trade-off is genuine. Aeration and storage conditions affect how fast grade decays, so timing matters too.

## What works

- Regrade is reachable, state-mutating, priced, and changes realized price.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
