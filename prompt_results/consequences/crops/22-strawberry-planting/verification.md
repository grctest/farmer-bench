# Verification — strawberry planting block (`22-`)

## 1. Authorized probe evidence: NONE

**Runtime behavior was not re-probed.** No fixed-seed public-dispatcher probe
was authorized by the operator. No `bun test`, `npm test`, test harness, lint,
typecheck, `lat check`, full check, CI check or live model provider was invoked;
no seed-1/2/3 dispatcher call, state hash, NAV readout or replay artifact was
produced. Every claim in this folder is **source-verified**, **committed-artifact**
or **historical**, and is labelled as such in the parent document. No claim is
labelled **runtime-probed**.

Seeds 1, 2 and 3 and the `realism_v1` variant are recorded in the run identity
of `README.md` as the intended comparison setup; they were not executed. Where
seeded arithmetic is shown, it is derived from `uniform(seed, 'agronomy.yield_noise',
day, rngPhaseCoordinate(year,'night','perennial',fieldId), 0)` and the published
0.97–1.00 multiplier band, not from observed draws.

## 2. Evidence-contract files read (source-first)

Read directly in the current working tree before consulting `prompt_results/`:

- `src/farmbench/engine/perennial-blocks.ts` (full, 1,785 lines),
  `src/farmbench/tools/registry/perennial-blocks.ts` (full, 707 lines),
  `src/farmbench/catalog/schemas.ts` (`CROP_IDS`), `src/farmbench/catalog/source-register.ts`
  (row `perennial-fast-bearing-yield-price`, `tolerancePct: 50`).
- Caller/verification reads: `src/farmbench/engine/agronomy.ts` (Night stamp ~1370
  and field carry ~2082), `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/scoring.ts#collectRawSums/#structureNavBasisCents/#computeNav/
  #forcedLiquidationNav/#FORCED_LIQUIDATION_HAIRCUTS`, `src/farmbench/core/rng.ts#uniform/
  #rngPhaseCoordinate`, `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-views.ts` (~5049), `src/farmbench/engine/observe-alerts.ts#
  perennialPaybackAlerts`, `src/farmbench/engine/water-rights.ts` (hardiness re-export and
  provisional id list), `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C`,
  `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`,
  `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS/#rotationPathogenPressure/
  #perennialBlockHealthFactor`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`,
  `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`, `src/farmbench/engine/lender.ts#
  lienSaleGuard/#lienSaleStatusForLot`, `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`,
  `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`,
  `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS`, `src/farmbench/engine/scenario.ts`
  (wellbeing seam), `src/farmbench/tools/tool-codes.ts`, `src/farmbench/runner/dispatcher.ts`
  (~725 and ~1575), `src/farmbench/tools/registry/market-sale-redirect.ts`,
  `src/farmbench/tools/registry/markets.ts` (~976), `src/farmbench/tools/registry/work-order-planting.ts`
  (~724), and the community / value-added-processing / market-channels disposal callers.
- Required docs: `README.md`, `CHANGELOG.md`, and the root `lat.md/*.md` set used as
  the implementation map (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
  `crops.md`, `scoring.md`, `finance-night.md`, `state-seams.md`, `weather.md`,
  `invariants.md`, `design-decisions.md`, plus the remaining root-level files by
  targeted search). No `lat.md/tests/**` or `lat.md/.cache/**` content was used.
- Historical leads only: `prompt_results/consequences/crops/strawberry-planting/**`
  and `prompt_results/entity-readiness/perennial/strawberry-planting/**`.

## 3. Source-derived checks (static; each passed as stated)

