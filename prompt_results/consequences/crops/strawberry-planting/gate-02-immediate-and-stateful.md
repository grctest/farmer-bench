# Gate 2 — Immediate and stateful

**Gate:** the first material effect must change persisted block care stamps, crop load, yield history,
inventory/provisional tags, structure condition/resale, cash or liability; a notice alone is not an effect.
**Verdict: PASS.**

| Trace element | Record |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`; Night-only winter stamp (no tool). |
| Registration/availability predicate | As gate 1 (`field_work`, `M/A/E`, dry-run capable). |
| Handler | `perennialBlockToolEntries` invoke bodies; capacity gate `perennialCapacityGate` runs before the engine call and `chargePerennialHours` after success. |
| Engine mutation | `establishBlock`: writes `perennialBlock`, appends structure, posts ledger. `applyBlockWork`: merges the patch into `perennialBlock`, posts ledger. `harvestBlock`: appends `yieldHistory`, sets `lastPerennialHarvestYearIndex`, appends the lot. `sellPerennialFruitLot`: consumes the lot, posts ledger. `removeBlock`: drops block and structure, appends `fieldHistory`, sets `lastPerennialRemovalYearIndex`, posts salvage. `recordBlockWinterInjury`: writes `frostInjuryPct`/`lastFrostInjuryYearIndex`. |
| Scheduler/Night caller | Winter stamp from the agronomy Night field pass; monthly structure wear from `structuresWearNight`. |
| Persisted state | Immediately after a successful call: `perennialBlock.lastPruneYearIndex/lastPruneDay/lastPruneSeasonStartYear` (prune), `lastThinYearIndex/lastThinDay/cropLoadPct` (thin), `yieldHistory[]` + `lastPerennialHarvestYearIndex` + inventory lot (harvest), inventory removal + ledger (sale), block/structure removal + history (remove), `frostInjuryPct` (Night). |
| Observation/alert | The next `get_observation`/`get_perennial_status` reads the same persisted fields; alerts derive from them (`perennialBlockAlerts`). |
| Recovery action | Each mutation's inverse or exit is a later paid call (prune clears injury, remove exits). |
| Buyer/disposal gate | Sale/disposal gate is downstream of the persisted lot, not of the call attempt. |
| Ledger/NAV settlement | Establishment/care/sale/disposal/removal postings as listed in gate 1; NAV reads the persisted structure and lot. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#applyBlockWork`, `#harvestBlock`, `#sellPerennialFruitLot`, `#removeBlock`, `#recordBlockWinterInjury`. |
| Evidence class | source-verified. |

## Evidence notes

- Every mutation's first effect is a persisted field or ledger line, not a notice. Care mutations post the
  ledger in the same returned state (`applyBlockWork`), and the handler charges owner hours in the same
  committed state (`chargePerennialHours`).
- `harvestBlock` deliberately posts no ledger line: its material effect is the inventory lot plus the yield
  history and the field-level harvest mark. The lot is a real asset in NAV (`collectRawSums` sums
  `lot.valueCents`).
- Failed actions return the input state unchanged (`{ state, code, data }`), so no partial mutation persists:
  e.g. a prune outside the window returns `PRECONDITION_FAILED` before `applyBlockWork`.
- The winter stamp is a Night mutation with no notice-only shortcut: `recordBlockWinterInjury` writes the
  block, and `agronomy.ts` carries the stamped field into the tick's field state.
