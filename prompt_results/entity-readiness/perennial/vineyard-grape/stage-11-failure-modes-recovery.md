# Stage 11 — Failure modes and recovery

## Scope

Enumerate: non-empty field, insufficient cash, out-of-window prune/thin, repeated
work in one year, a NOT_BEARING harvest, a low grade, a lien-blocked sale and a
stale structure after removal. Verify each rejection is specific, non-destructive
and recoverable, and no failed action mints a lot or cash.

## Failure matrix (all `source-verified`)

| Failure | Code | State effect | Recovery / next step | Source |
|---|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` | none (original state returned) | correct the id | `establishBlock` 402; registry 227 |
| Non-empty field (stand, pond, enterprise, energy) | `PRECONDITION_FAILED` / `FIELD_OCCUPIED` | none | choose an empty field | `establishBlock` 425-439 |
| Already a block | `PRECONDITION_FAILED` | none | prune/thin/harvest/remove instead | `establishBlock` 415 |
| Re-establish after this year's harvest or removal | `PRECONDITION_FAILED` | none | wait for next crop year | `establishBlock` 418-424 |
| Insufficient cash (establish/prune/thin) | `INSUFFICIENT_FUNDS` | none | raise cash (sell/borrow) then retry | `establishBlock` 463-465, `pruneBlock` 538, `thinFruit` 599 |
| Out-of-window prune | `PRECONDITION_FAILED` | none; `careWindowData` reports window + `nextOpenDay` | wait for `pruneNextOpenDay` | `pruneBlock` 522 |
| Out-of-window thin | `PRECONDITION_FAILED` | none; window disclosed | wait for 110 | `thinFruit` 582 |
| Repeated prune in one season (across New Year) | `PRECONDITION_FAILED` | none | already done this season | `pruneBlock` 527 |
| Repeated thin in one year | `PRECONDITION_FAILED` | none | already done this year | `thinFruit` 585 |
| Second harvest in one year | `ALREADY_HARVESTED` (or `PRECONDITION_FAILED` for duplicate lot) | none | no double lot / double cash | `harvestBlock` 979, 996 |
| Juvenile harvest | `NOT_BEARING` | none; no lot | wait until `nextHarvestYearIndex` | `harvestBlock` 984-992 |
| Harvest on establishment day | `NOT_BEARING` | none | wait | `harvestBlock` 987-992 |
| Harvest when cold forecast | `FROST_BEFORE_COMPLETION` | none | wait for a warmer day or protect | `tools/registry/perennial-blocks.ts:407-430` (engine gate `frostHarvestGateForField`) |
| Low grade (`sample`) at sale | `QUALITY_REFUSED` | none; lot stays | clear via the shared paid-disposal path (forced sale / donation / processing) for 2,500 ¢ | `sellPerennialFruitLot` 1177-1180; `disposePerennialFruitLot` 1256 |
| Relabelled cooled lot | `INSTANT_SALE_ONLY` | none | resale at book value only | `sellPerennialFruitLot` 1169-1176 |
| Lien-blocked sale / removal | `SALE_REQUIRES_LIEN_RELEASE` | none | `pay_off_lien` / `release_lien` | `sellPerennialFruitLot` 1181; `removeBlock` 1384; `lender.ts#lienSaleGuard` |
| Missing structure on removal | `UNKNOWN_STRUCTURE` | none; no throw | investigate; block cannot be settled | `removeBlock` 1377-1383 |
| Pledged or missing structure removal | `SALE_REQUIRES_LIEN_RELEASE` / `UNKNOWN_STRUCTURE` | none | release the lien | `removeBlock` 1384 |
| Owner-hour cap exceeded | `OWNER_HOURS_EXCEEDED` | none; includes `enablingTool: 'end_day'` | end the day | registry `perennialCapacityGate` 44-66 |
| Stale structure after legitimate removal | n/a — removal filters the structure in the same write | — | the structure no longer exists | `removeBlock` 1408-1412 |
| Stray `PERENNIAL-*` structure with no block | possible only via state corruption; class is not asserted by invariants (F-2) | — | `sell_structure` can retire it | `tools/registry/structures.ts:219` |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | The seven mutating block tools (`establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`) all return `{ state, code, data }` on rejection with the original state; the six with an `inputSchema` declare `additionalProperties:false`. |
| Registration | `perennialBlockToolEntries` in `tools/registry.ts:160`; `REQUIRED_TOOL_ARGS` groups at `tools/registry.ts:603-612`; handler reads normalised aliases from `registry-types.ts#normalizeToolArgKeys`. |
| Availability predicate | phase + `perennialCapacityGate` (owner-hour cap with `enablingTool: 'end_day'`), plus the engine window/age/cash/lien gates. |
| Handler | Every branch maps an engine `{ ok:false, code }` to `{ state, code }` without touching `state` (e.g. `tools/registry/perennial-blocks.ts:232-234, 289-295, 349-355, 439-448, 572-575`). |
| Engine mutation | All rejections return before state copy and before the single `postLedgerEntry`; see `establishBlock` 400-470, `pruneBlock` 515-545, `thinFruit` 572-608, `harvestBlock` 972-1016, `sellPerennialFruitLot` 1150-1198, `removeBlock` 1330-1420. |
| Scheduler / Night | none; rejection is synchronous. |
| Persisted state + invariants | unchanged state; `invariants-extra.ts:582-600` continues to validate the block; no invariant pair check (F-2). |
| Observation / alert | the corresponding `perennial:*` alert remains visible (e.g. prune/thin due, harvest due), with `nextOpenDay` / `enablingTool`. |
| Ledger / NAV settlement | no ledger move and no NAV change on any refusal; `disposePerennialFruitLot` is the only refusal-clear cost (2,500 ¢). |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#establishBlock/#pruneBlock/#thinFruit/#harvestBlock/#sellPerennialFruitLot/#removeBlock`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate`. |
| Evidence class | source-verified |

## Non-destructive and no-mint checks (source-verified)

- Every engine rejection returns before copying state, before any `postLedgerEntry`,
  and before any `inventory` append.
- `recordBlockYield` is only called after the age / once-per-year gates pass.
- `sellPerennialFruitLot` posts only after the grade, instantsale and lien gates
  pass; `disposePerennialFruitLot` posts a fixed 2,500 ¢ loss and consumes the
  lot, never a credit.
- Repeating a refused call is idempotent (no extra charge, no extra lot).

## Recoverability observation / finding

The domain rejections name a code and (for prune/thin) a window/next-open day,
but the registry handlers drop the engine's `enablingTool` payload for
`SALE_REQUIRES_LIEN_RELEASE` and `QUALITY_REFUSED` (they return only `{ fieldId }`
or `{ lotId }`). **F-5** records this as a Medium gap: the code is specific, but
the next tool is not.

## Verdict

**Fully functional**, with F-5 noted as a Medium actionability gap.
