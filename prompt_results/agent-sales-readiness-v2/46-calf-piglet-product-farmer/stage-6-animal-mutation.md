# Stage 6 — Animal mutation

Weaned young-stock lots avoid double write-off; a piglet lot can be minted but not sold.

**Verified `[SV]`.** `WEANED_LIVESTOCK_PRODUCTS` (`registry-livestock-sales.ts:162-165`) contains `weaned_lamb` and `weaned_piglet`; these lots never remove head again because the live animal was already written off at weaning. `process_livestock` (`tools/registry/animal-care.ts:1013+`) checks `animal.products.includes(productId)` against catalog animal data (`:1056-1066`); `animals.json:102` lists `piglet` for swine, so a piglet lot is mintable. `beef-calf` gets a wean-readiness gate at `animal-care.ts:1070-1097`.

**Gap `[SV]`.** After minting a piglet lot, `sell_product` rejects it at `registry-livestock-sales.ts:409-418`, leaving inventory stranded. There is no alternative piglet outlet (`WEANED_LIVESTOCK_PRODUCTS` contains `weaned_piglet`, not `piglet`).

**Fix.** Map `piglet` to swine and align the wean write-off sets so minting and selling use the same product identity.
