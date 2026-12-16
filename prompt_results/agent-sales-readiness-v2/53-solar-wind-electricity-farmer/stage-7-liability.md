# Stage 7 - Liability

- Status: **works** for retirement; **broken** for the structure-sale bypass.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` (1350), `#diversifiedDisposalProceedsCents` (424), `src/farmbench/tools/registry/structures.ts#structureInUse` (55).

## What works

- `retire_enterprise` (order 644+ in `diversification.ts`, dispatched at `:707`) pays disposal proceeds to cash, discharges each asset's own booked decommission payable once behind `decommissionDischargeOnceKey`, removes sites, structures and the field seam together, and refuses with `INSUFFICIENT_FUNDS` when cash plus proceeds cannot cover the payable (`:1379-1393`).
- The payable is a real liability in the ledger (booked at conversion), so NPV/NAV carries it even before retirement.

## What is broken

`structureInUse` (`structures.ts:55+`) guards perennial blocks, processing lines, post-harvest lines, inventory, fuel deliveries, housing and work orders, but not energy sites or digesters. The energy installation is an ordinary structure with a 60% resale value, so `sell_structure` can be called on it: the farm recovers 60% of capital, the `EnergySite` keeps earning (settlement defaults a missing structure to condition 100 at `diversified-enterprises.ts:897-898`), and the decommission payable survives. That is a double realization.

## Fix

In `structureInUse`, refuse when `structureId` matches an `energySites` or `digesters` id, with `enablingTool: 'retire_enterprise'` - mirroring the perennial/processing branches.
