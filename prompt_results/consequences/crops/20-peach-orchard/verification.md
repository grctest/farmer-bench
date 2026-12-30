# Verification — peach orchard block

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. **No runtime probe was run; no tests, lint, typecheck, `lat check`, full checks or providers were executed.** Every claim in this report is `source-verified` unless it is explicitly marked `historical` (prior report only).

## Execution limits

- The prompt's optional fixed-seed public-dispatcher probe was **not authorized** in this turn, so **no** call/hash is recorded here.
- Runtime behavior is **not re-probed** and no statement in this report should be read as runtime success.
- Prior `prompt_results/` were read for historical context only; the current source was read first.

## Documents read

- `lat.md/` non-test Markdown reviewed for peach/perennial content: `lat.md/crops.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/specs`-equivalent (`land-water.md`, `crop-operations.md`, `state-model.md`, `design-decisions.md`, `environmental-systems.md`, `flowers.md`, `web-client.md`), plus root `README.md` and `CHANGELOG.md`.
- Source read first: `src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/tools/registry/perennial-blocks.ts`, `src/farmbench/catalog/schemas.ts`, then `ledger.ts`, `scoring.ts`, `observe.ts`/`observe-views.ts`/`observe-alerts.ts`, `water-rights.ts`, `water-operations.ts`, `weather.ts`, `crop-quality.ts`, `food-safety.ts`, `lender.ts`, `machinery.ts`, `finance/structure-wear-night.ts`, `agronomy.ts`, `market-sale-paths.ts`, and the donation/processing/market channel handlers.

## Source symbol anchors (current tree)

