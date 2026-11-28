# Stage 5 — Cull path

`sellLivestock` exposes a real live-animal sale, and `saleGateForHerd` enforces eligibility before any quote or cash.

**Verified `[SV]`.** `sellLivestock` (`tools/livestock/registry-livestock.ts:2151`) derives the engine quote (`:2175-2223`), calls `liveHeadSaleGateBlock` before ledger writes (`:2252-2254`), rejects dead ids (`:2268-2289`), posts cash (`:2344-2363`), removes head/value (`:2364-2371`) and records buyer reputation (`:2384-2396`). `liveHeadSaleGateBlock` reaches `livestockSaleGate` (`engine/livestock-sale-gate.ts:274-405`), which calls `saleGateForHerd` at `:360` and rejects dead ids at `:380-397`.

**Runtime `[RP]`.** A seed-1 sell of 1 head from `H-001` returned `OK`, 114c net after commission, `priceSource:'cull-value-default'`, `priceCentsPerHead:120` — the cull alone produces cash.
