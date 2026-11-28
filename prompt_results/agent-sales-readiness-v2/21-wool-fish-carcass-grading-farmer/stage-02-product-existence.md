# Stage — Product existence

Audit lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

## What this stage checks

Are wool, fish and graded carcass catalogued and reachable by a public sale tool?

## Sources consulted (re-run)

`lat.md/catalog-domains.md`; `src/farmbench/catalog/data/products/livestock.json`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`

Design intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`.

## Verified result

PARTIAL — `wool` (113c/lb) and `graded-carcass` exist; no fish product row exists, so `sell_product` returns `UNKNOWN_ID`/rejects it. `sell_fish` is the only fish outlet.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Add a catalog fish SKU and let `sell_product` accept it as an alias of the pond sale.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
