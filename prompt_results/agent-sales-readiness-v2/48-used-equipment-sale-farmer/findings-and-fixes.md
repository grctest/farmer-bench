# Findings and fixes — used-equipment-sale farmer

**Evidence legend.** `[SV]` source-verified. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed reference artifact. No live provider invoked.

## F-01 — HIGH (open): condition-write basis mismatch collapses NAV on repair
`[SV][RP]` Opening-fleet `resaleValueCents` is condition-only (utility tractor: 1,800,000 = full 2,769,231 × 65%), but `withRecomputedResale` (`engine/machinery.ts:453-466`) writes the haircut basis (467,308 after condition 90). `repairValueGainCents` (`:896-909`) reports +129,808 from two hypothetical haircut values, while actual state resale fell 1,332,692 and cash cost 450,000.
**Fix:** stamp opening fleet and new purchases on one basis; compute reported gain from the persisted pre-write `resaleValueCents`; assert NAV delta equals reported delta in a regression test.

## F-02 — MEDIUM (open): caller price keys silently ignored on `sell_machine`
`[SV][RP]` Handler `tools/registry/machinery.ts:1502-1637` never collects `ignoredArgs`; seed-1 probe with `priceCents:1` settled at the engine quote with no `ignoredArgs` field.
**Fix:** mirror `sell_structure`'s ignored-arg reporting (`tools/registry/structures.ts:189-192`).

## F-03 — LOW (open): no machinery sale opportunity in `buildObservation`
`[SV][RP]` Seed-1 `sales` slice had only `energyExport`; valuation data is reachable only via `get_machinery_status`.
**Fix:** publish a machinery sale row with `enablingTool:'sell_machine'`.

## Now fixed (not counted as open)
- `resaleValueAtCondition` / `fullConditionValueCents` are live settlement callers (`engine/machinery.ts:400,395`, `machineSaleQuoteCents:1511`).
- `sell_machine` posts cash and balanced book/gain/loss entries (seed-1 probe).
- `MACHINE_IN_USE` blocks work-order-bound machines explicitly (`tools/registry/machinery.ts:1546-1552`).
- `sellMachine` (`engine/equipment-acquisition.ts:83`) removes the asset without double-crediting cash.

## Runtime status
F-01/F-02/F-03 `[RP]` executed with local Bun 1.4.5 on `seed:'1'`; `[CA]` lens delta is a proxy transform (stage 8).
