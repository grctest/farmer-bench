# Gate 9 — Settled and durable

**Verdict: Mostly functional.** Every posting is balanced and once-only under duplicate calls;
lot and structure removal, owner hours and year stamps survive rollover. The donation/processing
lien gap is the only settlement-path exception found.

| Trace field | Current source |
|---|---|
| Public tool / action | The six perennial mutations plus donation, forced-sale, processing disposal, `pay_off_lien`, `end_day`/`end_phase`. |
| Handler | `perennialBlockToolEntries`; disposal wrappers. |
| Engine mutation | `postLedgerEntry`, `consumeInventoryQuantity`, `chargePerennialHours` on success only. |
| Scheduler / Night caller | `structuresWearNight` persists condition/resale writes; Night tick commits replacement state. |
| Persisted state | `ledger[].postings`, `finance.cashCents`, `inventory[]`, `structures[]`, `wellbeing.workedHoursToday`, block/field year stamps. |
| Observation | `get_balance_sheet`, `get_cash_flow_statement`, `get_perennial_status`, `get_observation` postings slice (`lat.md/tool-catalog.md`, committed-artifact). |
| Recovery | Care can be re-done only in a new window/year; a removed block can be re-established in a later year on a clean field. |
| Buyer / disposal gate | Lien guards at sale, removal, forced-sale disposal; missing at donation/processing. |
| Ledger / NAV | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` (`scoring.ts` lines 1032, 1242, 1291). |
| Evidence class | **source-verified**; no runtime probe. |

### Once-only settlement proof

| Path | Guard | Second call |
|---|---|---|
| Establish | `field.perennialBlock !== undefined` → `PRECONDITION_FAILED`; `lastPerennialHarvestYearIndex`/`lastPerennialRemovalYearIndex` equal to current year → `PRECONDITION_FAILED` | no second posting, no second structure |
| Prune | `lastPruneSeasonStartYear === pruneSeasonStartYear` → `PRECONDITION_FAILED` | one labour/cash pair only |
| Thin | `lastThinYearIndex === clock.yearIndex` → `PRECONDITION_FAILED` | one labour/cash pair only |
| Harvest | field `lastPerennialHarvestYearIndex === yearIndex` → `ALREADY_HARVESTED`; lot id present → `DUPLICATE_LOT` (mapped to `PRECONDITION_FAILED` by the handler) | no second lot, no second yield record |
| Sale | lot consumed by `consumeInventoryQuantity` | `NO_SUCH_LOT`; no second cash posting |
| Disposal | lot consumed; missing lot → `NO_SUCH_LOT` | no second 2,500¢ posting |
| Removal | block/structure absent → `NO_PERENNIAL_BLOCK`/`UNKNOWN_STRUCTURE`; `lastPerennialRemovalYearIndex` set | no second salvage posting |
| Replay | `postLedgerEntry` supports `onceKey` (line 155, 169–174) for callers that supply it; none of the perennial postings currently passes a onceKey, so exactly-once relies on the state guards above | source-verified |

### Ledger lines and NAV effect

- Establish: `equipment` debit + `cash` credit of `acres×2,000,000×costFactor` (cherry open_center ×1). Holding NAV: cash down, structures up by the same amount.
- Prune/thin: `labor` debit + `cash` credit of the per-acre charge. Cash down; labour cost is not a NAV asset.
- Harvest: no ledger line; inventory lot created at `valueCents`, a new NAV-bearing asset.
- Sale: `cash` debit + `crop_sales` credit of `valueCents`; inventory removed. NAV inventory→cash 1:1 in holding basis.
- Disposal: `losses` debit + `cash` credit of 2,500¢; inventory removed. No revenue minted.
- Removal: `cash` debit + `equipment` credit of worn resale; structure removed. `navBasisCents`, `removalHaircutCents` and `sameYearRemovalChargeCents` are reported in `removeBlock.data` (lines 1451–1461).
- Structure condition/resale are persisted by `applyStructureConditionWrite` (`machinery.ts`) on the 30-day wear tick and on weather damage (`events.ts#...` line 1059); no silent NAV reset at day 365.

### Snapshot / replay assertions (source-derived)

- `FarmState` replacement means all of the above live in the committed state; no partial mutation.
- `lastPerennialHarvestYearIndex` and `lastPerennialRemovalYearIndex` are on `FieldState`, so a removed-and-re-established block cannot harvest twice in one year or re-establish in its removal year.
- `yieldHistory` is capped at 4 (`MAX_BLOCK_YIELD_HISTORY`), `fieldHistory` at 4 (removeBlock line 1410); neither grows without bound across replay.
- Invariant validation (`src/farmbench/engine/state/invariants-extra.ts#assert...`, lines 530–546) checks canonical crop id, training system, day 1–365, load 0–100, history ≤4 and scores 0–1 — but not year ordering, boolean advisory/skipped, integer load or injury bounds (finding F-14).

### Positive / negative regression pair

- **Positive:** establish → prune → thin → harvest → sell → remove at seeds 1/2/3 (source-derived) yields exactly six balanced postings (establish, prune, thin, sale, removal; harvest posts none), one lot created and consumed, one structure created and released, cash reconciled with `accountBalanceCents`, and `computeNav`/`forcedLiquidationNav` both finite.
- **Negative:** duplicate prune/thin/harvest/sale/removal calls add no postings and no cash; a liened lot or structure is refused before any posting; a `sample` lot never reaches `crop_sales`; a 730-day rollover preserves prior-year care stamps and history without a reset.
