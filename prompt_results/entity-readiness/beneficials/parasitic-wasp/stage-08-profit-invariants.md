# Stage 8 - Profit, invariants and repeatability

**Scenario:** seed `wasp-audit-2026`, standard ruleset, 40-acre corn on `F-001`, one wasp release (2,600¢/acre = 104,000¢) in the vegetative window, harvest and sale in the fall window, then a second season on the same ruleset. Not run.
**Verdict:** technical support pass with findings; **economic result: not viable** (source-derived).

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Cash posts once | pass | source-verified | `beneficials.ts` 185-197, 211-215; `invariants.ts#assertSummaryInvariants` 243-273 (ledger cash = finance cash) |
| Inventory lot consumed once | partial | source-verified | `consumeBeneficialLot` 220-229 decrements quantity only; the lot is not written down or removed (WSP-02) |
| NAV includes the release's effect | pass (via stand) | source-verified | `scoring.ts#collectRawSums` 771-779 (inventory at `valueCents`); `crop-valuation.ts#growingCropValueCents` 55 (`yieldPotential x cumulativeQuality`) |
| Invariants accept a release state | pass | source-verified | `invariants-extra.ts#assertCropAnimalCareState` 466-513; `assertHistoryAndGradedLots` 2318-2326; dispatcher asserts before commit (`dispatcher.ts` 1618-1640); `runTick` asserts after each tick (`tick.ts` 109-118) |
| Second season clears cap/suppression | pass | source-verified | `isActiveBeneficialRelease` 75-84 (year-scoped); active-only cap 148-154 |
| Second season works structurally | pass (not re-probed) | source-verified | no year-boundary removal of records; next release prunes them (200) |
| Repeatable fixed-seed 365-day run reaches terminal state | not established | runtime not re-probed | requires an authorized probe or test run |
| Release pays for itself | **fail** | source-derived arithmetic | see below |

## Source-derived economics

Corn publishes 220 bu/ac at 460¢/bu (`catalog/data/crops/corn.json` 59-68), pest sensitivity weight 0.15 (`phenology.ts#CROP_STRESS_WEIGHTS` 876-898), and a saturating grade channel (test weight 56/56, top-grade floor 56, derived `54 + 6q`; grade is US No. 1 for q >= 1/3). The wasp costs 2,600¢/acre, is active 25 days, targets one guild that is relevant only in emergence/vegetative, and has 0.4 efficacy.

- Per-day pest-quality uplift is at most `0.4 x (1 - q) <= 0.1`.
- Over a ~150-day stand the season mean gains at most `0.1 x 25/150 = 0.0167`; with the lowest admissible `q = 0.55`, cumulative quality rises at most `(0.5667/0.55)^0.15 = 1.0045` -> about 1 bu/ac -> about 460¢/acre against 2,600¢/acre.
- Even a whole-season release stack (six records, 15,600¢/acre) is bounded by `(0.65/0.55)^0.15 = 1.0254` -> about 5.6 bu/ac -> about 25,700¢/acre - about one release's price for six releases.
- The wasp is also dominated on its own target: the chemical corn_rootworm treatment profile is priced at the same 2,600¢/acre with 0.75 efficacy (`pests.ts` 349-350), before the wasp's 25-day delay and stage limit.
- These are bounds from source, not a simulated year; the seed's exact pressure and weather would only move the result inside the bound.

## Complete trace

| Layer | Observed | Exact source symbol | Evidence class |
|---|---|---|---|
| Tool/schema | release then harvest/sale tools | `src/farmbench/tools/registry/field-work.ts#release_beneficials` (1721-1799), `#harvest_field` (643-694) | source-verified |
| Registration/availability | release M/A/E; harvest phase `*` | `registry.ts#availableToolsForState` | source-verified |
| Handler | release -> quality -> harvest | `beneficials.ts` 129-217; `crop-completion-harvest.ts#applyHarvestCompletion` 589 | source-verified |
| Engine mutation | `cumulativeQuality` updates and harvest lot minting | `phenology.ts` 798-827; `crop-completion-harvest.ts` 676-679, 1407-1469 | source-verified |
| Scheduler/Night caller | agronomy every tick; harvest order completes via the scheduler | `tick.ts` 26-43; `scheduler/index.ts` | source-verified |
| Persisted state/invariants | stand history, harvest summary, inventory lot | `invariants.ts` 1089-1091; `harvest-summary.ts#assertHarvestSummaryState` | source-verified |
| Observation | `scout_field` expected loss, field status, harvest summary | `field-work.ts` 778-806; `observe-alerts.ts` 3900 | source-verified |
| Ledger/NAV settlement | release expense; harvest revenue; NAV buckets | `beneficials.ts` 185-215; `scoring.ts` 766-840 | source-verified |

## Findings touched

- **WSP-07 (Medium):** the lever is economically non-viable under source-derived bounds; the profit-opportunity catalogue still advertises "Release beneficial insects" with relevance 6 (`profit-opportunities.ts` 118-122, 885-889) and no expected-value warning.
- **WSP-01 (High):** the economic bound above assumes the factor is applied only to target-guild loss; because it is applied to aggregate quality (and the seedbank penalty), the realised "gain" can be larger but is not attributable to corn_rootworm suppression.
- **WSP-02 (High):** inventory and NAV bookkeeping for the input lot is incorrect after consumption.
- **WSP-05 (Medium):** second-season records are pruned and ids can repeat; a replay cannot join a release to its season.
- Technical result: supported - the loop is wired, persisted and invariant-checked - but not proven at runtime and not economically justified.
