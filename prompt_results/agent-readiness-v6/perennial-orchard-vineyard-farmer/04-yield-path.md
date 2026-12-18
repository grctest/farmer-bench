# Stage 4 — Yield path

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized.

## Stage verdict

**Not functional for the named persona crops (structural dead end).** `harvest_perennial_block`
is registered, reachable and executes for a bearing block, but for apple, grape, peach and
cherry the bearing gate cannot open inside a 365-day run: a block is at most one year old
inside the horizon and the bearing ages are 4/3/3/5. Only the provisional strawberry
profile (bearing age 1) can produce a lot in-horizon. `record_block_yield` is advisory-only
and cannot create economic value. **F17-01 remains open (High).** **F17-02 is re-verified as
resolved.**

## Evidence matrix

| Gate | Authority (exact symbol) | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `registry/perennial-blocks.ts#perennialBlockToolEntries` lines 358-504 | `harvest_perennial_block` (150.5) and `record_block_yield` (150.6), `M/A/E`, one registration each; harvest schema generated with `fieldId`/`field_id`; record schema requires field only | source-verified |
| Reachable | `harvestBlock` lines 962-1118 | Guard order: block exists → field harvest stamp → age/bearing → establishment day → real history for the year → duplicate lot id | source-verified |
| Executed | tool invoke → `harvestBlock` | Mints the fruit lot, writes the annual history entry, stamps the field harvest year | source-verified |
| Effective | `perennialBlockFactor`; `PERENNIAL_PROFILES.bearingAgeYears` | Yield and grade scale with care, load, frost, disease, biennial history and seeded noise | source-verified |
| Observable / recoverable | Refusal codes `NOT_BEARING`, `ALREADY_HARVESTED`, `PRECONDITION_FAILED` (duplicate lot) | Specific refusals; `perennialBlockAlerts` raises an unharvested-year alert after the thin window | source-verified |
| Settled / durable | Fruit lot in `state.inventory`; `lastPerennialHarvestYearIndex`; `yieldHistory` | Lot id `FRUIT-<fieldId>-<yearIndex>`; history capped at 4 | source-verified |
| Repeatable | field-level once-per-year guard | One real harvest per field per crop year, independent of block instance | source-verified |

## F17-01 arithmetic (source-derived impossibility)

- `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365) = 1`
  (`engine/perennial-blocks.ts` line 110; `DAYS_PER_CROP_YEAR = 365`).
- `harvestBlock` computes `age = clock.yearIndex − block.establishedYearIndex + 1` and
  refuses `age < profile.bearingAgeYears` (lines 980-981).
- A block can only be established inside the run, so `establishedYearIndex ≥ 0`. The run
  covers `yearIndex = 0` only (365 days starting at day 1 of year 0). Therefore
  `age ≤ 1` for the whole run.
- Bearing ages: apple 4, grape 3, peach 3, cherry 5 (`PERENNIAL_PROFILES`, lines 113-199).
  First bearing year index is `bearingAgeYears − 1` = 3 / 2 / 2 / 4, all beyond the run.
- Consequence: `harvest_perennial_block` always returns `NOT_BEARING` for the persona's
  crops; no fruit lot is ever minted; `sell_perennial_fruit` has nothing to sell. The code
  comment on the strawberry profile states the same conclusion
  ("the audit horizon cannot repay apple, grape, peach or cherry establishment", lines
  178-182).
- Even at first bearing, one year's gross is below establishment cost: apple
  20,000 lb/ac × 45 c/lb = 900,000 c/ac against 1,800,000 c/ac establishment (grape
  640,000 vs 2,200,000; peach 750,000 vs 1,500,000; cherry 900,000 vs 2,000,000). The
  status tool's `realizableValueMinusEstablishmentCostCents` is negative for all four and
  sets `paybackBeyondHorizon`.

## F17-02 re-verification (resolved)

- `record_block_yield` now validates `yieldScore` as finite and 0..1 and returns
  `PRECONDITION_FAILED` with a reason otherwise (`registry/perennial-blocks.ts` lines
  474-501).
