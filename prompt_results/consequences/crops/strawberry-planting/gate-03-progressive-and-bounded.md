# Gate 3 — Progressive and bounded

**Gate:** age, unpruned, overload and biennial terms in `perennialBlockFactor` worsen under the explicit
0.6–1.2 clamp and integer lot quantity; no arbitrary reset.
**Verdict: PASS with caveats (biennial unreachable inside 730 days; skipped thin unpenalised).**

| Trace element | Record |
|---|---|
| Public tool/action and schema | Failure is produced by omitting `prune_perennial_block` / `thin_perennial_fruit`, or by `thin_perennial_fruit` with `cropLoadPct` above 75; `harvest_perennial_block` prices it. |
| Registration/availability predicate | Thin accepts 0–100 only inside days 90–150; prune only inside days 340–60 (wrap); harvest any `M/A/E` day after the bearing gate. |
| Handler | `thin_perennial_fruit.invoke` → `thinFruit`; `prune_perennial_block.invoke` → `pruneBlock`; `harvest_perennial_block.invoke` → `harvestBlock`. |
| Engine mutation | `perennialBlockFactor` composes the terms; `harvestBlock` multiplies `field.acres × 14,000 × factor × trainingYieldFactor`, rounds to whole lb with `max(1, …)`, then grades. |
| Scheduler/Night caller | Frost injury is stamped at Night (`winterInjuryStampedField`); no Night caller degrades the block otherwise. |
| Persisted state | Care stamps and crop load persist; the factor itself is recomputed, not stored. |
| Observation/alert | `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:harvest:<fieldId>`. |
| Recovery action | In-window prune/thin before harvest; frost injury is cleared only by prune. |
| Buyer/disposal gate | Grade bands feed `sellPerennialFruitLot` refusal (`sample`). |
| Ledger/NAV settlement | No direct ledger; lot value and grade move NAV. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#harvestBlock`. |
| Evidence class | source-verified. |

## Exact arithmetic (strawberry, `open_center`)

`factor = 0.25 + age/(1 × 1.5)`, then multiplied and finally
`round(clamp(factor, 0.6, 1.2) × 1000)/1000`:

- **Age:** age 1 → 0.9167; age 2 → 1.5833 (clamped to 1.2 at the end); age 3+ → still ≥1.2 after clamp. No
  arbitrary reset at the year boundary: age is `yearIndex − establishedYearIndex + 1`.
- **Missed prune:** ×0.85 whenever `lastPruneSeasonStartYear !== careSeasonStartYear(...)`. The season identity
  wraps New Year, so a prune on day 355 counts on day 10 of the next year.
- **Overload:** ×(1 − min(0.25, (load − 75) × 0.005)). Load is capped at 100 by validation, so the largest
  reachable penalty is ×0.875 at 100 (the 0.25 cap would need load 125). Load 80 → ×0.975.
- **Frost injury:** ×(1 − min(0.5, injury/100)); injury ≥ 50 → ×0.5. `blockWinterInjuryPctForCold` prices
  25 points per °C below the provisional −1 °C hardiness, so −3 °C → 50 points (max factor drag) and −5 °C →
  100 points (still ×0.5).
- **Disease:** `perennialBlockHealthFactor` = 0.85 + 0.15 × health; disease 100 → ×0.85.
- **Biennial:** ×(1 − 0.05) only when at least two non-advisory, non-skipped records exist and the last score
  exceeds their mean.
- **Noise:** ×(0.97 + uniform × 0.03), a deterministic seed/day/field draw.
- **Grade:** factor ≥ 0.85 → `US No. 1` (grade factor 1); ≥ 0.7 → `US No. 2` (0.85); else `sample` (0.65).
  Lot value is `round(round(acres × 14,000 × factor) × 110 × gradeFactor × (1 − haircut))`, haircut 50% for
  strawberry.

Worked examples (1 acre, noise omitted): pruned → 0.917 → `US No. 1` → 706,090¢ after haircut; unpruned →
0.779 → `US No. 2` → 509,856¢; unpruned + load 100 → 0.682 → `sample` → refused; disease 100 + pruned →
0.779 → `US No. 2`.

## Caveats

- **Skipped thin is not progressive.** Establishment seeds load at the 75 target and nothing raises it, so
  omitting `thin_perennial_fruit` leaves the factor at its maximum for that state; the thin is a pure cost
  (F4).
- **Biennial is not reachable in a 730-day audit.** The field-level once-per-year harvest guard allows at most
  two real harvests in two crop years, while the biennial term needs at least two prior records, i.e. a third
  harvest season (day ≥ 731). The term is implemented and bounded but not observable within the audit horizon.
- No arbitrary reset: the only writers that clear penalties are the paid prune (frost injury), paid thin
  (load), removal (block exit) and the paid replant (succession), each bounded and once-guarded.
