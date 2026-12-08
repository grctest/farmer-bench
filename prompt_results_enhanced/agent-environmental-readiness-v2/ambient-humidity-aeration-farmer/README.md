# Ambient-humidity aeration farmer - enhanced audit

Scope: re-verified the original aeration-lens audit (weather humidity -> equilibrium moisture -> aeration -> fan cost -> dryer fuel -> heat dockage -> settlement) against current `src/farmbench`, using the prompt's seven-stage checklist. Runtime was not re-probed; fixed setup for a future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

Original verdict: **Partially functional**. Enhanced verdict: **Partially functional** (unchanged).

Counts: confirmed 0, corrected 2, invalidated 0, new 0.

Top 3 issues in this area:

1. **F-52-M1 (Medium)** - with no persisted dryer the fuel component of drying is zero on *both* dry paths (`src/farmbench/tools/registry/storage.ts:998-999` and `:1101-1102`), and heat damage can never fire because effective drying air defaults to the 60 C ceiling (`storage.ts:897-911`, `src/farmbench/engine/drying.ts:1494-1502`). Drying is under-priced and effectively heat-free.
2. **F-52-L1 (Low)** - `aerateGrainLot` trusts caller-supplied air temperature/humidity, fan rate and exchange rate (`drying.ts:1703-1750`); only the storage tool currently sanitises them (`storage.ts:1232-1242`).
3. No new independent defect: weather-derived humidity (`weather.ts:467-498`), weather-only storage air (`storage-logistics.ts:276-309`), exponential equilibrium approach (`drying.ts:809-846`), fan-cost ledger posting (`drying.ts:1765-1777`) and the shared sale-grade gate (`drying.ts:970-1010`) all reproduced.
