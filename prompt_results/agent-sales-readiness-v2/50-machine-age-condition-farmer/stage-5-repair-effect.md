# Stage 5 — Repair effect

Repairs improve condition in live state but **reduce** NAV on opening-fleet machines while reporting a positive gain. This is the decisive finding.

**Verified `[SV][RP]`.** `repairMachine` (`engine/machinery.ts:366`) writes condition through `withRecomputedResale` (`:453-466`). `repairValueGainCents` (`:896-909`) compares `realisticResaleValueCents(machine, restored)` to `realisticResaleValueCents(machine, current)` and `repairNetNavCents` (`:912-920`) subtracts cost; both are published by `tools/registry/machinery-repair.ts:397-398`. Seed-1 probe: repairing `utility_tractor_75` from condition 65→90 changed live `resaleValueCents` 1,800,000→467,308 (−1,332,692) while the tool reported `valueGainCents:129,808`, `netNavCents:-320,192` and charged 450,000c. Actual NAV including cash cost fell by about 1,782,692c.

**Fix.** Derive the reported gain from the persisted pre-write `resaleValueCents`, and align opening-fleet valuation with `realisticResaleValueCents` so repairs compound rather than collapse NAV.
