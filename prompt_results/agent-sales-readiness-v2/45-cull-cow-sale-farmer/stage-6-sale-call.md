# Stage 6 — Sale call

`manage_livestock action='sell'` is exposed, reachable through the dispatcher, and settles an engine quote. Caller prices and premium class assertions are refused or echoed as ignored.

**Works `[SV][RP]`.** The tool is registered in `tools/livestock/livestock.ts#livestockToolEntries` and dispatched through `LIVESTOCK_ACTION_HANDLERS.sell` (`registry-livestock.ts:2495-2503`). Provider schemas expose `action`, `herdId`, `head`, `animalIds`, `transport`, `transportHours`, `cullClass`, `monthsLate` (`tools/input-schema-fallbacks.ts:351,585,755,784,785`) and remove `priceCentsPerHead` (`:262`). A seed-1 probe with `priceCentsPerHead:99999999` returned `code:'OK'`, `priceSource:'cull-value-default'`, `priceCentsPerHead:120`, `ignoredArgs:['priceCentsPerHead']` and 335 cents net cash. Commission (`commissionBps:200`) and shrink are engine-owned; caller `commissionBps`/`shrinkPct` are echoed in `ignoredArgs`.

**Rejected args `[SV]`.** A caller `cullClass` with a discount >= the state class, or `monthsLate` earlier than state, is pushed to `rejectedCullArgs` (`:2191-2209`). Bad `head` (non-integer, <=0 or > herd head) returns `VALIDATION_ERROR` (`:2224-2230`).

**Caveat `[RP]`.** The economic effect on a prime layer cull is small (120 cents/head before transport); the value flow is real but thin. This is economics, not a wiring defect.
