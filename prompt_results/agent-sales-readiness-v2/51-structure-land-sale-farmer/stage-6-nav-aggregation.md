# Stage 6 - NAV aggregation

Question: `collectRawSums` structures bucket - is structure value realizable at all through a tool?

## What works

- The structures bucket sums `structureNavBasisCents(structure)` (`src/farmbench/engine/scoring.ts:454-461,826`), which is `fullResaleValueCents` plus the condition write-down - i.e. the condition-scaled resale.
- That value **is** realizable: `sell_structure` prices exactly `structureResaleValueAtCondition(structure)` (`src/farmbench/tools/registry/structures.ts:158-170`; `src/farmbench/engine/machinery.ts:554-568`) and pays it net of commission/transport. So the NAV structures bucket now has a live outlet for farm structures.
- Land is a separate NAV bucket (`landMarketValueCents`) and is realizable through `sell_land` at the engine quote.
- Registered infrastructure assets and manure facilities are audit sub-buckets of structures; infrastructure assets are not sold by `sell_structure`, but they have their own service/repair seams (`lat.md/land-water.md#Farm utilities`).

## What is broken or missing

- `sell_structure` realizes only `state.structures`; the audit sub-buckets (infrastructure assets, manure facilities) have no sale outlet, so part of the structures bucket remains unrealizable. Whether those assets are meant to be saleable is not documented; they do have repair/service paths.
- See FB-51-02 for the ledger-basis mismatch on the structure sale itself.

## Fix

Document the intentional non-saleable sub-buckets, or expose a disposal tool for infrastructure assets if they are meant to be realizable.
