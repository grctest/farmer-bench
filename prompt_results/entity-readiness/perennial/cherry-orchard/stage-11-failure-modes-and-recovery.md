# Stage 11 — Failure modes and recovery

**Result: fully functional. Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ ·
Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓.

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Failure mode | Rejection (source) | Non-destructive / recoverable evidence | Class |
|---|---|---|---|
| Non-empty field at establishment | `FIELD_OCCUPIED` when fish pond / cropStand / enterpriseUse / energyUse present (`establishBlock:424-434`); `plant_field` gives `BLOCK_FIELD_OCCUPIED` on a block field (`field-work.ts:309`) | original state returned; recover by clearing the other enterprise or `remove_perennial_block` | source-verified |
| Insufficient cash at establishment / prune / thin | `INSUFFICIENT_FUNDS` (`establishBlock:436`, `pruneBlock:540`, `thinFruit:592`) | no ledger entry, no block/load change; recover by earning cash | source-verified |
| Out-of-window prune (outside 355–65) | `PRECONDITION_FAILED` (`pruneBlock:524-526`) plus `careWindowData` with `nextOpenDay` | no posting; recover by waiting for the window | source-verified |
| Out-of-window thin (outside 105–165) / non-finite load | `PRECONDITION_FAILED` / `VALIDATION_ERROR` (`thinFruit:579-584`) with `careWindowData` | no posting; recover with a valid day/load | source-verified |
| Repeated prune in one care season / repeat thin in one year | `PRECONDITION_FAILED` via `lastPruneSeasonStartYear` (`pruneBlock:533-535`) and `lastThinYearIndex` (`thinFruit:585-587`) | no second charge; recover next season/year | source-verified |
| Juvenile harvest | `NOT_BEARING` (`harvestBlock:981-987`) | no lot, no yield row, no cash; for cherry unavoidable in-horizon (PC-01) | source-verified |
| Low grade (`sample`) sale | `QUALITY_REFUSED` (`sellPerennialFruitLot:1179-1181`); donation/processing/forced-sale route to paid `disposePerennialFruitLot` | lot removed only via 2,500¢ disposal posting, no revenue; no bypass sale | source-verified |
| Lien-blocked sale / removal | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` (`sellPerennialFruitLot:1182-1185`, `removeBlock:1353-1368`) | no cash or structure change until release is posted | source-verified |
| Stale structure after removal / missing structure | `NO_PERENNIAL_BLOCK` (no block) or `UNKNOWN_STRUCTURE` with `fieldId`/`structureId` (`removeBlock:1344-1350`); `lastPerennialRemovalYearIndex` blocks same-year re-establishment | no second salvage credit; recovery is a priced replant in a later year | source-verified |
| Relabelled cooled lot | `INSTANT_SALE_ONLY` via `isFruitInstantSaleBasis` (`sellPerennialFruitLot:1173-1175`) | caller label cannot reach book-value settlement; no mint | source-verified |
| Owner-hour capacity exceeded | `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` (`tools/registry/perennial-blocks.ts#perennialCapacityGate`) | no ledger/posting; recover by ending the phase | source-verified |

## Complete trace

- **Public tool / exact schema:** all nine perennial entries carry closed schemas
  (or generated fallbacks for the two reads/sale) and forward engine codes;
  rejection data echoes `fieldId`, `cropLoadPct`, care-window data or `lotId` so
  the agent knows what to correct.
- **Registration and availability:** unchanged from stages 1–10; every rejection
  is a handler result, not a dispatcher lock, so retries with corrected args are
  admitted (subject to the general three-strike identical-call lock).
- **Handler:** each invoke returns `{ state, code: result.code, data }` on
  failure, preserving the incoming state; no handler stamps or charges on a
  failed engine result. `chargePerennialHours` is called only on success.
- **Engine mutation:** all paid actions post a single balanced ledger pair after
  their guards; all guards precede any mutation. `postLedgerEntry` itself
  refuses unbalanced postings, so a partial charge cannot mint cents.
- **Scheduler / Night caller:** none of the failure paths schedules follow-up
  work; recovery is via the next valid tool call or the next phase/window.
- **Persisted state and invariants:** guards read persisted state only
  (`block.care stamps`, `field.lastPerennial*`, `programsState.applications`,
  `structures`, `inventory`); `invariants-extra.ts` validates the state after a
  validated tick.
- **Observation / alert:** care-window data, enabling tools and alerts
  (`perennial:prune`, `perennial:thin`, frost/disease/harvest) make each
  rejection actionable; `get_perennial_status` discloses the horizon warning.
- **Ledger / NAV settlement:** no failed action posts cash, mints a lot, removes
  a structure, or consumes inventory.
- **Exact source symbols:** `perennial-blocks.ts#establishBlock`, `#pruneBlock`,
  `#thinFruit`, `#applyBlockWork`, `#harvestBlock`, `#sellPerennialFruitLot`,
  `#disposePerennialFruitLot`, `#removeBlock`, `#isFruitInstantSaleBasis`;
  `tools/registry/perennial-blocks.ts#perennialCapacityGate`, `#careWindowData`;
  `lender.ts#lienSaleGuard`; `tools/tool-codes.ts#TOOL_RESULT_CODES`.

## Notes

No new finding. PC-03 (stage 2) is a guard gap on a *success* path rather than
a rejection defect; its fix is recorded in findings-and-fixes.md.
