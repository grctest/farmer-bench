# Stage 7 · Dressing yield

**Lens question:** under `--seed 1`, compare lots with different yields; the
price gap must be real.

## What the code actually does

There is **no lot-carried dressing yield**. Dressing is a hard-coded share
inside each sale handler, and there are three authorities:

| Outlet | Dressing share | Source |
|--------|----------------|--------|
| `process_livestock` → inventory lot | **none (1.00)** | animal-care.ts:1332-1340 → `livestockProductLotAmounts` (animal-enterprises.ts:160): `quantity = head × weightKg / KG_PER_LB`; `value = basePrice × quantity` |
| Live auction book value | **0.74 for every species** | registry-livestock-depth.ts:162: `pricePerLb × weightLb × 0.74` |
| `send_to_processing` | **0.62 feedlot, 0.74 swine, 0.72 broiler**; sheep flat 20,000 c/head; beef/dairy state cull quote | markets.ts:1686-1724 |

All of these are inline numeric literals in tool handlers; none is exported,
named, observed or stamped on a lot. In `src`, "dressing" appears only in
comments and those payout-basis strings (markets.ts:1695/1700/1708,
registry-livestock-depth.ts:140).

Because the share is a constant per species, two lots of the same species cannot
have different dressing yields - the only lot-to-lot price variation comes from
weight and grade. The stage as written (compare lots with different yields)
cannot be exercised; the meaningful comparison is across outlets.

## What is broken or missing

### F-04 (high) · `process_livestock` mints carcass lots at full live weight

`livestockProductLotAmounts` converts live kg to lb and multiplies by the
catalog product price with no dressing share. For products whose catalog unit is
carcass weight (`graded-carcass` 210 c/lb "Provisional carcass anchor",
`meat-chicken` 130 c/lb "Broiler meat", `lamb` 180 c/lb) this overstates the lot
by 1/dressing ≈ 35–61%.

Seed-1 probe (one 600 kg head, direct call of the exported helper):

```
mint graded-carcass {"quantity":1323,"valueCents":277830}   processor 62%: 172225
mint meat-chicken    {"quantity":1323,"valueCents":171990}   processor 62%: 106616
mint lamb            {"quantity":1323,"valueCents":238140}   processor 62%: 147622
mint pork            {"quantity":1323,"valueCents":99225}    processor 62%:  61509
```

(`pork` is catalogued as "Pork (live)", so its 75 c/lb may legitimately be a live
basis; `graded-carcass`, `meat-chicken` and `lamb` are carcass products.)
The overvalued lot then settles through `sell_product`, where the grade haircut
applies but the missing dressing does not: the minted value is the cap and the
agent receives the overvaluation in cash.

**Fix:** publish one `DRESSING_SHARE_BY_PRODUCT` table and use it in
`livestockProductLotAmounts` (skip it for live-basis products such as pork) and
in every processor/auction payout.

### F-11 (medium) · Three dressing authorities, all unnamed magic numbers

The same 600 kg feedlot is valued at:
- `process_livestock`: 1323 lb × 210 = 277,830 c (no dressing);
- auction: 1323 lb × 210 × 0.74 = 205,592 c;
- processor: 1323 lb × 210 × 0.62 = 172,225 c.

That is a 61% spread between the highest and lowest outlet for the same animal.
The auction's flat 0.74 is also applied to layers and dairy cows, where it has no
meaning, and the sheep processor is the only species with a flat per-head payout.

**Fix:** define the shares once (per product/species), export them for the
observation and the quote tools, and assert that every outlet uses the same
value for the same product.

## Evidence

- `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`,
  `#KG_PER_LB`
- `src/farmbench/tools/registry/animal-care.ts` (`process_livestock`, lines
  1156-1524)
- `src/farmbench/tools/registry/markets.ts` (`send_to_processing`, lines
  1686-1724)
- `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`
- Probe: seed 1, `/tmp/opencode/probe-grade-tiers.ts` (arithmetic over the
  exported helper with 600 kg and the catalog prices).
