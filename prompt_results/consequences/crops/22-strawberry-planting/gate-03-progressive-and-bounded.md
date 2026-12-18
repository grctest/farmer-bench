# Gate 3 — Progressive and bounded

**Verdict: PASS with caveats (source-verified).** The quality factor degrades
under explicit, bounded terms and the lot quantity is integer and floored. No
arbitrary reset exists in `perennialBlockFactor`. The caveats are that a skipped
year is marked lazily, disease/frost terms depend on stamps that are not always
writable, and the age term itself *improves* with age (0.25 + age/1.5) up to the
1.2 clamp.

## Exact arithmetic (source-derived, not runtime-probed)

`src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`:

```
age            = max(1, clock.yearIndex - establishedYearIndex + 1)
factor         = 0.25 + age / (bearingAgeYears * 1.5)        // strawberry: /1.5
if lastPruneSeasonStartYear(block,profile) != pruneSeason    factor *= 0.85
if load > 75                                                 factor *= 1 - min(0.25, (load-75)*0.005)
if frostInjuryPct > 0                                        factor *= 1 - min(0.5, frostInjuryPct/100)
factor        *= perennialBlockHealthFactor(blockStandHealth01(block))   // 0.85..1
if biennialStrength > 0 and nonAdvisoryNonSkippedHistory >= 2 and last > mean
                                                             factor *= 1 - 0.05
noise           = uniform(seed,'agronomy.yield_noise',day,rngPhaseCoordinate(year,'night','perennial',fieldId),0)
factor        *= 0.97 + noise * 0.03
return round(max(0.6, min(1.2, factor)) * 1000) / 1000
```

Worked cases, 1 acre, `open_center`, seed-1 noise omitted unless banded:

| Case | Arithmetic | Factor | Grade | Lot value after 50% haircut |
|---|---|---|---|---|
| Baseline pruned+thin, age 1 | `0.25 + 1/1.5 = 0.9167` | 0.917 (noise band 0.889–0.917) | US No. 1 | 706,090¢ |
| Missed prune | `0.9167 × 0.85 = 0.7792` | 0.779 (0.756–0.779) | US No. 2 | ≈509,956¢ |
| Overload to 100 | `× (1 − min(0.25,25×0.005)) = ×0.875` | 0.682 (0.661–0.682) with no prune | sample | ≈341,000¢, refused |
| Frost 50% after prune | `× (1 − 0.5)` | 0.4585 → clamped to **0.6** floor | sample | refused; recovery blocked (F17) |
| Biennial high-then-low | `× (1 − 0.05)` when last > mean of real history | ≤0.95 × other terms | — | lower grade/quantity |
| Second season age 2, all care | `0.25 + 2/1.5 = 1.583` → clamp 1.2 | 1.2 | US No. 1 | ≈924,000¢ (haircut still applied — F15) |

`perennialBlockHealthFactor` (`src/farmbench/engine/crop-quality.ts#perennialBlockHealthFactor`)
maps health 1 → 1.000 and health 0 → 0.850, rounded to 3 decimals. `rotationPathogenPressure`
and `ROTATION_PATHOGEN_HOST_GROUPS.strawberry = 'orchard_replant'` supply the
successor pressure only; no in-season health decay exists (F1).

## Bounds

- Hard clamp `max(0.6, min(1.2, factor))` — no caller can exceed it.
- `quantityLb = max(1, round(acres × 14_000 × qualityFactor × yieldFactor))`
  — integer, positive, training-system factor from `TRAINING_SYSTEM_FACTORS`.
- `unhaircutValueCents = round(quantityLb × 110 × gradeFactor)`;
  `valueCents = max(1, round(unhaircut × (1 − haircut/100)))` with
  `haircut = 50` from `SOURCE_REGISTER` tolerance (fallback constant
  `FAST_BEARING_PROVISIONAL_HAIRCUT_PCT = 50`).
- `yieldHistory` capped at 4 (`MAX_BLOCK_YIELD_HISTORY`); advisory and skipped
  entries are filtered out of the biennial mean and slot, so advisory inflation
  cannot change bearing.
- Care guards: once per dormant season (`lastPruneSeasonStartYear`, wrap-aware
  via `careSeasonStartYear`), once per crop year for thin/harvest
  (`lastThinYearIndex`, field-level `lastPerennialHarvestYearIndex`).
- Ledger postings are balanced pairs; `postLedgerEntry` throws on imbalance.

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | `thin_perennial_fruit` (`cropLoadPct` 0–100), `prune_perennial_block`, `harvest_perennial_block`, `record_block_yield` (advisory score 0–1) |
| Registration/availability predicate | `M/A/E`, owner-hour gated; `careWindowData` discloses window on success and rejection |
| Handler | registry `invoke` → engine helper → `chargePerennialHours` on success |
| Engine mutation | block care stamps / `cropLoadPct` / `yieldHistory`; harvest lot quantity and value |
| Scheduler/Night caller | Night frost stamp and day-30 structure wear change the inputs to the factor and NAV |
| Persisted state | care stamps, load, history, frost injury, disease, structure condition/resale |
| Observation/alert | `perennialQualityFactorForField` in `get_field_status`; `perennialBlockView`; prune/thin/frost alerts |
| Recovery action | paid prune removes ×0.85 and clears frost (when reachable); thin to target removes overload; removal is terminal |
| Buyer/disposal gate | grade → refusal (`sample`) → paid disposal |
| Ledger/NAV settlement | care costs posted once; lot value settles at book value |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#careSeasonStartYear`, `#inWindow`, `#boundedYieldHistory`, `#MAX_BLOCK_YIELD_HISTORY`, `#fastBearingProvisionalHaircutPct`; `src/farmbench/core/rng.ts#rngPhaseCoordinate`, `#uniform`; `src/farmbench/engine/crop-quality.ts#perennialBlockHealthFactor`. |
| Evidence class | source-verified. |

## Paired regressions

- **Positive:** a block pruned in season, thinned to 75, no frost, no disease,
  age 1 → factor ≈0.917 (noise band 0.889–0.917), grade US No. 1, one haircut lot.
- **Negative:** same block with load 100 → overload factor exactly 0.875 of the
  pruned factor; with frost 50% → factor floor 0.6; a second prune in the same
  dormant season → `PRECONDITION_FAILED` (no arbitrary reset); advisory records
  do not change the biennial term; the 1.2 clamp bounds a second-season factor.
