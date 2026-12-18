# Stage 6 — Sale

**Verdict: Partially functional.**

`sell_product product=milk` is a real, once-only, engine-quoted posting behind one
shared sale gate; caller prices, grades, SCC and tank temperature are echoed rather
than applied. The gaps are reachability and parity: `sell_product` vanishes when the
last herd leaves even if a raw milk lot remains, withdrawal is checked herd-wide
instead of by lot lineage, fractional pounds are rejected, and the alternate milk
outlets share the same cash settlement rather than distinct economics.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `sell_product` at `src/farmbench/tools/registry/markets.ts:912`; handler `sellLivestockProduct` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:476`. Generated schema admits `product`/`productId`, `qty`/`quantity`, `unit`, `channel`, `lotId` via `fallbackArgKeysFor` | source-verified |
| Reachable | Partial | admitted when a herd of the product species exists, or via `hasValueAddedInventory` for processed lots (`registry.ts:1041-1078`); a raw `milk` lot with no herd leaves `sell_product` unavailable. `unit=kg` on a dairy collect maps to `cull-cow`, not milk (`registry-livestock.ts:439-447,1234,1593-1604`) | source-verified |
| Executed | Pass | `sellLivestockProduct` → caller-price rejection (`registry-livestock-sales.ts:517-530`) → lot lookup (`616-645`) → lineage gate (`741-756`) → residue/traceability (`757-769`) → certification (`930-934`) → `milkOutletBlock` (`965-1006`) → `milkAndBlock` (`1008-1043`) → pricing (`1155-1221`) → settlement (`1242-1296`) → stock decrement (`1301-1360`) | source-verified |
| Effective | Partial | `milkSettlementValueCents` applies the persisted blended lot multiplier; `livestockProductBaseQuoteCents` uses catalog 42 c/lb; caller `tankTempC`, `milkFatPct`, `scc`, `grade`, `priceCents` are echoed in `ignoredArgs` (`487-515`). `milkOutletBlock` caps processor at 1.25 but settlement does not | source-verified |
| Observable / recoverable | Pass | specific codes `INVALID_SALE`, `INSUFFICIENT_INVENTORY`, `MILK_HOLD`, `SCC_DUMPED`, `COOLER_FAILURE`, `WITHDRAWAL_BLOCKED`, `ANTIBIOTIC_SCREEN_POSITIVE`, `TRACEABILITY_INCOMPLETE` with enabling tools; result publishes per-lot residue rows, lineage and milk factors (`registry-livestock-sales.ts:1603-1612`) | source-verified |
| Settled / durable | Pass (code) | `livestockSaleBookValueEntries` removes proportional book value with a balanced cash/inventory posting; lot quantity and value decremented once; `Number.isSafeInteger(revenueCents)` required (`1290-1296`). Ledger balance and cash invariant enforced (`ledger.ts:150-189`, `invariants.ts`) | source-verified |
| Repeatable / economical | Not re-probed | no collect/sale cycle executed; one-seed profitability not established | not re-probed |

## Full trace

1. **Expose/availability**: `availableToolsForState` filters by phase, `available`,
   `prerequisite`, then `LIVESTOCK_ONLY_TOOLS`; `sell_product` is admitted with a herd
   or processed/value-added inventory (`registry.ts:1054-1088`).
2. **Validate**: dispatcher `invokeTool` → guard chain → `validateToolArgs`
   (`runner/tool-validation.ts:252-327`) → `normalizeToolArgKeys` (`registry-types.ts:354`)
   → `invokeToolCore` (`runner/dispatcher.ts:1084`, validation at `1362`).
3. **Handler authorization**: `sellLivestockProduct` rejects caller price keys,
   resolves the catalog product (`category === 'livestock'`), maps species, checks
   honey API gates only for honey, and echoes ignored attestation keys.
4. **Lineage/safety**: `lotSourceHerdIds`/`traceabilityComplete`, `lotFoodSafetyBlock`,
   `livestockProductGateBlock` over `lineageHerds` (milk hold, unified livestock sale
   gate), residue test when required.
5. **Milk quality gate**: `bulkTankObservation(all dairy herds)` → `milkOutletBlock`
   (grade, SCC, dump, caller overrides) → `milkAndBlock` (withdrawal/temp/400k SCC).
6. **Price**: catalog quote × quantity × certification/welfare stage →
   `milkSettlementValueCents(baseRevenueCents, blended lot netMultiplier)` → dump and
   spoilage haircuts (unreachable above 4 °C) → integer revenue check.
7. **Stock/ledger/NAV**: proportional lot decrement, `livestockSaleBookValueEntries`
   posting, standing/reputation update; NAV reads inventory/cash from ledger balances.
8. **Invariants**: unique lot ids (`LIV-<herd>-<year>-<day>-<phase>-<posting>`), safe
   integer value/revenue, balanced ledger, cash/ledger agreement.

## Findings and leads

- **Medium (MF-12)**: `sell_product` is in `LIVESTOCK_ONLY_TOOLS` and, without a herd,
  is admitted only for `processed_*` inventory or value-added lines/batches
  (`registry.ts:1058-1077`). A raw `milk` lot left after the herd is sold/dies cannot
  be sold. Fix: admit `sell_product` when any inventory lot has a livestock product id
  (or `milk`/`honey_extracted`), not only processed inventory.
- **Medium (MF-04)**: withdrawal is checked as `welfareHerds.some(!checkLivestockSaleAllowed(...))`
  over every dairy herd (`registry-livestock-sales.ts:950-957`), although
  `sourceHerdIds`/`lineageHerds` and `lotWithdrawalProbe` already exist (`741-749`,
  `food-safety.ts:188-213`). One treated herd blocks clean lots.
- **Low (MF-16)**: `if (!Number.isSafeInteger(quantity) || quantity <= 0)` rejects
  fractional milk pounds (`registry-livestock-sales.ts:635-638`), while
  `markets.ts#sellSpotLot` explicitly allows fractional kg/lb/L. Fractional remainders
  also occupy the bulk tank (`bulkTankOccupancyLitres`). Fix: allow fractional
  quantities for continuous inventory units (`lb`, `kg`, `L`), keep whole units for
  `head`/`dozen`/`bunch`.
- **Low (MF-17)**: alternate milk outlets (`donation`, `feed_diversion`,
  `custom_slaughter`, `insurance`, `salvage`, `collateral`) change the payable ceiling
  (1.0 vs 1.25) but all post the same cash sale (`dairy-operations.ts:841-850`,
  `registry-livestock-sales.ts:965-980`). Either give each distinct settlement
  semantics or rename them as buyer channels.
- **Historical lead (not re-probed)**: the prior audit's `P1` registry observation
  (raw milk + no herd ⇒ `sell_product: false`; processed lot ⇒ `true`) is consistent
  with current `availableToolsForState` but was not re-run.

## Not verified

No dispatcher call, sale or replay was executed (`not re-probed`). Single posting under
replay is argued from the dispatcher idempotency map and balanced ledger, not observed.
