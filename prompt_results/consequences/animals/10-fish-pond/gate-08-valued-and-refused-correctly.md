# Gate 8 - Valued and refused correctly

Fish lots must consume the same grade, dead-stock and quantity truth at every outlet; no premium
relabel or weaker-outlet bypass.

| Trace item | Evidence |
|---|---|
| Sole outlet | `sellFish` (animal-enterprises.ts:1574-1670). |
| Refusals | `INVALID_QUANTITY` (1579-1581), `DEAD_FISH_NOT_SALEABLE` (1586-1599), `INSUFFICIENT_INVENTORY` (1600-1602), `UNSOUND_LOT` for grade C via `fishLotConsumptionBlock` (1558-1571, 1608-1611). |
| Grade pricing | Lot grade x `FISH_GRADE_MULTIPLIER` (A 1.1 / B 1 / C 0.85; 108-112) through `settledLotPriceCents` with neutral 'US No. 1' (1623-1638). |
| Relabel resistance | No caller price is accepted; grade comes from the stamped lot (1619-1631). |
| Lien guard | `fishLienSaleGuard` (lender.ts:834-844) is called by the `sell_fish` handler before `sellFish`, refusing with `SALE_REQUIRES_LIEN_RELEASE` (crop-animal-expansion.ts:674-684). F1 invalidated. |
| Dead-stock truth | No dead lot is ever minted; the mass-mortality marker `worstNightDeaths` is not read by the sale guard (F9). |

## Verdict: Partially functional
Grade and quantity are enforced at the sole outlet, and the lien guard is live at the tool outlet;
grade-C lots are still refused with no alternative lawful outlet.
