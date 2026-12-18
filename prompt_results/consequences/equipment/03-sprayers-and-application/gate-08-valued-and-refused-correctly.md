# Gate 8 - Valued and refused correctly

Evidence class: **source-verified**. Runtime not probed.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_elevator`, `sell_product`, `donate_product`/donation outlet, `sell_machine`, auction tools, `pledge_collateral` |
| Registration/availability predicate | `availableToolsForState`; sale tools are phase `M/A/E` |
| Handler | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `market-channels.ts#marketChannelsToolEntries`; `machinery.ts` sell; `finance-credit.ts` pledge |
| Engine mutation | `market-sale-paths.ts` sale settlement; `food-safety.ts#sharedOutletLotBlock`; `equipment-acquisition.ts#sellMachine` |
| Scheduler/Night caller | `createMarketSystem`; `createFinanceSystem` |
| Persisted state | Inventory lots with grade/quality/hold stamps; machine condition/resale; collateral applications |
| Observation/alert | `saleRefusalFor` codes; `CROP_QUALITY_REFUSED_CODE`; food-safety hold codes; `SALE_REQUIRES_LIEN_RELEASE` |
| Recovery action | Dry/regrade, hold release, lien release, alternate outlet, disposal |
| Buyer/disposal gate | Crop and product outlets; machine sale; collateral |
| Ledger/NAV settlement | Cash/inventory/crop-sales; equipment/cash/gain-loss; collateral value |
| Exact source symbol | `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal`; `src/farmbench/engine/market-sale-paths.ts#saleRefusalFor` |
| Evidence class | source-verified |

## Outlet parity for sprayer truth

| Outlet | Consumes tank residue / changeover? | Consumes PHI grade? | Consumes machine condition? |
|---|---|---|---|
| Crop spot / direct / elevator | **No** | Yes - lot grade `sample` from PHI flows through the grade ladder | n/a |
| `sell_product` (livestock / processed) | **No** - food-safety residue is herdown withdrawal/probabilistic tests, not sprayer residue | n/a | n/a |
| Donation / neighbour sale / feed diversion / slaughter / salvage / insurance / collateral | **No** - `sharedOutletLotBlock` covers hold/traceability/residue-test/soundness, not sprayer tank residue | n/a | n/a |
| Machine sale / auction | **No** - proceeds come from condition, hours and age | n/a | Yes |
| Collateral pledge | **No** - value resolves from the machine resale basis | n/a | Yes |
| Graded / processed finished goods | **No** - own shelf-life and safety gates | n/a | n/a |

`sprayResidueRefusal` is documented as the "single refusal authority for every
spray outlet", and `RESIDUE_REFUSAL_THRESHOLD` is `0.1`, but no caller invokes
it. `RESIDUE_REFUSAL` appears only in its own definition and doc comments.
`SPRAY_RESIDUE_OVERRIDE_KEYS` is likewise never read by a sale handler. A lot
harvested from a field with a capped `0.2` contamination debit sells at the
same price as a clean lot, and a registered sprayer carrying a residue stamp
sells at the same hammer price as a clean one.

The other half is correct: the PHI violation is stamped on the lot at harvest
(`crop-completion-harvest.ts` lines 1446-1447) and every grain outlet prices the
persisted lot through `settledLotPriceCents`; food-safety holds are checked per
outlet through `sharedOutletLotBlock`; machine sale reads the same condition
truth as NAV.

## Required proof

Every crop/product/asset outlet consumes the same residue, grade, safety and
condition truth, and no weaker outlet launders it: **refuted for spray residue
on every outlet; verified for grade, food-safety hold and machine condition**.

**Verdict: Partially functional.** One central truth (sprayer residue) is
unconsumed, so the anti-laundering requirement fails even though the other
truths are shared.
