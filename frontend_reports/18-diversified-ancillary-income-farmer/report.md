# The diversified / ancillary-income farmer

## Verdict

Playable with manual fallback - the diversification, power-export and ancillary-income tools are registered, but Guided Farm has no agritourism, energy, digester, power or ancillary action, so every revenue path is Manual-only.

## Player loop

Host seasonal agritourism offerings with the required non-crop coverage, convert a field to solar/wind and settle its annual contract, build a digester when herd size allows and apply digestate, and record ancillary or custom work within the phase cap. Then reconcile structures, decommissioning liabilities, obligations and both NAV bases, and repeat a second offering/settlement cycle. Success is repeatable non-crop revenue with balanced labour and liabilities, not maximum crop yield.

## Required actions

- Orientation: `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`
- Agritourism: `offer_agritourism`
- Field-to-energy: `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export` or `settle_power_export`
- Biogas: `build_digester`, `settle_biogas_revenue`, `apply_digestate`
- Ancillary/custom work: `post_custom_offer`, `record_ancillary_income`
- Exit and NAV: `retire_enterprise`, `get_nav_breakdown`
- Supporting: `order_input`, worker actions, `inventory`, `sell_product`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Enterprise status | No | Yes | Agent can call | No portfolio card |
| Non-crop insurance status | No | Yes | Agent can call | Agritourism coverage gate is invisible |
| Obligations / NAV breakdown | Header NAV only | Yes | Agent can call | No liabilities view for decommissioning |
| Power status | No | Yes | Agent can call | No meter/export display |
| Offer agritourism | No | Yes | Agent can call | No season/headcount/coverage flow |
| Convert field to energy | No | Yes; field picker works | Agent can call | No Guided action or site card |
| Settle energy contracts | No | Yes | Agent can call | No annual settlement status |
| Sell / settle power export | No | Yes (two tools) | Agent can call | Canonical-vs-alias choice is not explained |
| Build digester | No | Yes; herd gate is engine-side | Agent can call | No herd-size prerequisite hint |
| Settle biogas revenue | No | Yes | Agent can call | No annual idempotency display |
| Apply digestate | No | Yes | Agent can call | No nutrient-return view |
| Post custom offer / record ancillary income | No | Yes | Agent can call | No offer board or phase-cap meter |
| Retire enterprise | No | Yes | Agent can call | No retirement preview or liability warning |

## Critical gaps

- No enterprise portfolio. `get_enterprise_status` is Manual-only, so the player cannot see current offerings, energy sites, digesters, contracts or decommission liabilities in one place.
- Agritourism has no booking/season flow: daily headcount, labour postings, standing-scaled gross and the >20-head insurance requirement are raw fields.
- Energy has no site card: converted fields, contract year, weather-derived revenue, once-per-year settlement and decommissioning liability are invisible. The two power-export tools are presented without saying which is canonical.
- Digester prerequisites are hidden: herd-size gate, structure cost, annual revenue idempotency and digestate handling cost only appear as form fields or error codes.
- Ancillary income has no offer board or cap meter; the dominance guard and late-liability costs are only visible after a rejection.
- `retire_enterprise` has no preview, so decommission liabilities can outlive the asset without warning.
- The AI cockpit cannot be aimed at a diversification-only strategy.

## Recommended UX

- Enterprise portfolio dashboard: one card per agritourism offering, energy site, digester and custom offer, with annual settlement buttons and status.
- Agritourism card: season, headcount, required non-crop policy, labour and gross.
- Energy site card: field, contract, meter/export, settlement status and decommission liability.
- Digester card: herd-size gate, structure, biogas revenue, digestate nutrient return.
- Ancillary cap meter and custom-offer board with posted rate/units and remaining phase cap.
- Retirement preview showing salvage/proceeds, remaining payables and NAV delta.
- Add these actions to a Guided "Enterprises" group with field and herd pickers.

## Priority

P1: enterprise portfolio and agritourism/energy settlement. P2: digester card and ancillary cap meter. P3: retirement preview and Guided group.

## Acceptance script

1. Open `/game`, start a farm, and read `get_enterprise_status` from Manual.
2. Buy a non-crop policy, then offer an agritourism event with a headcount above 20; confirm the policy gate.
3. Convert a field to energy, advance a year or the contract window, and settle the contract.
4. Build a digester (herd present), settle biogas revenue twice, and confirm the second settlement is rejected.
5. Apply digestate and check soil nutrient change in field status.
6. Post a custom offer and record ancillary income up to the phase cap; confirm the cap rejection.
7. Retire an enterprise; compare NAV and remaining obligations.
8. Repeat one offering and one settlement; verify no duplicate income.

## Core dependencies (out of scope)

- `retire_enterprise target=energy` clears `energySites` but leaves decommission liabilities in payables - known F18-01 (Medium).
- Energy and ancillary economics are engine/catalog contracts; the UI can only surface them.
- There is no diversified-enterprise opening preset.
