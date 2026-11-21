# Stage 7 — Profit (365-day, fixed seed)

**Question:** Does a fixed-seed 365-day pond-only cycle produce a positive result after build and fingerling costs, or is it a dead end?

**Answer (v2):** It is still a **dead end**, and the measured loss is unchanged from v1. The enterprise has a structurally negative unit margin and a punitive capital mark, and the pond-only farm cannot cover the benchmark's fixed overhead. No remediation pass added a pond reference driver or calibrated the economics.

## Intended behavior (cite lat.md)

`README.md` states that FarmBench is not yet a proven-profitable benchmark and that the shipped crop-and-layer script is not reliably profitable across fixed seeds; `docs/reference/scripted-year-baseline.json` is reproducibility evidence, not a profitability claim. `lat.md/validity-evidence.md#Baselines` records that no profitability floor is enforced because shipped economics do not clear one. `lat.md/scoring.md#NAV and outcomes` defines `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]` and the dual-basis NAV that decides profit. The pond is presented (`lat.md/livestock-systems.md#Routine procedures`) as a bounded this-year cycle with provisional prices — a natural candidate for a self-contained profitable strategy.

## Probe setup (v2)

- Engine entry: `[[src/farmbench/engine/facade.ts#createRun]]` with `seed: '1'`.
- All mutations through `[[src/farmbench/runner/dispatcher.ts#invokeTool]]` on a `[[src/farmbench/runner/dispatcher.ts#createSession]]`: `build_fish_pond {acres:1}` → `stock_fish_pond {pondId:'POND-0-1', fingerlings:100}` → public `end_phase {wake_in_days:…}`/`end_day` to absolute day 125 → `harvest_fish_pond` → `sell_fish {quantityLb:150}` → advance to absolute day 365.
- Scored with `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]` (`'completed'` outcome); no model provider invoked; `harnessErrors` was empty.

## Result (v2, re-measured)

| Metric | Value |
|---|---|
| Opening NAV (holding) | 27,486,000¢ |
| Cash after build | 9,600,000¢ (from 10,000,000¢) |
| NAV after build | 27,286,000¢ (−200,000¢) |
| Cash after stocking 100 fingerlings | 9,570,000¢ (−30,000¢) |
| Harvest lot | 150 lb, value 27,000¢ |
| Cash after sale | +27,000¢ |
| Terminal NAV (absolute day 365) | 21,866,864¢ |
| **Profit** | **−5,619,136¢ (−$56,191.36)** |
| `profitable` | `false` |
| No-op control, same seed | −5,406,308¢ |
| Harness errors | 0 |

The pond-specific delta versus the no-op control is roughly **−212,828¢** (about −$2.1k), decomposing approximately as:

- −200,000¢ — one-time 50% haircut on the $4,000 pond structure (`POND_CAPITAL_CENTS_PER_ACRE = 400_000`, `resaleValueCents = capital × 0.5` in `[[src/farmbench/engine/animal-enterprises.ts#buildFishPond]]` `src/farmbench/engine/animal-enterprises.ts:194`, valued at `[[src/farmbench/engine/scoring.ts#collectRawSums]]` `:115-116`).
- −3,000¢ — 100 fingerlings × (300¢ cost − 270¢ revenue) = −30¢ each (Stages 3 and 6).
- Small offsetting tax/interest effects account for the remainder.

The remaining ~−$54k is the benchmark's fixed household/obligation draw over 365 days with essentially no revenue — a problem every pond-only run inherits because the pond cannot generate meaningful income. A two-cycle variant measured −5,622,136¢ (the small difference reflects a second stocking cost and an unsold lot), confirming no parameter choice in the current loop changes the conclusion.

## Why no parameter choice fixes it

1. **Per-fingerling margin is negative by construction.** `FISH_CENTS_PER_LB (180) × FISH_LB_PER_FINGERLING (1.5) = 270` is strictly less than `FINGERLING_COST_CENTS (200) + FISH_FEED_CENTS_PER_FINGERLING (100) = 300` (`src/farmbench/engine/animal-enterprises.ts:18-23`). Stocking more fish strictly increases the loss.
2. **The capital mark is a fixed score penalty.** The structure is worth only 50% of what it costs from the moment of purchase (`src/farmbench/engine/animal-enterprises.ts:194`), with no revenue stream that amortizes it within a year.
3. **Yield is unresponsive to skill or investment.** No amount of water, feed, power, season timing, or care changes `1.5 lb/fingerling` (Stages 4–5).
4. **The enterprise is disconnected from revenue channels.** No buyer competition, premium, season price, or shock exposure exists for fish (Stage 6).
5. **Fixed overhead dominates a small enterprise.** Even after correcting the unit margin, a single 1-acre pond generating a few hundred dollars cannot offset the ~$54k/year fixed drain.

## What works at the scoring layer

- `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]` does include pond structures (via `state.structures[].resaleValueCents`) and fish inventory (via `state.inventory[].valueCents`), so the enterprise is not invisible to NAV.
- Ledger postings from build/stock/sale are balanced and feed `finance.cashCents`, satisfying `lat.md/finance.md#Ledger` and `lat.md/invariants.md#Invariant hub`.
- Bankruptcy/outcome handling is unaffected: the run completed normally with **0 harness faults** across the full 365-day advance.

## Exact fixes (to make the persona viable)

- Reprice the enterprise so a this-year cycle has a positive gross margin: raise `FISH_CENTS_PER_LB` to at least 200¢/lb (210–240¢ for a real buffer), or reduce `FINGERLING_COST_CENTS`/`FISH_FEED_CENTS_PER_FINGERLING`, or raise `FISH_LB_PER_FINGERLING`. Add a `POND_GROSS_MARGIN_CENTS_PER_FINGERLING > 0` assertion in `tests/unit/engine/crop-animal-expansion.test.ts`.
- Book pond capital at cost for holding NAV (keep the 0.5 haircut only under forced liquidation), or add a subsidy/revenue stream that amortizes capital within the horizon.
- Add a deterministic `scripted_fish_year` driver alongside `[[src/farmbench/runner/scripted.ts#runScriptedFarmYear]]` and publish a fixed-seed baseline comparable to `docs/reference/scripted-year-baseline.json`, so agentic readiness can be measured rather than inferred.
- Decide explicitly whether a pond-only farm is intended to clear fixed overhead. If not, document it as a bounded side-enterprise and scope the readiness gate accordingly; if yes, scale pond revenue or reduce fixed charges for the narrow scenario.
- Add a regression test that a full 365-day pond cycle is profitable on a fixed seed once the economics are corrected.

**Severity:** Critical — the strategy is unplayable as a profitable benchmark persona, and none of the seven remediation passes addressed it. See [findings-and-fixes.md](findings-and-fixes.md) F1, F8, N1.
