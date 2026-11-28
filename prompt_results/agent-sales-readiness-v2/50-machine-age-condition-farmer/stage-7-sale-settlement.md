# Stage 7 — Sale settlement

The machine sale tool uses the engine quote; caller price keys are ineffective but unreported.

**Verified `[SV][RP]`.** `sell_machine` (`tools/registry/machinery.ts:1502-1637`) quotes with `machineSaleQuoteCents(machine, state.clock)` at `:1555`, nets commission/transport at `:1556`, posts cash and gain/loss at `:1562-1611` and removes the asset at `:1613-1615`. Seed-1 probe (prompt 48) settled `planter_8row` with `priceCents:1` at gross 750,000c / proceeds 712,500c and no `ignoredArgs` echo.

**Fix.** Echo ignored price keys as in `sell_structure` (`tools/registry/structures.ts:189-192`).
