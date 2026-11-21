# Stage 3 — Field-to-energy (solar / wind)

Converting a field to an energy installation is the capital leg of the diversified tree. The mechanics are genuinely wired (field seam, structure, NAV, once-per-year settlement), but the economics keep it out of reach of a seed-1 season, and the decommission liability is recorded without entering NAV.

## Intended behavior

`lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` says `convertFieldToEnergy` "records a solar/wind site on the field and as a structure (so NAV and forced-liquidation haircuts apply), stops crop development on that field via the `energyUse` seam, and records decommissioning liability", and `settleEnergyContracts` "pays contracted revenue at most once per year" (`src/farmbench/engine/diversified-enterprises.ts:267-409`). `lat.md/land-water.md#Land, leases, and water#Reconsidered land enterprises` distinguishes the `energyUse` seam from the conservation `enterpriseUse` seam. `lat.md/events-markets.md#Markets and risks#Contracts and futures` frames the annual settlement as a contract.

## What works now

- `convert_field_to_energy` and `settle_energy_contracts` are registered at phase `M/A/E` (`src/farmbench/tools/registry/diversification.ts:54-101`); fallback keys expose `fieldId`/`field_id` and `technology`.
- **Real conversion on an empty field:** rejects a standing crop (`FIELD_HAS_CROP`) and an existing site (`ALREADY_CONVERTED`) (`diversified-enterprises.ts:276-284`); computes `capital = acres × capitalCentsPerAcre` (`:289`), checks cash (`:290-292`), posts an `equipment`/`cash` ledger entry (`:296-304`), sets `field.energyUse` (`:316-324`), appends a `StructureState` with `resaleValueCents = 60%` of capital (`:331-341`), and stores an `EnergySite` with `decommissionLiabilityCents = 10%` of capital (`:305-315`).
- **Crops actually stop:** `createAgronomySystem` returns the field unchanged when `field.energyUse !== undefined || field.enterpriseUse !== undefined` (`src/farmbench/engine/agronomy.ts:412-420`), and the zone pass applies the same skip (`agronomy.ts:994-995`). `get_profit_levers` hides the crop lever only when no non-energy field remains (`src/farmbench/engine/profit-opportunities.ts:150-151`).
- **Structures enter NAV and haircuts:** `computeNav` sums `structure.resaleValueCents` (`src/farmbench/engine/scoring.ts:112-117`); forced liquidation applies the `structures` haircut (`scoring.ts:249-252`). The seed-1 NAV breakdown probe reports `structures: 6,500,000¢`.
- **Annual settlement is real and once-per-year:** `settleEnergyContracts` pays each due site's `annualRevenueCents`, posts `cash`/`other_income`, and stamps `lastSettledYearIndex`; a second call in the same year returns `ALREADY_SETTLED` (`diversified-enterprises.ts:358-409`).

## What is broken or missing now

- **DA-4 (High, STILL OPEN): unaffordable and anti-profit inside one year.** `ENERGY_ECONOMICS` is unchanged — solar 900,000¢/ac capital, 120,000¢/ac/yr revenue; wind 1,400,000¢/ac and 160,000¢/ac/yr (`diversified-enterprises.ts:69-78`) — a 7.5-year payback. The single seed-1 field is 40 acres (36,000,000¢ solar capital) against 10,000,000¢ opening cash, so the day-1 probe returns `INSUFFICIENT_FUNDS` (`:289-292`). A fixed 60% resale mark also destroys ~14,400,000¢ of NAV immediately on conversion. `get_profit_levers` offers only a generic caveat, "Capital enterprises may not pay back inside a 365-day attempt" (`src/farmbench/tools/registry/profit-levers.ts:35-38`), with no per-acre payback or one-year NAV delta.
- **DA-4 (residual): decommission liability is not a liability.** `decommissionLiabilityCents` is stored on the `EnergySite` (`diversified-enterprises.ts:314`) and range-checked by `assertDiversifiedState` (`src/farmbench/engine/state/invariants-extra.ts:180-213`), but it is never posted to `accounts_payable` and `outstandingObligationsCents` counts only `state.obligations`, `accounts_payable`, `taxes_payable` and mortgages (`src/farmbench/engine/scoring.ts:494-507`). It therefore never reduces either NAV basis.
- **DA-8 (residual): misleading no-sites code.** `settleEnergyContracts` returns `ALREADY_SETTLED` when there are no sites at all (`diversified-enterprises.ts:363-367`); the probe confirmed `ALREADY_SETTLED` on a fresh seed-1 run with zero conversions, conflating "nothing to settle" with "already done".
- **`FIELD_HAS_CROP` is a hard dead-end** (`diversified-enterprises.ts:279-281`) with no tool-side hint about harvesting/terminating the stand first.
- **Structures do not depreciate against revenue:** new energy/digester structures carry a fixed 60% resale and `condition: 100` (`diversified-enterprises.ts:331-341`), while machinery value is condition-adjusted via `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts:129-131`). Minor, but it flatters an already anti-profit capital entry.

## Exact fixes

1. Publish a per-acre payback/AIR band and a one-year `navDeltaCents` in `get_enterprise_status` and `get_profit_levers` (derive from `ENERGY_ECONOMICS` and the 60% resale mark), or add a lease/revenue-share variant with no up-front capital so a 365-day agent can rationally choose it.
2. Post `decommissionLiabilityCents` as a scheduled `accounts_payable` item on a published due day, or add a distinct diversified bucket to `outstandingObligationsCents` (`scoring.ts:494-507`) so it appears in `get_upcoming_obligations` and both NAV bases.
3. Change the no-sites result in `settleEnergyContracts` to `NO_ENERGY_SITES` / `PRECONDITION_FAILED` with `enablingTool: 'convert_field_to_energy'`.
4. Add a `TERMINATE_CROP_OR_WAIT` hint to `FIELD_HAS_CROP` data.
5. Value energy/digester structures with a condition-adjusted resale (reuse `resaleValueAtCondition`) instead of a fixed 60%.

**Evidence:** seed-1 day-1 `INSUFFICIENT_FUNDS` and no-sites `ALREADY_SETTLED` probes; `diversified-enterprises.ts:267-409`; `scoring.ts:112-117, 249-252, 494-507`; `agronomy.ts:412-420, 994-995`. See [findings-and-fixes.md](findings-and-fixes.md) DA-4, DA-8.
