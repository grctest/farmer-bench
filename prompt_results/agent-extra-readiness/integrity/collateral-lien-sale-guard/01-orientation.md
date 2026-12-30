# 01 — Orientation

## What the docs promise

`lat.md/finance.md#Lender covenants and collateral` says covenants, collateral pledges and review windows turn lender terms into enforceable constraints on sales and cash. It names `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `checkLenderCovenants`, `covenantRemedy`, `borrowingBaseCents`, `eligibleCollateralCents`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard` and `lenderPackageStatus`. It states:

- Seven covenant names cover working capital, debt-to-NAV, current ratio, capex, new debt, insurance and collateral sales without consent, with `COVENANT_CHECK_DAY` = 306 and a 7-day cure window.
- A breached covenant is priced (`covenantRemedy`), posting a waiver fee and/or a rate step-up, then defaults after the cure day.
- "A pledged asset cannot be sold until a released lien is recorded."

`lat.md/land-water.md#Leases` adds that leased parcels can be pledged collateral and that `sell_land` asks the lien guard before pricing, refusing pledged collateral with `SALE_REQUIRES_LIEN_RELEASE`.

`lat.md/marketing-channels.md#Ecosystem markets` sets the wider context in which market sales touch pledged assets.

Earlier we read `README.md`: a 365-day, four-phase-per-day, deterministic, seeded run scored by net asset value.

## What the public tool surface exposes

| Need | Tool | Source |
|---|---|---|
| See lender/covenant/pledge state | `get_lender_status` | `src/farmbench/tools/registry/finance.ts:1572` |
| Make a lot pledgeable | `record_warehouse_receipt` | `src/farmbench/tools/registry/finance-credit.ts:1676` |
| Pledge | `pledge_collateral` (alias `record_collateral_pledge`) | `finance-credit.ts:957`, `:1723` |
| Pay off / release | `pay_off_lien`, `release_lien` (alias `record_lien_release`) | `finance-credit.ts:1211`, `:1088`, `:1735` |
| Sell | `sell_product`, `sell_spot`, `sell_direct`, elevator and machinery/land sale tools | `markets.ts:1372`, `market-channels.ts:857`, `logistics.ts:1564`, `structures.ts:258`, `leases.ts:1222` |
| Watch covenant deadlines | `get_upcoming_obligations` names `covenant_check` at day 306 | `finance.ts:283` |
| Observation alert | `lender:covenant` / `lender_covenant_check` | `src/farmbench/engine/observe-alerts.ts:1292-1313` |

## What the probe observed

- On a fresh seed-1 run `get_lender_status` returned `OK` with `covenants` (all seven rows), `covenantInputs`, `nextCovenantCheckDay: 306`, and `pledgedCollateral: []`.
- After a pledge the same call returned `pledgedCollateral: [{collateralId, valueCents, lienRelease, lienPayoff, pledged}]` and `pledgedCollateralIds`. Orientation for pledged assets is available through the lender readout.
- `get_inventory` (`src/farmbench/tools/registry/observe.ts:478`) returns the raw `state.inventory` rows with **no** lien/pledge badge. The "lot badge" the docs describe is not exposed by any read tool; an agent that inspects inventory cannot see that a lot is encumbered unless it also calls `get_lender_status` or attempts a sale.

## Status

- Pledge/lien state is observable via `get_lender_status`: **works**.
- Per-lot lien badge on inventory/storage readouts: **missing** (F4 in [findings-and-fixes.md](findings-and-fixes.md)).
