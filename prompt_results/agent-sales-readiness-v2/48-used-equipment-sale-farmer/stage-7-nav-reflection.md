# Stage 7 — NAV reflection

A sale removes the machine from the scored bucket and adds cash; a repair currently reduces NAV while reporting a gain.

**Sale path `[SV][RP]`.** Removing the machine from `state.machinery.machines` (`tools/registry/machinery.ts:1613-1615`) removes its `resaleValueCents` from `collectRawSums` (`engine/scoring.ts:549-552`); cash is posted at `:1564-1572`. Net NAV moves by cash − resale plus the gain/loss lines.

**Repair path `[SV][RP]`.** Seed-1 repair of `utility_tractor_75` (conditionGain 25, cost 450,000) changed state resale 1,800,000 → 467,308 (−1,332,692) while the tool reported `valueGainCents:129,808` and `netNavCents:-320,192`. Actual NAV delta including cash cost is about −1,782,692. Cause: `withRecomputedResale` (`engine/machinery.ts:453-466`) applies the haircut basis to a machine whose opening value was condition-only, while `repairValueGainCents` (`:896-909`) compares two haircut-basis values.

**Fix.** Unify the basis at opening and on condition writes; derive reported gain from the persisted pre-write `resaleValueCents` so observation and NAV agree.