| Anchor | File present | Symbol present | Caller(s) in `src/` | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` | yes | yes | 30 | 30 |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | 24 | 24 |
| `src/farmbench/engine/perennial-blocks.ts#establishBlock` | yes | yes | registry + engine | 3 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | many | 517 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | scoring/runner | 45 |
| `src/farmbench/engine/perennial-blocks.ts#pruneBlock` | yes | yes | registry | 5 |
| `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` | yes | yes | `registry.ts:160` | 3 |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | `harvestBlock`, `perennialQualityFactorForField`, `agronomy.ts` | 10 |
| `src/farmbench/core/rng.ts#rngPhaseCoordinate` | yes | yes | many | 106 |
| `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` | yes | yes | registry | 3 |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | many | 19 |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` | yes | yes | `observability.ts`, `observe-alerts.ts` | 6 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | runner/observation | 43 |
| `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` | yes | yes | weather/water | 12 |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | `harvest_perennial_block` | 3 |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | `orchardReplantSuccessorPressure` | 9 |

## Zero-caller / live-caller audit (per prompt §1 item 3)

Occurrences are whole-identifier matches across `src/`; a count of **1** means the symbol exists only at its own declaration and has no live caller.

| Symbol | Count in `src/` | Live caller? | Consequence |
|---|---|---|---|
| `recordBlockSkippedYear` | **1** | **no** | A skipped bearing year writes no marker until a later harvest calls `backfillSkippedYears` (F2) |
| `recordBlockDiseasePressure` | **1** | **no** | In-season disease pressure cannot accrue through any public path; replant succession only carries seeded disease (F5) |
| `frostHardinessIsProvisional` | **1** | **no** | Provisional frost hardiness is never disclosed on a block (F11) |
| `perennialBlockAlerts` | 5 | yes (`observe-views.ts:7612`, tool count) | live |
| `perennialBlockView` | 6 | yes | live |
| `perennialQualityFactorForField` | 3 | yes (`observability.ts:615`) | live |
| `blockWinterInjuryPctForCold` | 2 | yes (`winterInjuryStampedField`) | live |
| `recordBlockWinterInjury` | 4 | yes (`winterInjuryStampedField`) | live |
| `orchardReplantSuccessorPressure` | 3 | yes (`establishBlock`) | live |
| `perennialBlockRemovalPreview` | 2 | yes (`perennialBlockView`, `removeBlock`) | live |
| `disposePerennialFruitLot` | 7 | yes (sale refusal outlets) | live |
| `FRUIT_DISPOSAL_COST_CENTS` | 3 | yes | live |

## Source-derived arithmetic spot checks

| Check | Derivation | Result |
|---|---|---|
| Peach profile | `PERENNIAL_PROFILES.peach` (`perennial-blocks.ts:145`) | chill 800, dormancy 350–60, thin 90–150, bearing 3, biennial 0.12, target 60, establish 1,500,000, prune 22,000, thin 30,000, yield 15,000, price 50 |
| Age-3 base factor | `0.25 + 3 / (3 × 1.5)` | 0.91667 |
| Age-3 full-care factor (noise 0.97) | `0.91667 × 0.97` | 0.889 → US No.1 |
| Age-3 unpruned factor (noise 0.97) | `0.91667 × 0.85 × 0.97` | 0.756 → US No.2 |
| Load-80 overload penalty | `1 − min(0.25, (80−60)×0.005)` | 0.90 |
| Load-100 overload penalty | `1 − min(0.25, (100−60)×0.005)` | 0.75 |
| Biennial term | `last > mean` (non-advisory, non-skipped, length ≥ 2) | `× (1 − 0.12) = 0.88` |
| Clamp | `round(max(0.6, min(1.2, factor)) × 1000)/1000` | 0.6–1.2 |
| Establishment 1 ac open_center | `round(1 × 1,500,000 × 1)` | 1,500,000¢ |
| Payback | `ceil(1,500,000 / (15,000 × 50))` | 2 years; horizon 1 → `paybackBeyondHorizon: true` |
| First bearing (day-1 establishment) | `yearIndex 2`, day 731 | 365-day and 730-day runs cannot harvest |
| Salvage after 36 wear events | condition 100 − 18 = 82; `round(1,500,000 × 0.82)` | 1,230,000¢ |
| Disposal cost | `FRUIT_DISPOSAL_COST_CENTS` | 2,500¢ |
| Owner hours | `PERENNIAL_OWNER_HOURS` | establish 4 / prune 2 / thin 2 / harvest 3 / remove 2; cap 12/day |
| Hour cap failure | `workedHoursToday + hours > 12` | `OWNER_HOURS_EXCEEDED`, no state change |

## Replay and year-boundary assertions (source-derived, not executed)

1. **Prune season wrap** — `careSeasonStartYear(day, 350, 60, yearIndex)` returns `yearIndex` for `day ≥ 350` and `yearIndex − 1` for `day < 350`; `lastPruneSeasonStartYear` therefore blocks day 10 of year 1 after a day-355 year-0 prune and opens again on day 350 of year 1.
2. **Thin rollover** — `lastThinYearIndex !== yearIndex` → `thinDue` and `perennial:thin:<fieldId>` reappear on day 1 of the next crop year.
3. **History bound** — `MAX_BLOCK_YIELD_HISTORY = 4`; `backfillSkippedYears` uses `boundedYieldHistory` (drops skipped before real rows); `recordBlockYield` uses raw `.slice(-4)` (F4 risk).
4. **Harvest guard** — `FieldState.lastPerennialHarvestYearIndex` survives block removal/re-establishment; a second harvest in the same crop year returns `ALREADY_HARVESTED`.
5. **Removal guard** — `FieldState.lastPerennialRemovalYearIndex` blocks same-year re-establishment.
6. **Frost stamp** — `lastFrostInjuryYearIndex === clock.yearIndex` prevents a second stamp; a paid prune writes `frostInjuryPct: 0` and the new year index.
7. **Structure wear** — `structuresWearNight` only runs on `day % 30 === 0`, so condition is unchanged at day 1/365 rollover unless a 30th day fell.
8. **Day 365/730** — no code resets block age, stamps, history or condition at a year boundary; the block record and structure are plain persisted state.

## Prior-audit anchor check

The prior stub reported 16/16 anchors resolving. This pass re-checked the anchors plus the additional symbols the prompt names (`PERENNIAL_OWNER_HOURS`, `perennialCapacityGate`, `chargePerennialHours`, `careWindowData`, `inWindow`, `applyBlockWork`, `lienSaleGuard`, `FRUIT_REFUSED_GRADES`, `FRUIT_DISPOSAL_COST_CENTS`, `MAX_BLOCK_YIELD_HISTORY`, `perennialBlockRemovalPreview`, `blockWinterInjuryPctForCold`, `winterInjuryStampedField`) and all resolve. Zero-caller findings are recorded above.

## Explicit non-re-probed statement

No dispatcher probe, fixed-seed simulation, unit test, invariant check, typecheck, lint or provider call was run in this audit. All behavioural statements are source-derived and carry the evidence class `source-verified`. Runtime success, exact generated numbers for a given seed, and persistence across a real snapshot replay remain unverified.