| Check | Result | Evidence |
|---|---|---|
| `strawberry` in `PERENNIAL_PROFILES`; absent from `CROP_IDS` | pass | source-verified `perennial-blocks.ts#PERENNIAL_PROFILES`, `schemas.ts#CROP_IDS` |
| Profile facts exactly as specified (label, 400 chill, 340–60 wrap, 90–150, age 1, 0.05, 75, 600k/12k/18k, 14,000 @ 110) | pass | source-verified `PERENNIAL_PROFILES.strawberry` |
| No fake acceleration of other profiles | pass | `bearingAgeYears` unchanged for apple/grape/peach/cherry; provisional branch keyed on `cropId === 'strawberry'` |
| Wrap windows handled by `inWindow` / `careSeasonStartYear` | pass | source-verified helpers |
| Care once-per-season / once-per-year guards | pass | `lastPruneSeasonStartYear`, `lastThinYearIndex`, field-level `lastPerennialHarvestYearIndex` |
| Advisory records cannot fake history or grade | pass | `recordBlockYield` dedups by year+kind; biennial filters `advisory !== true && skipped !== true` |
| Haircut from register tolerance, not caller | pass | `findSource(SOURCE_REGISTER, 'perennial-fast-bearing-yield-price').tolerancePct = 50`; fallback constant also 50 |
| No sale tool reads a caller price; sale uses `lot.valueCents` | pass | `sell_perennial_fruit` handler and `sellPerennialFruitLot` |
| Lot carries constant id and provisional fields through sale | pass | `harvestBlock` lot fields re-emitted by `sellPerennialFruitLot` |
| Ledger postings balanced and cash recomputed | pass | `postLedgerEntry` balance check; `accountBalanceCents` after each posting |
| Duplicate-call guards at each action | pass | state guards listed in `gate-09-settled-and-durable.md` |
| Structure NAV tracks worn resale without double count | pass | `structureNavBasisCents` uses `fullResaleValueCents`; `structureWriteDownCents = resale − full` |
| `perennialBlockAlerts` reach `buildObservation` | pass | `observe-views.ts` ~5049 spreads both perennial alert families |
| Owner-hour cap enforced at standard opening | pass | wellbeing seam at `scenario.ts` ~802; cap 12 from `catalog/data/labour/labour.json` |
| In-season disease / stand-loss writer exists | **fail** → F1 | `recordBlockDiseasePressure` definition-only; no `standLossPct` |
| Frost-harvest gate wired to `harvest_perennial_block` | **fail** → F5 | no caller of `frostHarvestGateForField` in the perennial tool |
| Immediate skipped-year marker at year close | **fail** → F6 | `recordBlockSkippedYear` definition-only |
| Maturity window beyond establishment day | **fail** → F7 | `harvestBlock` age/same-day checks only |
| Pre-commitment haircut disclosure | **fail** → F8 | `get_perennial_profiles` shows unhaircut realizable only |
| `sell_product` names the settling perennial outlet | **fail** → F9 | `cropSaleRedirectFor` has no perennial branch |
| Stranded `equipment` balance cleared at removal | **fail** → F10 | `removeBlock` credits salvage only |
| Lien guard inside `disposePerennialFruitLot` | **fail** → F11 | no `lienSaleGuard` call in the helper |
| Cold-chain seam for fruit lots | **fail (by design)** → F16 | `FRUIT_INSTANT_SALE_BASIS`, no holding seam |
| Refusal codes registered at dispatcher | **fail** → F3 | absent from `tool-codes.ts`; `HARNESS_ERROR` branch at `dispatcher.ts` ~1575 |
| Refused `sample` lot excluded from NAV | **fail** → F2 | `collectRawSums` sums all `lot.valueCents` |
| Frost injury recoverable after the season's prune | **fail** → F17 | prune guard blocks the advertised recovery |
| Thin produces a real load benefit | **fail** → F4 | load seeded at target; no fruit-set escalation |
| No establishment/plant-order race | **fail** → F12 | `establishBlock` ignores pending orders and zones |
| Care-window next-open metadata consistent | **fail** → F14 | `nextWindowOpen` always `startDay`; `careWindowData` drops year |
| Haircut scoped / documented | **fail** → F15 | applied every season; limitation text silent on scope |
| `chillHours` consumed | **fail** → F13 | no reader |

## 4. Replay and year-boundary assertions (source-derived, not executed)

- Day 365 / 730: care stamps (`lastPruneYearIndex`, `lastPruneDay`,
  `lastPruneSeasonStartYear`, `lastThinYearIndex`, `lastThinDay`), `cropLoadPct`,
  `yieldHistory` (≤4), block age, `frostInjuryPct`/`lastFrostInjuryYearIndex`,
  `diseasePressurePct`, structure condition/resale, lot provisional tags and
  unharvested status are persisted fields with no reset code path.
- Wraparound: `careSeasonStartYear(day=355, start=340, end=60, year=0) = 0` and
  `careSeasonStartYear(day=10, ..., year=1) = 0`, so the two prunes collide and
  the second is refused. A later harvest in the same season sees no ×0.85.
- Once-only: a second `establishBlock`, prune in the same season, thin in the
  same year, harvest in the same field-year, sale of a consumed lot, or removal
  of a removed block all return their refusal code with no state mutation.
- Provisional: `valueCents = max(1, round(unhaircut × 0.5))` at every strawberry
  harvest; the constant id and haircut fields survive harvest → sale → rollover;
  no tool accepts an unhaircut price.
- Structure: day-30 wear writes `fullResaleValueCents` once and recomputes
  resale from that basis; NAV = basis + (resale − basis) = resale, so wear is
  counted once.

These are assertions derived from current source, **not** observed replay
output. No golden hash, state hash or NAV artifact was regenerated or compared.

## 5. Discrepancies between committed artifacts and source

| `lat.md` claim | Current source |
|---|---|
| `crops.md`: "skipped years persist via `recordBlockSkippedYear`" | helper has no caller; markers are backfilled only inside a later `harvestBlock` (F6) |
| `crops.md`: "recordBlockDiseasePressure persists block disease pressure" | helper has no production caller; no in-season disease writer (F1) |
| `crops.md`: `frostHarvestGateForField` "falls back to the perennial block's crop id" | true of the helper, but no harvest-tool caller (F5) |
| `crops.md`: fruit lots settle under "cooler gates" | fruit lots are instant-sale by design with no cooler seam (F16) |
| `CHANGELOG.md` Unreleased: "every emitted handler code is registered and domain refusals are classified" | the three fruit refusal literals are absent from `tool-codes.ts` (F3) |

## 6. Overall verification verdict

**Partially functional — source-verified, not runtime-probed.** The core
multi-year asset, care, harvest, provisional valuation, sale and removal chains
are implemented and bounded. 17 findings remain (0 Critical / 4 High / 9 Medium /
4 Low), of which the four High findings are the ones that most directly break
the consequence contract's refusal, NAV, recovery and required-consequence
guarantees.
