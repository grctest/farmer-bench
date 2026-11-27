# Verification — fuel-logistics farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Overall verdict
- Technical support: **Partially functional** (orientation pass; purchase, reserves, delivery, burn, shock partial).
- Economic viability: **Not verifiable** — no fixed-seed protected price/stockout comparison.

## Gate summary
| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `refuelToolEntry` `machinery-logistics.ts:484` inside `machineryToolEntries` `registry/machinery.ts:690`; `registry.ts:181,189` |
| Reachable | pass | no caller price arg; catalog/shock/macro quote; `POWER_UNIT_REQUIRED` guard `:542-560` |
| Executed | pass | handlers → ledger/scheduled → `deliverDueFuel:844`; burn `machinery-system.ts:347` |
| Effective | partial | tiers/capacity/burn live; price divergence (F1) and ration bypass (F2) |
| Observable/recoverable | pass | low-fuel observations + enabling tools; horizon/capacity/funds codes |
| Settled/durable | partial | prepaid/inventory ledger once; dual cash authority (F3) |
| Repeatable/economical | not verifiable | ids unique per tick; no run |

## Symbol-location audit
All prompt-cited symbols resolved in current source; the prompt's warnings are confirmed: tier/discount/fee helpers live in `engine/fuel-pricing.ts:4,15,31` (not `machinery.ts`); `FUEL_TANK_RESERVE_L` `machinery.ts:1121`; `refuelToolEntry` `machinery-logistics.ts:484`; `deliverDueFuel` `machinery-system.ts:844`; `postWorkOrderCosts` `scheduler/index.ts:1691`; `rationedSupplyQuantity` `supply-shocks.ts:180`. No stale or absent symbols among those cited.

## Probe limitations
No runtime/test/provider probe; seed/ruleset/opening/horizon not re-probed (365-day horizon is design context). Line numbers from 2026-11-27 reads; parallel edits may shift them.
