# Stage 08 - Sale and outlet gates

Verdict: **Partially functional**. The dedicated fruit outlet prices from the lot's book value and honour the lien guard, but donation (and refused-lot disposal at donation/processing) bypasses the lien gate (M-04), and the sale refusal drops the enabling tool (L-09).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `sell_perennial_fruit` (`registry/perennial-blocks.ts:378`), order 150.55 (`:376`), `M/A/E`; generated schema keeps `lot_id`. |
| Reachable | pass | No prerequisite; works on an inventory lot. |
| Executed | pass | `sellPerennialFruitLot` (`perennial-blocks.ts:1135-1258`): flower gate (`:1171-1173`), lot (`:1174-1180`), instant-sale basis (`:1181-1185`), grade (`:1186-1191`), lien (`:1192-1195`), price (`:1196-1199`), revenue (`:1200-1207`). |
| Effective | pass | `priceCentsPerUnit = round(valueCents / quantity)`; revenue is the lot's book value; no external quote or caller price (`:1196`, `:1204`). |
| Observable | pass | Result fields (`:1236-1257`). |
| Settled | pass | One cash/crop_sales posting (`:1208-1220`); inventory consumed (`:1226-1230`); cash re-read (`:1231-1234`). |
| Repeatable | partial | Second sale fails on zero/absent quantity; donation can still transfer a pledged lot (M-04). |

## Trace

- Tool/handler: `registry/perennial-blocks.ts:378-393` -> `perennial-blocks.ts:1135-1258`.
- Grade: `FRUIT_REFUSED_GRADES = ['sample']` (`:296`), `QUALITY_REFUSED` (`:299`), gate `:1186-1191`.
- Lien: `lienSaleGuard` (`:1192-1195`); guard `lender.ts:846-873` with enabling tool (`:867-872`); registry discards it (`registry/perennial-blocks.ts:390`) - L-09.
- Price/settlement: `:1196-1220`.
- Disposal: `disposePerennialFruitLot` (`:1267-1328`) at 2,500c (`:338`, `:1296-1304`), no lien check.
- Donation: product branch (`registry/community.ts:1380-1515`) with no `lienSaleGuard`; refused-lot disposal first (`:221-245`).
- Processing disposal: `registry/value-added-processing.ts:39-75`, no lien check.
- Forced-sale outlet: checks lien for a refused lot (`registry/market-channels.ts:714-720`).
- Instant-sale assertion: `isFruitInstantSaleBasis` (`perennial-blocks.ts:324-329`, `:1181-1185`).

## Findings

- **M-04** (Medium): donation/disposal bypasses the lien gate.
- **L-09** (Low): sale lien refusal has no enabling tool.

## Not verified

- Runtime outlet behaviour: **runtime not re-probed**.
