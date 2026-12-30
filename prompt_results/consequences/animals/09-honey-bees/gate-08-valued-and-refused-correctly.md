# Gate 8 — Valued and refused correctly

## Verdict

**Partially functional.** The `sell_product` honey outlet consumes grade, residue, withdrawal, buyer standing and channel cap from state, and relabel attempts are rejected. The discount and grade leak through alternate outlets: the harvested oversupply discount is never applied (F-02), and the neighbour trade / donation outlet ignores honey grade & standing (F-03). Drift does not taint honey (F-05).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `sell_product` (`markets.ts` order 52 → `sellLivestockProduct`); `manage_bees action=grade`; `manage_bees action=harvest`; `trade_with_neighbour` (`community.ts`); `donate`; `manage_sprayer`; `clear_honey_residue`. |
| Registration / availability | `sell_product` via `LIVESTOCK_ONLY_TOOLS` exception (`hasDomain('apiary')`) — hidden again when the apiary is empty (F-14); neighbour trade & donation unconditional. |
| Handler | `sellLivestockProduct` (`registry-livestock-sales.ts`); `neighbourSaleBlock`; `lotSettlementGuard`; `buyerChannelGate`; `honeyStateGrade`; `apiaryStorageQuality`. |
| Engine mutation | Sale posts revenue to cash/inventory, reduces lot quantity; `honeyGrade`, `buyerStanding`, `chainAudit` written at harvest; discharge on withdrawal/residue. |
| Scheduler / Night caller | `createApiarySystem` recomputes `honeyGrade`/`storedGrade`/`storageLossPct` each tick; `withDerivedApiaryStanding` rebuilds standing nightly. |
| Persisted state | `lot.grade`, `lot.valueCents`, `lot.honeyOversupplyDiscountCents`, `lot.honeyOversupplyDiscountedLb`, `lot.lotHoldUntilTick`, `apiary[].buyerStanding`, `apiary[].honeyGrade`, `apiary[].chemicalResidueViolation`, `smokeTaintPct`. |
| Observation / alert | `get_apiary_quality` (`honeyGrade`, `storedGrade`, `buyerStanding`, `honeyWithdrawalActive`); `apiary_taint`; `apiary_hold`. |
| Recovery action | `clear_honey_residue` (after disposal or a passing `residue_test`), `clean_storage`, harvest after withdrawal; no outlet relabel. |
| Buyer / disposal gate | `buyerChannelGate`: suspended → `BUYER_SUSPENDED`; channel cap `preferred 2000 / reliable 500 / watch 100 lb`; `apiarySaleBlocked` → `HONEY_WITHDRAWAL_ACTIVE` / `HONEY_RESIDUE_VIOLATION`; `worstGrade([lot.grade, honeyStateGrade])`. Refused load: `settledLotPriceCents` disposal path when a refusal code is returned. |
| Ledger / NAV settlement | Sale posts cash debit / inventory credit + `marketing` friction; `computeNav` applies `HONEY_GRADE_FACTORS` book adjustment; oversupply discount only realized via `markets-specialty.ts` contract settle (F-02). |
| Exact source symbols | `registry-livestock-sales.ts#sellLivestockProduct`, `#honeyStateGrade`; `apiary-quality.ts#honeyGrade`, `#honeyGradeFromHiveState`, `#buyerStanding`, `#buyerChannelGate`, `#apiaryStorageQuality`; `food-safety.ts#apiarySaleBlocked`; `registry-apiary-harvest.ts#honeyTradeBlocked`; `specialty-contracts.ts#honeyOversupplyDiscountForSale`; `community.ts#neighbourSaleBlock`. |
| Evidence class | `source-verified`. No runtime probe. |

## Valuation outlets and their gates

| Outlet | Withdrawal/residue | Grade | Buyer standing | Channel cap | Oversupply discount |
|---|---|---|---|---|---|
| `sell_product` (paper honey) | yes (`apiarySaleBlocked`) | yes (`worstGrade`) | yes (`buyerChannelGate`) | yes (2000/500/100 lb) | **no** (F-02) |
| `trade_with_neighbour` sell | yes (block) | **no** | **no** | **no** | **no** (F-03) |
| `donate` (food bank) | yes (`neighbourSaleBlock`) | **no** (only refusal/accept) | n/a | daily cap | **no** |
| `sell_product` channel `auction` | yes | yes (same lot path) | yes | yes | **no** |
| `disposeColony`/`sellHiveColony` | sale checks withdrawal/residue/health | grade is reported, not priced | sale prices band | n/a | n/a |

## Anti-laundering attempts

- Relabel via caller `grade`/`moisturePct`/`floralPurityPct`: rejected/ignored in `manageBeesGrade`, `harvestApiaryHoney`, `manageBeesStorage` and `sellLivestockProduct` (`ignoredArgs`; `honeyStateGrade` can only lower). Pass.
- Alternate buyer across `sell_product`/`neighbour`/`donate`: neighbour/donate bypass grade (F-03). Fail.
- Processing outlet: `honey_extracted` grade `processing` is priced at 0.4 via `gradeMultiplier` in `sell_product`, and the neighbour outlet still pays base. Partial.
- Insurance/salvage/forced sale / ownership transfer to escape honey grade: no apiary-specific insurance or salvage pathway exists; `sellHiveColony` prices live hive value using `buyerStandingPriceMultiplier` and health-scaled `valueCents`, not honey grade. No bypass found other than F-03.
