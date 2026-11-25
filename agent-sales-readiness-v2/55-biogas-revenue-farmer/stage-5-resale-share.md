# Stage 5 — Resale share

`DIVERSIFIED_RESALE_SHARE = 0.6` now has a cash realization path: `retire_enterprise target='digester'` pays engine-derived proceeds from the digester's structure at its condition. This resolves v1's "book-only resale" finding, though the only route is divestiture.

## What works

- `diversifiedDisposalProceedsCents` (`src/farmbench/engine/diversified-enterprises.ts:357-370`) values a structure at `resaleValueCents × energyCapacityFactor(condition)`, the same condition factor energy sales use.
- `retire_enterprise target='digester'` (`src/farmbench/tools/registry/diversification.ts:501-554`) sums proceeds for the removed digester ids, posts `cash` debit / `other_income` credit, recomputes cash, removes the structures and clears `diversified.digesters`, and returns `realizedProceedsCents`. [[lat.md/enterprise-economics#Diversified enterprises]]
- The resale mark is set at build (`resaleValueCents = capital × 0.6`, `diversified-enterprises.ts:901-910`) and feeds NAV through `collectRawSums` (`src/farmbench/engine/scoring.ts:388-391`). [[lat.md/scoring#NAV and outcomes]]
- `retire_enterprise` is registered and reachable (`diversification.ts:371-378`; `src/farmbench/tools/registry.ts:172`).

## What is broken or missing for an AI agent

- **F-05:** there is no `sell_digester`/structure-sale tool that accepts a digester id; `sell_structure` (`src/farmbench/tools/registry/structures.ts:59-195`) could value it but is normally used for farmstead structures. The only cash route destroys the enterprise record.
- **F-04:** no committed scenario calls `retire_enterprise`, so the resale-cash path is source- and unit-verified but not runtime-evidenced.
- The handler does not echo the condition factor or book value used, so the agent cannot audit the quote.

## How to fix

1. Allow `sell_structure` to accept a digester/energy structure id and settle the engine quote without destroying the enterprise record, or document `retire_enterprise` explicitly as a disposal sale.
2. Add a disposal step to the biogas driver with `realizedProceedsCents` and NAV delta in the baseline.
3. Echo `grossCents`, `conditionFactor` and `bookValueCents` in the result.

## Evidence

`src/farmbench/engine/diversified-enterprises.ts:357-370,901-910`; `src/farmbench/tools/registry/diversification.ts:501-554`; `src/farmbench/tools/registry/structures.ts:59-195`; `src/farmbench/engine/scoring.ts:388-391`; [[lat.md/enterprise-economics#Diversified enterprises]] Probe unavailable (EIO), see F-10.
