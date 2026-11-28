# Stage 4 — Work-order binding

`MACHINE_IN_USE` binds to live work orders and blocks a sale explicitly, not as a warning.

**Verified `[SV]`.** `boundMachineIds(state.workOrders)` is consulted in the sell handler (`tools/registry/machinery.ts:1546-1552`), the cancel-order path (`:1377-1383`), the auction list/settle/relist paths (`machinery-auction.ts:50,157,412`) and the shop/configure paths. A bound machine returns `code:'MACHINE_IN_USE'` with `machineId` before any quote or ledger write. The literal is registered in `tools/tool-codes.ts:329`, so it is agent-visible as a rejection rather than a harness fault.

**Runtime `[RP]`.** Seed-1 opening state has no work orders, so the sell probe proceeded; the gate is source-verified on the live path.

**Fix.** None.
