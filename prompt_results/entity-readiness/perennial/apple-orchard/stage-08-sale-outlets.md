# Stage 08 - Sale and outlet gates

Verdict: **Partially functional**. The dedicated fruit outlet is caller-proof and lien-gated, but the donation outlet accepts a pledged fruit lot without the lien guard (M-04), and the sale refusal does not name the enabling tool (L-09).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `sell_perennial_fruit` (`registry/perennial-blocks.ts:378`), order 150.55 (`:376`), phase `M/A/E`; generated schema keeps `lot_id` because the description names a lot. |
| Reachable | pass | No prerequisite; operates on an inventory lot. |
| Executed | pass | `sellPerennialFruitLot` (`perennial-blocks.ts:1135-1258`) checks flower-lot block (`:1171-1173`), lot identity/quantity (`:1174-1180`), instant-sale basis (`:1181-1185`), refused grade (`:1186-1191`), lien (`:1192-1195`), price (`:1196-1199`) and revenue (`:1200-1207`). |
| Effective | pass | Price is `round(lot.valueCents / lot.quantity)` from the lot's own quality-adjusted book value; no external quote or caller price is read (`:1196`, `:1204`). |
| Observable | pass | Result reports `lotId`, `cropId`, `quantity`, `priceCentsPerUnit`, `revenueCents`, `grade`, instant-sale basis and provisional fields when present (`:1236-1257`). |
| Settled | pass | One `cash` debit / `crop_sales` credit (`:1208-1220`); inventory quantity consumed (`:1226-1230`); cash re-read from the ledger (`:1231-1234`). |
| Repeatable | partial | A second sale of the same lot fails on zero quantity/absence; the donation path can still transfer a pledged lot (M-04). |

## Trace

- Sale tool: `sell_perennial_fruit` (`registry/perennial-blocks.ts:378-393`) -> `sellPerennialFruitLot` (`perennial-blocks.ts:1135-1258`).
- Grade gate: `FRUIT_REFUSED_GRADES = ['sample']` (`:296`), `FRUIT_QUALITY_REFUSAL_CODE = 'QUALITY_REFUSED'` (`:299`), checked at `:1186-1191`.
- Lien gate: `lienSaleGuard(state.programsState?.applications, lot.id)` (`:1192-1195`); guard at `lender.ts:846-873` returns `SALE_REQUIRES_LIEN_RELEASE` with an enabling tool (`release_lien` or `pay_off_lien`, `:867-872`), but the registry discards it and returns only `{ lotId }` (`registry/perennial-blocks.ts:390`).
- Price/settlement: `:1196-1220`.
- Disposal: `disposePerennialFruitLot` (`:1267-1328`) charges `FRUIT_DISPOSAL_COST_CENTS = 2500` (`:338`) to `losses`/`cash` (`:1296-1304`), consumes the lot (`:1310-1314`) and does not check a lien.
- Donation outlet: `donate` product branch (`registry/community.ts:1380-1515`) has no `lienSaleGuard` call; refused-lot disposal for donation runs first (`:235-245`). The forced-sale outlet does gate the refused lot on a lien (`registry/market-channels.ts:714-720`).
- Processing outlet: refused-lot disposal (`registry/value-added-processing.ts:35-75`) also has no lien check.
- Instant-sale assertion: `isFruitInstantSaleBasis` (`perennial-blocks.ts:324-329`) refuses a relabelled cooled lot (`:1181-1185`).

## Findings

- **M-04** (Medium): donation (and refused-lot disposal at donation/processing) bypasses the lien gate.
- **L-09** (Low): `sell_perennial_fruit` drops the enabling tool from the lien refusal.

## Not verified

- Runtime behaviour of any outlet: **runtime not re-probed**.
