# Gate 10 — Repeatable and economical

**Verdict: Partial (technical: repeatable by source; economic: not viable in the scored 365-day horizon).** Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | the nine perennial tools + `get_observation`/`get_field_status`; no harness-specific actions |
| Registration / availability predicate | registry lines 140–160 in `perennial-blocks.ts`; `M/A/E`/`*` phase availability; owner-hour, funds and once-only guards |
| Handler | `perennialBlockToolEntries` invoke handlers |
| Engine mutation | `establishBlock`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock` |
| Scheduler / Night caller | `structuresWearNight`; Night frost stamp; no scheduler job owns perennial care |
| Persisted state | all block/structure/lot/ledger stamps (Gate 5) |
| Observation / alert | `perennialBlockAlerts`, `perennialPaybackAlerts`, `perennialBlockView`, `get_perennial_status`, `get_perennial_profiles` |
| Recovery action | care/sale/removal chain (Gate 7) |
| Buyer / disposal gate | `sell_perennial_fruit`, `disposePerennialFruitLot`, refusal grades |
| Ledger / NAV settlement | `computeNav`, `forcedLiquidationNav` |
| Evidence | source-verified |

## Determinism and repeatability

- `perennialBlockFactor` uses `rngPhaseCoordinate(clock.yearIndex, 'night', 'perennial', field.id)` and `uniform(seed, 'agronomy.yield_noise', clock.day, phase, 0)`, so seeds `1`, `2`, `3` differ by at most ±0.03 in the factor (0.97–1.0 multiplier). The rest of the chain is integer-cent arithmetic and deterministic.
- `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1` (`perennial-blocks.ts:109`); `bearsWithinHorizon` compares `yearsToBearing <= 1`. The block view and status disclose that a grape block cannot bear inside the horizon.
- No code path throws for a well-formed chain: every mutation returns a `PerennialResult` with a `code`, and `assertCropAnimalCareState` validates a block's ids, day, load and history length. The type system and invariants give no harness-fault path; runtime fault-freedom was not probed.

## Multi-year reachability (source arithmetic, 40-acre F-001, `open_center`)

| Horizon | Age at end | Harvest possible? | Cash/NAV arithmetic |
|---|---|---|---|
| 365 days | 1 | no (`NOT_BEARING`) | establish 88,000,000¢; 12 wear events → salvage 82,720,000¢ if removed; prune 1,120,000¢ + thin 1,040,000¢; removal after a year loses 7,440,000¢ (we hold the block as a NAV asset at 94% resale) |
| 730 days | 2 | no (`NOT_BEARING`) | no lot; care costs + wear only |
| 1,095 days | 3 | yes (from day 731; `harvestBlock` at age 3) | minimal prudent plan: establish 88,000,000 + one dormant prune 1,120,000 = 89,120,000; harvest at factor 0.916 → 293,120 lb → US No.1 → 23,449,600¢; 36 wear events → salvage 72,160,000¢; net ≈ +6,490,000¢ before noise and thinning (skipping thinning carries no penalty, F3) |

- Payback from the published profile: `ceil(2,200,000 / 640,000) = 4` bearing years before care (`perennialBlockView.paybackYears`), and the engine discloses `paybackBeyondHorizon`.
- **Economic result in the scored horizon:** Not functional. A grape block cannot produce a grape lot in 365 days, and the capital exit at 94% resale plus a year of care loses ≈7.44M¢ on the 40-acre opening; even at 3 years the margin is thin and depends on selling the block.
- **Support cost is separate from viability:** the technical chain (tools, handlers, ledger, NAV) is complete; the economic chain is a disclosed multi-year capital allocation.

## Repeatability of a terminal state

- A 3-year run can reach a terminal state with: block established, one prune per season, one thin (optional), one harvest lot per bearing year, one sale, and optionally one removal. Each action is once-guarded (`prune` per season, `thin` per year, `harvest` per year, sale/disposal consumes the lot, removal removes the block), so a repeat or replayed call cannot double-post.
- Year-boundary and replay idempotency are **source-verified**; no 730-day or 1,095-day probe was executed.

## Gate verdict

- Repeatable and economical: **Partial** — deterministic and repeatable by source, technically complete, but economically not viable in the 365-day scored horizon (and only marginally positive at 3 years).

