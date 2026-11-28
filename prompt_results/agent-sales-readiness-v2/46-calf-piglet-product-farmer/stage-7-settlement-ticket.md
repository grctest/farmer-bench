# Stage 7 — Settlement ticket

For mapped products the settlement path posts real cash and quality-adjusted value; the path is unreachable for piglet.

**Verified `[SV]`.** `sellLivestockProduct` applies lot holds, residue tests (`:598-629`), withdrawal gates (`:589-595`), food-safety/tax/friction helpers, and posts a balanced cash/inventory entry with `recordSaleReputation` at `:1193`. `productQualityMultiplier` reaches the gross at `:980` and the result data at `:1231`. Buyer standing and grade both move payable cash.

**Runtime `[RP]`.** `beef-calf` reached the inventory check (`INSUFFICIENT_INVENTORY`, available 0), confirming the route; `piglet` never reached it (`INVALID_SALE` at species mapping).

**Fix.** No settlement change needed once the mapping is restored; add a regression probe that mints a piglet lot and asserts cash > 0 with `ignoredArgs` empty.
