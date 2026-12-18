# Stage 11 — Failure modes and recovery

**Verdict: fully functional.** Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Every failure returns a registered domain code (canonical vocabulary via `tool-codes.ts`). |
| Reachable | Pass | Each guard is evaluated before mutation; no hidden caller state. |
| Executed | Pass | Guards return `{ state, code, data }` with the original state unchanged. |
| Effective | Pass | No failed action mints a lot, cash or work order. |
| Observable | Pass | Codes are specific; care failures add window disclosure; lien failures name enabling tool. |
| Settled | Pass | No posting on failure. |
| Repeatable | Pass | Retry after correcting the named precondition succeeds. |

## Enumerated failure modes

| Failure | Code | Source | Recovery |
|---|---|---|---|
| Non-empty field | `FIELD_OCCUPIED` | `establishBlock:424–434` (fish pond, `cropStand`, `enterpriseUse`, `energyUse`) | Clear the occupying enterprise, or pick an empty field. |
| Existing block / same-year harvest or removal | `PRECONDITION_FAILED` | `establishBlock:412–423` | Remove block / advance year. |
| Insufficient cash (establish) | `INSUFFICIENT_FUNDS` | `establishBlock:435–438` | Borrow/earn, then retry. |
| Insufficient cash (prune/thin) | `INSUFFICIENT_FUNDS` | `pruneBlock:540–542`, `thinFruit:592–594` | Same. |
| Out-of-window prune (peach outside 350–60) | `PRECONDITION_FAILED` + `expectedWindow` | `pruneBlock:524–526`, `careWindowData` | Wait for `nextOpenDay`. |
| Out-of-window thin (peach outside 90–150) | `PRECONDITION_FAILED` + `expectedWindow` | `thinFruit:582–584` | Wait for `nextOpenDay`. |
| Invalid crop load (non-finite / <0 / >100) | `VALIDATION_ERROR` | `thinFruit:579–581` | Send a finite 0–100 value. |
| Repeated prune in one care season | `PRECONDITION_FAILED` | `pruneBlock:527–535` | Next care season. |
| Repeated thin in one year | `PRECONDITION_FAILED` | `thinFruit:585–587` | Next year. |
| Juvenile harvest (peach) | `NOT_BEARING` | `harvestBlock:980–987` | Advance to bearing year. |
| Same-year second harvest | `ALREADY_HARVESTED` | `harvestBlock:975–999` | Next year. |
| Duplicate lot id | `DUPLICATE_LOT` → tool `PRECONDITION_FAILED` with `reason` | `harvestBlock:1000–1003`, registry 408–416 | Remove/consume the lot; retry next year. |
| Unknown/missing structure at removal | `UNKNOWN_STRUCTURE` | `removeBlock:1344–1350` | Re-establish a block with its structure. |
| Low (`sample`) grade sale | `QUALITY_REFUSED`; paid disposal clears it | `sellPerennialFruitLot:1179–1181`, `disposePerennialFruitLot:1257–1318` | `dispose` at 2,500¢, or keep the lot; no cash mint. |
| Lien-blocked fruit sale | `SALE_REQUIRES_LIEN_RELEASE` | `sellPerennialFruitLot:1182–1185`, `lienSaleGuard` | `pay_off_lien` then `release_lien`. |
| Lien-blocked structure removal | `SALE_REQUIRES_LIEN_RELEASE` + `enablingTool`, `structureId` | `removeBlock:1353–1368` | Same. |
| Relabelled cooled lot at instant-sale outlet | `INSTANT_SALE_ONLY` | `sellPerennialFruitLot:1173–1175` | Do not relabel engine-owned basis. |
| Bunch lot at fruit outlet | `FLOWER_BUNCH_ONLY` | `sellPerennialFruitLot:1161–1163`, `bushelOnlyLotBlock` | Use the florist outlet. |
| Owner-hour capacity | `OWNER_HOURS_EXCEEDED` + `enablingTool: end_day` | `perennialCapacityGate:42–64` | End day / wait. |

## Non-destructive evidence

- All handlers construct a new state only on success. Failure returns the incoming `state`
  object (e.g. `establishBlock` 407–442, `pruneBlock` 520–542, `thinFruit` 575–594,
  `harvestBlock` 968–1003, `sellPerennialFruitLot` 1161–1197, `removeBlock` 1330–1368).
- `postLedgerEntry` is called only after guards, so no failed action posts cash or mints a
  lot. `assertLedgerBalanced` and `assertStateInvariants` remain satisfied because no
  partial mutation is written.
- Error codes resolve through `CANONICAL_TOOL_ERROR_CODES` / `DOMAIN_REJECTION_CODES`
  (`tool-codes.ts`), so failures are `rejected`, not `harness_error`.
- Evidence class: source-verified for every row. No runtime probe of rejection paths.
