# Stage 5 — Sale call

`sell_machine` is exposed at order 45 and settles an engine-derived quote. Caller price keys are ignored but not reported.

**Verified `[SV][RP]`.** The handler (`tools/registry/machinery.ts:1502-1637`) is registered in `machineryToolEntries`; it rejects leased machines (`:1520-1530`), liened machines (`:1531-1545`) and in-use machines (`:1546-1552`), then computes `grossCents = machineSaleQuoteCents(machine, state.clock)` and nets 3% commission plus flat transport through `auctionSettlement` (`:1553-1557`). Seed-1 probe with `{machineId:'planter_8row', priceCents:1, priceCentsPerUnit:1}` returned `OK`, gross 750,000 and proceeds 712,500 — caller prices had no effect.

**Gap `[SV][RP]`.** Unlike `sell_structure` (`tools/registry/structures.ts:189-192`), the `sell_machine` handler does not collect or echo `ignoredArgs` for price-like keys; the probe's result data contained no `ignoredArgs` field. An agent cannot tell from the response that its price was discarded.

**Fix:** add an `ignoredArgs` array covering `price`, `priceCents`, `salePriceCents`, `priceCentsPerUnit` and `resaleValueCents` overrides.
