# Manure digester, power and nutrient chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Digester build, digestate application and power export exist as tools and digestate appears as an inventory row, but there is no digester card, feedstock gauge, settlement receipt, power meter or lien block path in the UI.

## What the prompt asks for

- The four-link chain understandable as one story: herd feedstock → digester → biogas cash + digestate lot → nutrients → power export.
- An honest build gate: herd minimum, one digester per farm, capital posted once.
- One annual flat biogas payment and exactly one digestate lot sized from the herd.
- Digestate as real inventory counted once in NAV, never relabelled as saleable grain.
- Spreading digestate through the normal soil-nutrient action, with N/P/K preview and no second credit.
- Power export blocked while the energy site is pledged, with a one-click release path.
- An AI trace of herd gate, build, settle, spread and lien block.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Digester card with herd gate | no | partial | no | `build_digester` form in `PlayScreen`; More tools in `GameScreen`; no herd gauge |
| Settlement calendar / biogas receipt | no | partial | no | `settle_energy_contracts` result text in `InboxCard`; no calendar |
| Digestate lot card with N/P/K | partial | partial | no | `HoldingsCard` aggregates inventory lots (quantity, value, lots) with no nutrient analysis |
| Spread digestate with preview | no | partial | no | `apply_digestate` form + `PreviewResults`; no before/after nutrient panel |
| Power export with meter and tariff | no | partial | no | `sell_power_export` / `settle_power_export` form; `get_power_status` prose in inbox |
| Lien block with release path | no | partial | no | Export refusal appears as tool error; `release_lien` is a separate unprompted tool |
| NAV breakdown counted once | no | no | no | `finance.navCents` is a single number; no breakdown UI |

## Gaps

- Nothing in the dashboard tells the digester story: no herd-vs-minimum gauge, no annual settlement countdown, no chain checklist.
- Digestate is indistinguishable from any other inventory lot in `HoldingsCard`; its N/P/K and "not grain" status are not shown.
- The power export card does not exist; the lien block is only readable after a failed export.
- NAV is one line in the HUD with no asset breakdown, so "counted once" cannot be inspected.
- `TurnContext` has no energy, digester or nutrient projection.

## Proposed UX

- **Digester card** (Holdings → Energy, visible early as a locked goal): herd gauge "120 / X head (15 short)", capital cost, condition, annual biogas amount, last/next settlement and a `one per farm` note.
- **Chain checklist:** Feedstock → Biogas → Digestate → Nutrients → Power, each link ticked with its receipt.
- **Settlement receipt:** year, flat biogas amount, digestate lot id/kg/value and the ledger line.
- **Digestate lot card** in inventory: kg, N/P/K analysis, book value, `Not a grain lot - cannot be sold as grain`, and `Apply to field`.
- **Application dialog:** field picker with current soil nutrient levels, quantity, N/P/K preview, handling cost and before/after estimate.
- **Power export card:** meter reading, kWh, tariff, amount due, lien badge (clear/pledged) and `Release lien` opening the lender flow.
- **NAV breakdown:** digester asset, digestate inventory and power receivable with `counted once` notes.
- **Primary flow:** herd reaches the gate → build once → annual settlement receipts → spread the lot → export power or see the lien block and release it.

## Data and server needs

- Add `energy` and `digester` projections to `TurnContext`: herd head/minimum, built state, condition, annualBiogasCents, lastSettlementDay, nextSettlementDay, digestate lot ids, meter kWh, tariff, exportable kWh, lien state and release enabling tool.
- Project digestate nutrient analysis `{n, p, k}` and a `saleable: false` flag on the inventory entry.
- Add a `navBreakdown` projection so each asset appears once with its value.
- Return structured `details` for settlement and export inbox entries.
- Keep biogas rate, digestate composition, tariff and lien rules engine-side.

## Accessibility

- Herd gauge pairs numbers with text ("120 of X head, 15 short"); units are explicit (head, kg, N/P/K kg, kWh, dollars).
- The chain view is a text checklist, not only icons; lien status is text + icon + colour.
- Dialogs trap focus and return it; receipts are announced.
- Reduced motion stops the digester animation; status text remains.

## Acceptance criteria

- [ ] A student can build a digester, see the annual payment and spread digestate without reading JSON or a tool name.
- [ ] The herd minimum is shown before the build and the gap is actionable.
- [ ] Only one digester can exist and capital is charged once.
- [ ] The biogas payment posts once per year and a second settlement is refused.
- [ ] Digestate appears as inventory, reaches NAV once, and cannot be relabelled as grain.
- [ ] Spreading digestate applies N/P/K through the normal nutrient system with no double credit.
- [ ] Power export is blocked while pledged and the release path is one click away.
- [ ] The whole chain repeats in a second year without double counting.

## Core dependencies (out of scope)

- Biogas rate, digestate nutrient composition and handling cost, power tariff, lien rules, settlement timing and NAV valuation are engine-owned; the UI presents them faithfully.
- Herd head count and manure volumes come from the livestock system; field nutrient levels come from the soil system.
- The lender's pledge and release authority belongs to the credit/lender system; the UI consumes its state.
