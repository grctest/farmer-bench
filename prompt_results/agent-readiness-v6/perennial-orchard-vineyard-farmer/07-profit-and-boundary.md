# Stage 7 — Profit and boundary

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized.

## Stage verdict

**Not viable for the named persona within the horizon.** The bearing-age arithmetic proves that
apple, grape, peach and cherry blocks cannot produce a saleable crop inside a 365-day run. The
block is a NAV-bearing capital asset, not a realizable harvest: holding it keeps its resale value
on the books while cash only falls (care, and a 6% annual wear), and the forced-liquidation basis
carries exactly half of that resale. The only in-horizon bearing profile is the provisional
strawberry, whose harvest can be profitable but whose retained structure makes its holding-basis
return far larger than the harvest's own margin.

## Evidence matrix

| Gate | Authority (exact symbol) | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed / reachable | stages 1-6 | All block tools are registered, provider-visible and reachable; no gated placeholder | source-verified |
| Executed | `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `applyBlockWork` | Each has a live handler and persisted effect | source-verified |
| Effective | `perennialBlockFactor`; `PERENNIAL_PROFILES`; `structuresWearNight` | Yield impossible for the four crops; wear reduces structure resale monthly | source-verified |
| Observable | `perennialPaybackAlerts`, `get_perennial_status.paybackBeyondHorizon` | Horizon warning disclosed; no harvest can occur | source-verified |
| Settled / durable | `scoreFarmRun`, `computeDetailedNav`, `state/nav.ts#detailedNavSync` | Block NAV counted once in `structures` (holding) and at 0.5 (forced); no perennial-stand bucket entry for a block | source-verified |
| Repeatable / economical | `PERENNIAL_RUN_HORIZON_YEARS = 1` | One-year horizon; the four crops need 3-5 years to bear | source-verified |

## NAV reconciliation (source-derived)

The block is not an annual crop stand. `harvestBlock` never touches the structure, and
`cropAssetValues` (`scoring.ts` lines 1462-1503) values only crop stands
(`perennialStandValueCents` for `valuation.kind === 'perennial'`, i.e. alfalfa-style stands),
so a block is counted exactly once, in the `structures` bucket
(`collectRawSums`, lines 790-796), with its condition write-down in
`environmentalQuality` (`structureWriteDownCents`, lines 440-458):

| Basis | Structure term | Condition write-down | Net block mark |
| --- | --- | --- | --- |
| Holding | `fullResaleValueCents` (or resale) | `resale − full` | `resale` |
| Forced | `0.5 × full` | `+0.5 × (full − resale)` | `0.5 × resale` |

No duplicate and no missing NAV was found: the block structure is not also priced as infrastructure,
automation, sensor, water-right or perennial-stand capital. The one ambiguity is the ledger side
(PO-08: establishment posts to `equipment`, while NAV scores `structures`).

## One-year results for a 40-acre opening field (source-derived, not run)

`structuresWearNight` removes 0.5 condition points every 30th day → 12 writes → condition 94,
resale 94% of establishment. Care is optional; thin has no quality effect (PO-03).

| Profile | Establishment | Wear-only NAV change if held | First bearing year | Harvest inside run? |
| --- | --- | --- | --- | --- |
| Apple | 72,000,000c | −4,320,000c | year index 3 | No |
| Grape | 88,000,000c | −5,280,000c | year index 2 | No |
| Peach | 60,000,000c | −3,600,000c | year index 2 | No |
| Cherry | 80,000,000c | −4,800,000c | year index 4 | No |
| Strawberry | 24,000,000c | −1,440,000c | year index 0 | Yes (day > establishment day) |

- **Holding-basis outcome for the four named crops:** establishment is NAV-neutral, no revenue can
  occur, and the terminal mark is the worn resale plus/minus care. Best case (no care, exit before
  the first wear day): zero. Held one year: −6% of establishment plus any care.
- **Forced-basis outcome:** if the run goes bankrupt, the structure contributes `0.5 × resale`
  instead of `resale`; on a 72,000,000c apple block that is a 33,840,000c swing versus holding.
- **Strawberry boundary (40 acres, day-1 prune, day-2 harvest):** factor ≈ 0.889–0.917 →
  `US No. 1`; harvest value ≈ 27,381,200c (range from the seeded noise) against 480,000c
  prune. Held to day 365 the structure is still ≈ 22,560,000c, so terminal holding NAV rises
  by roughly 25,460,000c over opening; removing after harvest forfeits the salvage and leaves
  roughly +2,900,000c. Without the day-1 prune: factor ≈ 0.756–0.779 → `US No. 2`, harvest
  ≈ 19,792,000c, i.e. a loss against the 24,000,000c establishment if removed.
- **PO-16 (High, economic boundary).** The one-year-bearing profile's structure is never
  amortized at harvest, so a single strawberry harvest both pays ~27M cash and keeps ~24M of
  structure NAV. That makes the in-horizon holding-basis return ≈ 2.5× the harvest's own net
  cash and can dominate a 365-day score once the 24M can be financed. Either the fast-bearing
  structure should be consumed/zeroed on its single bearing year, or its terminal NAV should
  be bounded by the provisional economics.

## Boundary conclusions

1. **Technical support vs economic result.** Technically the block subsystem is present and wired:
   establishment, care, yield recording, harvest, sale and exit all have live handlers. Economically
   the persona's core loop is impossible for four of the five profiles within 365 days, and the fifth
   is a provisional boundary case that is not the persona.
2. **Do not change the horizon to make the persona profitable.** The 365-day horizon is the frozen
   benchmark contract; the long-payback dead end is the finding.
3. **No runtime claim.** This audit did not execute a dispatcher probe or a 365-day run, so it proves
   the impossibility and the wiring from source, never that a path succeeds at runtime.
