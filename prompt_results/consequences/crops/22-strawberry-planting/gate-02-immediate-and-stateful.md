# Gate 2 — Immediate and stateful

**Verdict: PASS with caveats (source-verified).** Every implemented trigger's
first material effect is a persisted mutation of a block stamp, crop load, yield
history, structure, inventory lot, ledger line or liability. A notice alone is
never the effect. Two triggers (in-season disease, skipped-year marker) have no
immediate persisted effect because their writers are unwired or lazy.

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block` (`perennialBlockToolEntries`); Night `winterInjuryStampedField` via `agronomy.ts`. |
| Registration/availability predicate | `M/A/E` mutations, `*` reads; owner hours gated before handler; `dry_run` accepted but no special dry-run mutation path in these handlers. |
| Handler | alias normalization → capacity gate → engine helper → `chargePerennialHours` on success. |
| Engine mutation | `establishBlock` → fields + structures + ledger; `applyBlockWork` → fields + ledger; `harvestBlock` → fields + inventory; `sellPerennialFruitLot`/`disposePerennialFruitLot` → ledger + inventory; `removeBlock` → fields + structures + ledger. |
| Scheduler/Night caller | `winterInjuryStampedField` (Night), `structuresWearNight` (day %30). |
| Persisted state | see per-trigger table below. |
| Observation/alert | `perennialBlockAlerts`, `perennialBlockView`, `get_perennial_status`, `buildObservation`. |
| Recovery action | paid prune/thin/harvest/sell/remove; see gate 7. |
| Buyer/disposal gate | `sellPerennialFruitLot`, `disposePerennialFruitLot` via donation/processing/forced-sale. |
| Ledger/NAV settlement | `postLedgerEntry`, `accountBalanceCents`, `computeNav`/`forcedLiquidationNav`. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#applyBlockWork`, `#harvestBlock`, `#sellPerennialFruitLot`, `#disposePerennialFruitLot`, `#removeBlock`, `#recordBlockWinterInjury`; `src/farmbench/engine/ledger.ts#postLedgerEntry`. |
| Evidence class | source-verified. |

## First material effect by trigger (source-verified before → after)

| Trigger | First persisted mutation | Ledger / NAV effect |
|---|---|---|
| Establish on free field | `field.perennialBlock = { cropId:'strawberry', trainingSystem, establishedYearIndex/Day, cropLoadPct:75, yieldHistory:[] }`; `structures += PERENNIAL-<fieldId>` at condition 100, resale `round(acres × 600,000 × costFactor)`; cash −600,000¢/acre | debit `equipment` / credit `cash` 600,000¢/acre; NAV structures +resale; owner hours +4 |
| Paid dormant prune | block `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` (wrap-aware); clears `frostInjuryPct` to 0 and stamps `lastFrostInjuryYearIndex` if an injury existed | debit `labor` / credit `cash` `round(acres × 12,000)`; owner hours +2; factor no longer ×0.85 |
| Paid thin to 100 | block `lastThinYearIndex`, `lastThinDay`, `cropLoadPct:100` | debit `labor` / credit `cash` `round(acres × 18,000)`; owner hours +2; overload factor `×0.875` from harvest |
| Advisory `record_block_yield` | appends `{year, score, advisory:true}` to `yieldHistory`, bounded 4, deduped by year+kind | none; excluded from biennial mean and real-harvest slot |
| Night cold | `frostInjuryPct = clamp(round((hardiness−minC) × 25),1,100)`, `lastFrostInjuryYearIndex = year`; carried into tick field at `agronomy.ts` ~2082 | none at stamp; factor `×(1 − min(0.5, injury/100))` at harvest |
| Harvest (bearing year) | lot `FRUIT-<fieldId>-<year>` in inventory with `provisional:true`, constant id, `provisionalHaircutPct:50`, `provisionalUnhaircutValueCents`; field `lastPerennialHarvestYearIndex = year`; real yield entry appended; skipped years backfilled | no ledger at harvest; NAV inventory +`lot.valueCents` (refused grades included — F2); owner hours +3 |
| Sell | `consumeInventoryQuantity` removes the lot; cash refreshed from ledger | debit `cash` / credit `crop_sales` `revenueCents = lot.valueCents`; haircut already embedded in book value |
| Dispose (refused) | lot removed | debit `losses` / credit `cash` 2,500¢; no revenue minted |
| Remove | `perennialBlock` removed; `structures` entry removed; `fieldHistory` row with `diseasePressurePct`; `lastPerennialRemovalYearIndex = year` | debit `cash` / credit `equipment` of salvage (`structure.resaleValueCents`, minus same-year-harvest charge); owner hours +2 |

## Non-effects (notice-only or absent)

- A `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` alert changes no
  state; the first effect is the paid work call.
- `get_perennial_profiles` and `get_perennial_status` are read-only.
- In-season disease: no writer → no persisted stamp (F1).
- Skipped harvest: no immediate marker. `recordBlockSkippedYear` has no caller;
  markers are only backfilled inside a *later* successful `harvestBlock` via
  `backfillSkippedYears`/`boundedYieldHistory` (F6). The block remains a NAV
  structure with no penalty.

## Invariants

- Every mutation replaces state immutably; rejected calls return the input state
  (e.g., `establishBlock` checks all preconditions before `postLedgerEntry`).
- `postLedgerEntry` validates balanced debit/credit sums and throws on imbalance;
  all perennial postings are two-entry balanced pairs.
- `MAX_BLOCK_YIELD_HISTORY = 4`; `boundedYieldHistory` drops skipped markers
  first so a burst of skip rows cannot evict the newest real harvest.

## Paired regressions

- **Positive:** establish → prune in window → thin to 75 → harvest after day 150
  → sell → remove; assert each step's persisted field/structure/inventory change
  and one balanced ledger line per money step.
- **Negative:** each rejected call (insufficient funds, out-of-window, duplicate
  lot, unknown structure, liened collateral) leaves fields, structures, inventory
  and ledger byte-identical to the input state.