- The public tool always calls `recordBlockYield(..., advisory = true)`. Advisory entries
  are excluded from the biennial mean (`perennialBlockFactor` lines 1497-1499) and never
  consume the year's real harvest record (`harvestBlock` lines 988-999).
- The engine clamps scores and caps history at `MAX_BLOCK_YIELD_HISTORY = 4` (line 261).
  No caller-entered yield can mint value: only `harvestBlock` mints the lot, and it writes
  the quality factor itself after computing value.

## Trace

1. **Public tools and schemas.** `harvest_perennial_block`: no hand-written schema;
   generated from `fallbackArgKeysFor` (`action`, field aliases and the shared migration
   vocabulary) plus `REQUIRED_TOOL_ARGS[['fieldId','field_id']]` (registry.ts line 595)
   and the `dry_run` injection for `field_work`. `record_block_yield`: property table with
   `fieldId`/`field_id`/`yieldScore`/`dry_run`; required alternatives cover the field only.
2. **Registration / availability.** Unique entries; no `available` predicate; phase
   `M/A/E`; no domain prerequisite.
3. **Handler.** Harvest passes the session seed into `harvestBlock`; a `DUPLICATE_LOT`
   engine code is mapped to `PRECONDITION_FAILED` with `reason: 'DUPLICATE_LOT'`.
4. **Engine mutation (`harvestBlock`).**
   - Guards in order: `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`,
     `ALREADY_HARVESTED` (field stamp), `NOT_BEARING` (age; establishment day),
     `ALREADY_HARVESTED` (real history entry), `DUPLICATE_LOT` (inventory id).
   - `qualityFactor = perennialBlockFactor(field, clock, seed)`, then
     `quantityLb = max(1, round(acres × yieldLbPerAcreAtBearing × qualityFactor × trainingYieldFactor))`.
   - Grade from factor: ≥0.85 `US No. 1`, ≥0.7 `US No. 2`, else `sample`; grade factor
     1 / 0.85 / 0.65. `unhaircutValueCents = quantityLb × priceCentsPerLb × gradeFactor`;
     strawberry is multiplied by `(1 − 50/100)` from the source-register tolerance and
     stamped provisional.
   - Writes the real history entry, backfills skipped-year markers for past bearing years
     without records, and stamps `lastPerennialHarvestYearIndex`.
5. **Scheduler / Night.** No work order. Harvest summary does not cover fruit (it is for
   grain/flower completions), so the block harvest is not in `harvestSummaries`.
6. **Persisted state and invariants.** `yieldHistory` entries `{year, score, advisory?,
   skipped?}` bounded at 4; block and field stamps validated structurally.
7. **Observation / alert.** `perennialBlockAlerts` harvest alert after `thinEndDay` for a
   bearing unharvested block; `perennialPaybackAlerts` for horizon payback; fruit lot is
   visible through `get_inventory`.
8. **Ledger / NAV.** Harvest posts no ledger entry; the lot enters inventory at
   `valueCents` and therefore raises NAV; sale (stage 5) converts it to cash at book value.

## Yield-path notes

- **PO-10 (Low).** `recordBlockSkippedYear` (lines 854-896) is exported but has no caller;
  skipped markers are written only by the internal `backfillSkippedYears`.
- **Biennial logic** uses only real history (`advisory`/`skipped` filtered) and applies a
  penalty when the last score exceeds the mean; it cannot raise the factor.
- **Strawberry boundary.** With a day-1 prune (the wrap window 340-60 is open on day 1),
  factor ≈ 0.889–0.917 → `US No. 1`, and a 40-acre harvest at 14,000 lb/ac yields roughly
  27,400,000c after the 50% haircut against 24,000,000c establishment. Without the prune,
  factor ≈ 0.756–0.779 → `US No. 2` and roughly 19,800,000c. The prune is what flips the
  only in-horizon profile from a loss to a modest gain, and the strawberry band is
  explicitly provisional (source-register tolerance 50%).
