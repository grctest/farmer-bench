# Stage 08 - Sale and outlet gates

Verdict: **Partially functional**. The dedicated fruit outlet prices from the lot's book value, honours the lien guard and carries the provisional marker - but donation/disposal bypasses the lien gate (M-04) and the sale refusal drops the enabling tool (L-09).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `sell_perennial_fruit` (`registry/perennial-blocks.ts:378`), order 150.55 (`:376`), `M/A/E`; schema keeps `lot_id`. |
| Reachable | pass | No prerequisite; inventory lot. |
| Executed | pass | `sellPerennialFruitLot` (`perennial-blocks.ts:1135-1258`): flower (`:1171-1173`), lot (`:1174-1180`), instant basis (`:1181-1185`), grade (`:1186-1191`), lien (`:1192-1195`), price (`:1196-1199`), revenue (`:1200-1207`). |
| Effective | pass | `round(valueCents / quantity)` from the lot's quality-adjusted, provisional-haircut book value; no external quote or caller price (`:1196`, `:1204`). |
| Observable | pass | Result reports price, revenue, grade and provisional fields (`:1236-1257`). |
| Settled | pass | One cash/crop_sales posting (`:1208-1220`); inventory consumed (`:1226-1230`); cash re-read (`:1231-1234`). |
| Repeatable | partial | Second sale fails; donation can still transfer a pledged lot (M-04). |

## Trace

- Tool/handler: `registry/perennial-blocks.ts:378-393` -> `perennial-blocks.ts:1135-1258`.
- Grade: `:296`, `:299`, `:1186-1191`.
- Lien: `:1192-1195`; guard `lender.ts:846-873` (enabling tool `:867-872`); registry drops it (`registry/perennial-blocks.ts:390`) - L-09.
- Price/settlement: `:1196-1220`.
- Provisional passthrough: `:1244-1255`.
- Disposal: `:1267-1328` at 2,500c (`:338`), no lien check.
- Donation: `registry/community.ts:1380-1515`, no `lienSaleGuard`; refused disposal `:221-245`.
- Processing disposal: `registry/value-added-processing.ts:39-75`, no lien check.
- Forced sale: lien checked (`registry/market-channels.ts:714-720`).
- Instant-sale assertion: `:324-329`, `:1181-1185`.

## Findings

- **M-04** (Medium), **L-09** (Low).

## Not verified

- Runtime outlet behaviour: **runtime not re-probed**.
