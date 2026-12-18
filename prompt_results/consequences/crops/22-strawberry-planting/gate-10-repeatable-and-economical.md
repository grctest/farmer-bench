# Gate 10 — Repeatable and economical

**Verdict: PARTIAL (source-verified; no runtime replay).** The careful path
reaches a terminal second-season state without harness faults in source terms;
support cost (owner hours, paid care, ledger postings) is separable from economic
viability. The gate is not fully met because a normal refusal produces a harness
fault (F3), a refused lot can never repay establishment (F2), the thin is
economically dominant-negative (F4), and several required mechanics are unwired.

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | full perennial surface; `get_perennial_status`, `get_perennial_profiles`, `get_field_status`, `get_nav_breakdown` for repeats |
| Registration/availability predicate | `M/A/E` mutations; `*` reads; once-per-year/season engine guards; 12 h/day owner cap |
| Handler | registry wrappers; deterministic `uniform(seed, 'agronomy.yield_noise', ...)` with `rngPhaseCoordinate(year,'night','perennial',fieldId)` — same seed/clock → same factor (source-derived) |
| Engine mutation | second-season care stamps patch the same block; `age` increments; history trims to 4; structure wear continues on day %30 |
| Scheduler/Night caller | Night frost stamp, day-30 structure wear; second-season weather uses `realism_v1` where seams matter |
| Persisted state | care stamps, age, history, structure resale, provisional tags on each year's lot id `FRUIT-<fieldId>-<year>` |
| Observation/alert | per-year alerts; `perennialBlockView.nextHarvestYearIndex` and `bearsWithinHorizon`; payback alert |
| Recovery action | repeat prune/thin/harvest/sell in the next crop year; removal is terminal |
| Buyer/disposal gate | a `sample` lot from a neglected second season is refused and must be disposed; refusal code unregistered (F3) |
| Ledger/NAV settlement | one posting set per action per year; same-year harvest nullifies removal salvage |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS`, `#perennialBlockFactor`, `#harvestBlock`, `#recordBlockYield`, `#boundedYieldHistory`; `src/farmbench/core/rng.ts#uniform`, `#rngPhaseCoordinate`; `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`. |
| Evidence class | source-verified. |

## Second-season (day 730) source-derived expectations

- Age 2 → age term `0.25 + 2/1.5 = 1.583`, clamped to 1.2; a carefully pruned
  and thinned block yields ≈16,800 lb, ≈1,848,000¢ unhaircut, **924,000¢ after
  the haircut**. The haircut still applies to every strawberry harvest (F15).
- `yieldHistory` retains at most 4 real records; advisory and skipped entries
  are filtered from the biennial mean. A high year followed by a low year
  applies `×0.95` only when `last > mean` of real entries.
- Structure condition after 24 monthly wears ≈76 → resale ≈456,000¢ on a
  600,000¢ basis; `fullResaleValueCents` keeps NAV from double-counting wear.
- Same-year removal after harvest posts zero salvage, so the establishment basis
  is not refunded.
- No arbitrary reset: care stamps, age, history and provisional tags carry into
  year 2.

## Support cost vs economics (separate results)

**Support (technical) — Partially functional.** Operator hours for a full
establish→care→harvest→sell→remove cycle are 4+2+2+3+2 = 13 h, exceeding the
12 h/day cap, so the cycle cannot complete in one simulated day; this is a real,
enforced capacity consequence, not a harness fault. Storage and processing do not
accept the fruit lot; disposal is reached only via donation/processing/forced-sale
callers.

**Economics — Partially functional / conditional.** 1 acre, `open_center`:

| Scenario | After-haircut fruit cash | Care cost | Net vs 600,000¢ establishment |
|---|---|---|---|
| Prune + thin + harvest, US No. 1 | 706,090¢ | 30,000¢ | +76,090¢ before structure resale |
| Unpruned + thin, US No. 2 | ≈509,956¢ | 18,000¢ | −108,044¢ |
| Skip both prune and thin | ≈510,000¢ | 0¢ | −90,000¢ but **18,000¢ better than thinning** |
| Overload to 100 / frost → `sample` | 0¢ (refused) | care paid | lot inflates NAV until paid 2,500¢ disposal |

Fruit alone repays establishment only at US No. 1; the worn structure resale is
what keeps overall NAV from falling at lower grades. The 50% haircut is the
single largest economic drag and is register-derived, not caller-controlled.

## Why this is not "Fully functional"

- F3 turns a normal `sample` sale into a `HARNESS_ERROR` on a repeatable path.
- F2 scores an unsellable lot at positive NAV.
- F4 makes the advertised annual thin a pure cost.
- F17 blocks the advertised frost recovery after the season's prune.
- F1/F5/F6/F7/F8/F9/F10/F11 leave required consequence classes unwired,
  misrouted or mis-accounted (see `findings-and-fixes.md`).
- No runtime probe was authorized, so determinism and year-rollover claims are
  source-derived expectations, not observed replay output.

## Paired regressions

- **Positive (after fixes):** a careful two-season run (seed 1) produces year-1
  and year-2 haircut lots, one ledger set per action, no harness errors, and a
  terminal removed block with a field-history row; the same seed 2/3 repeats are
  expected to be byte-identical by the stateless RNG seam.
- **Negative:** a neglected second season produces a `sample` lot that is
  refused at every outlet and disposed for 2,500¢; a second harvest in the same
  year returns `ALREADY_HARVESTED`; a second removal returns `NO_PERENNIAL_BLOCK`;
  second-season payback alert must use the haircut-adjusted realizable value.
