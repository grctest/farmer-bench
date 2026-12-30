# Gate 3 — Progressive and bounded

**Verdict: PARTIAL** (source-verified; runtime not re-probed).

`perennialBlockFactor` is progressive and clamped (0.6–1.2) with integer lot settlement. Two bounded terms are missing: there is no penalty for a missed thinning (the block starts at the target load), and the published 800-hour chill requirement is never read by the factor.

## Trace tuple

- **Public tool / action and schema.** `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`; inputs are `fieldId`, `cropLoadPct` (thin only).
- **Registration and availability predicate.** `perennialBlockToolEntries` (`registry/perennial-blocks.ts:140`), phase `M/A/E`.
- **Handler.** `pruneBlock`, `thinFruit`, `harvestBlock`.
- **Engine mutation.** §`perennialBlockFactor` (`perennial-blocks.ts:1465`), called by `harvestBlock` (line 1003) and `perennialQualityFactorForField` (line 1835); `recordBlockYield` appends the real harvest score.
- **Scheduler / Night caller.** None for the factor; read on harvest and field status.
- **Persisted state.** `lastPruneSeasonStartYear`, `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory`, `establishedYearIndex`.
- **Observation / alert.** `perennialBlockView` publishes `perennialQualityFactor`, `cropLoadPct`, `targetCropLoadPct`, `biennialStrengthPct`, frost/disease pressure (gate 6).
- **Recovery action.** Re-prune next dormant season; thin inside the window; prune clears frost; removal is the disease exit.
- **Buyer / disposal gate.** Grade is derived from the factor (gate 8).
- **Ledger / NAV settlement.** None here; the factor only prices quantity/grade at harvest.
- **Exact source symbols.** `perennialBlockFactor`, `thinFruit`, `pruneBlock`, `harvestBlock`, `recordBlockYield`, `PERENNIAL_PROFILES.peach`.
- **Evidence class.** source-verified.

## Exact arithmetic (`PERENNIAL_PROFILES.peach`, 1 acre, `open_center`)

Factor order in `perennialBlockFactor`:

1. `age = max(1, clock.yearIndex − establishedYearIndex + 1)`; `factor = 0.25 + age / (bearingAgeYears * 1.5) = 0.25 + age / 4.5`.
   - age 1 → 0.472; age 2 → 0.694; age 3 → 0.917; age 4 → 1.139; age ≥ 5 → 1.361 before clamp.
2. Unpruned current dormant season → `× 0.85`. (Season identity via `careSeasonStartYear`, wrap-aware.)
3. Overload: `load > 60` → `× (1 − min(0.25, (load − 60) × 0.005))`. At 80 → ×0.90; at 100 → ×0.75; ≥ 110 → ×0.75 floor.
4. Frost injury: `× (1 − min(0.5, frostInjuryPct / 100))`.
5. Disease: `perennialBlockHealthFactor(1 − disease/100) = 0.85 + 0.15·health` → 1.0 clean, 0.85 at 100 %.
6. Biennial: history filtered to non-advisory, non-skipped records; if `length ≥ 2` and `last > mean` → `× (1 − 0.12) = × 0.88`.
7. Noise: `× (0.97 + uniform_noise × 0.03)` → in `[0.97, 1.0]`.
8. Clamp: `round(max(0.6, min(1.2, factor)) × 1000) / 1000`.

Harvest grade and lot quantity (`harvestBlock` lines 1003–1052):

- `quantityLb = max(1, round(acres × 15000 × factor × trainingYieldFactor))`; `open_center` yield factor 1.
- Grade: `factor ≥ 0.85` → `US No. 1` (price factor 1); `≥ 0.70` → `US No. 2` (0.85); else `sample` (0.65, refused at sale, F3).
- `valueCents = round(quantityLb × 50 × gradeFactor)`.

Worked cases (noise = 0.97 worst case; rounding to 3 decimals as the engine does):

| Case | Arithmetic | Factor | Grade | Quantity | Book value |
|---|---|---|---|---|---|
| Age 3, pruned, load 60 | 0.917 × 0.97 | 0.889 | US No. 1 | 13,335 lb | 666,750¢ |
| Age 3, **unpruned** | 0.917 × 0.85 × 0.97 | 0.756 | US No. 2 | 11,340 lb | 481,950¢ |
| Age 3, load 80 | 0.917 × 0.90 × 0.97 | 0.800 | US No. 2 | 12,000 lb | 510,000¢ |
| Age 3, **unpruned + load 80** | 0.917 × 0.85 × 0.90 × 0.97 | 0.680 | `sample` | 10,200 lb | 331,500¢ (unrealisable; disposal 2,500¢) |
| Age 3, **unpruned + load 100** | 0.917 × 0.85 × 0.75 × 0.97 | 0.567 → clamp 0.600 | `sample` | 9,000 lb | 292,500¢ (unrealisable) |
| Age 4, pruned, load 60 | 1.139 × 0.97 | 1.105 | US No. 1 | 16,575 lb | 828,750¢ |

(The engine's rounding is applied stepwise at `round(…×1000)/1000`, so exact digits at the boundaries can differ by ±0.001; the class flips — US No. 1 ↔ US No. 2 ↔ `sample` — are stable except the unpruned+load-80 case which sits at 0.68–0.70 and can straddle the 0.70 grade boundary with seed/noise.)

## Boundedness and limits

- The hard clamp `[0.6, 1.2]` exists and is applied; no term can reset the factor to 1 while damage persists except a paid prune (frost) and next season's prune (unpruned).
- `MAX_BLOCK_YIELD_HISTORY = 4` bounds `yieldHistory`; `slice(-4)` (and `boundedYieldHistory`) enforces the cap.
- **Missing:** there is no term for a missed thinning or for a load below 60. A block that never thins stays at exactly 60 % and incurs no penalty, and `thin_perennial_fruit` accepts `cropLoadPct = 0` with no yield reduction, which lets a caller opt out of the overload term for free (F1).
- **Missing:** `chillHours: 800` is never compared with `chillAccumulatedHours` anywhere in `perennialBlockFactor` or `harvestBlock`; only `perennialBlockView` computes and displays it (F8).

## Gaps carried by this gate

- F1 (missed/under-thinning unpriced), F8 (chill disclosure only), F2 (skipped-year history deferred to next harvest).
