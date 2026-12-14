# Manure digester, power and nutrient chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine has the whole chain - herd gate, one digester, flat annual biogas, a digestate lot, soil-path application and a lien-gated power export - but the dashboard exposes it as scattered catalog buttons and generic record lists, with no digester card, no chain view, no digestate lot card and no visible lien release path.

## What the prompt asks for

- One legible chain: herd feedstock -> digester -> biogas cash plus digestate lot -> field nutrients -> metered power export.
- An honest build gate: minimum herd head count, exactly one digester, capital posted once.
- A flat annual biogas settlement with a receipt, minting exactly one digestate lot sized from the herd.
- Digestate as real inventory, valued once in NAV, never relabelled as saleable grain.
- A trustworthy nutrient hand-off: spreading digestate is the normal soil-nutrient action, with no second credit and no typed nutrient value.
- Lien teaching: power export is blocked while the energy site is pledged, and the block names the release action.
- Guided Farm cards (digester, feedstock gauge, settlement calendar, digestate lot, spread action, power card), Manual tools, and an AI trace of the whole sequence.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build digester with herd gate and one-per-farm rule | no | partial | partial | `Build a digester` market chore in `action-catalog.ts:859-864`; engine gate in `diversification.ts:325-345`; no head count, cost or "one per farm" copy in the form |
| Feedstock gauge (head vs minimum) | no | no | partial | `digesterStatus` reports `herdHead`, `requiredHead`, `headShortfall`, `gateMet` (`diversification.ts:505-543`) but only inside `get_enterprise_status`, never projected to a desk |
| Annual biogas settlement calendar and receipt | no | partial | partial | `settle_biogas_revenue` exists (`diversification.ts:347-380`) but has no catalog entry; Manual reaches it only through the raw tool browser |
| Digestate lot card with analysis and "not grain" | no | partial | no | Generic lot passport in `storage-desk.tsx:82-141`; `digestate` glossary entry in `glossary.ts:422-426`; no nutrient analysis or saleability note |
| Spread digestate through the nutrient path | no | partial | partial | `apply_digestate` tool (`diversification.ts:381-419`); the Guided spread wizard targets `apply_manure` only (`manure-spread-wizard.tsx:59`) |
| Application preview: field, N/P/K, handling cost, before/after | partial | partial | no | Manure-only preview in `manure-plan.ts:160-179,241-304`; no before/after soil levels, no digestate branch |
| Power export with meter, tariff and lien badge | no | partial | partial | `Sell surplus power` chore (`action-catalog.ts:851-857`); `energyExport` is an untyped slice rendered generically (`market-desk.tsx:730`, `protocol.ts:814`) |
| Lien block names the release action | no | partial | no | Server refusal with `enablingTool: 'release_lien'` (`diversification.ts:82-95,109-124`); `release_lien` tool at `finance-credit.ts:895-900` has no catalog entry |
| NAV counts digester, digestate and power once | no | no | no | `navBreakdown` buckets records generically (`finance-plan.ts:441`); no digester, digestate or power-receivable line or "counted once" note |
| Chain view and journal link per step | no | no | no | No chain component; journal entries are generic (`journal-panel.tsx`) |

Legend: yes = the mode has a dedicated, legible surface; partial = reachable but generic, incomplete or raw; no = absent.

## Gaps

- `ManureDesk` (`manure-desk.tsx:187-469`) has no digester section at all: no build gate, no herd gauge, no condition, no settlement countdown.
- `build_digester` sits in the market verb list beside `Sell land`, so the player meets it as a commodity action, not as the start of a chain (`action-catalog.ts:843-864`).
- `settle_biogas_revenue`, `apply_digestate` and `release_lien` are missing from the catalog, so Guided Farm cannot reach them at all.
- `get_enterprise_status` already computes the herd shortfall, digestate lots, flat-revenue flag and settlement day (`diversification.ts:505-554`); none of it is projected into `TurnContext` or a desk view.
- `sales.energyExport` is `unknown` on the wire (`protocol.ts:814`) and is dumped through `EngineSlice` (`market-depth.tsx:614-638`), which truncates at 12 labelled facts and teaches nothing about meter, tariff or lien.
- `PowerPanel` covers outages and fuel (`power-panel.tsx:112-284`) but not export, tariff or collateral, and it lives on the equipment desk (`equipment-desk.tsx:1438`), far from the digester.
- A blocked export returns `SALE_REQUIRES_LIEN_RELEASE` in the inbox with no lien badge beforehand and no one-click release; the only lien display is the borrowing-base badge (`finance-desk.tsx:649-670`).
- Digestate appears in the storage lot list as an ordinary product row; nothing says it cannot be sold as grain or that its value is already in NAV.
- No component shows the same dollar counted once across cash, inventory and NAV, so the "no double counting" promise is invisible.

## Proposed UX

- **Digester card** in Holdings -> Energy, one card with four collapsible chain rows: `Herd feedstock`, `Digester`, `Biogas settlement`, `Digestate lot`, plus a fifth `Power export` row. Header shows `120 / 200 head · build ready` or `80 head short` and the capital cost; the card stays visible but locked before the gate.
- Chain rows are a text checklist with states `locked / ready / done / blocked`; each completed row carries its receipt link. This is the single surface that teaches the four links as one chain.
- **Build confirmation** restates herd, capital, upkeep and "your farm has one digester - this is the only one you can build", with capital and cash after.
- **Settlement receipt** modal: year, flat biogas amount labelled `flat annual contract`, digestate lot id, kg and value estimate, and one ledger line. A second settlement attempt this year shows `Already settled on day X` with the receipt.
- **Digestate lot card** inside Inventory: kg, N/P/K analysis, book value, `Not a grain lot - apply to a field or store it`, and one primary `Apply to field` button. The grain sale lot picker excludes digestate and explains why.
- **Application dialog:** field picker showing each field's current N/P/K, quantity selector bounded by the lot, a preview of N/P/K applied, handling cost, and before -> after soil bars. Confirm posts once; the lot shrinks and the field panel updates.
- **Power export card** on the same Energy screen: meter kWh, state tariff, amount due, `Settled day X` stamp, and a lien badge `clear / pledged`. When pledged, the primary button is disabled with `Release lien to export` and a secondary `Go to lender` link that opens the collateral tab with the site preselected.
- **NAV mini-ledger** at the bottom of the card: digester asset, digestate inventory, power receivable, each with `counted once` and a total that reconciles to the NAV bucket.
- **Primary flow:** card locked -> herd reached -> build -> settlement receipt -> lot appears -> apply to field -> export power -> lien block -> release -> export settles. Each step ends on the next row glowing `ready`.

## Data and server needs

- Add a typed `energy` desk slice to `DeskViews` (`protocol.ts:931-962`) carrying digester status: `installed`, `digesterId`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `annualRevenueCents`, `flatRevenue`, `settlementDueDay`, `lastSettledYearIndex`, `condition`, `digestateLots[{lotId, quantityKg, valueCents, nPct, pPct, kPct}]`, `decommissionLiabilityCents`.
- Promote `sales.energyExport` from `unknown` to a typed view: `exportKwh`, `tariffCentsPerKwh`, `creditCents`, `lastSettledDay`, and `lien: {pledged, collateralId, reason, enablingTool}` derived from `lienSaleGuard` (`lender.ts`).
- Project digestate nutrient analysis and `saleable: false` onto the storage lot view (`protocol.ts:838-858`).
- Surface the existing `settle_biogas_revenue` data (`flatCashCents`, `digestateCoproductCents`, `coproductInventoryCents`) in `TurnResult.details` so the receipt is itemised (`diversification.ts:361-377`).
- Add catalog entries and prefills for `settle_biogas_revenue`, `apply_digestate` and `release_lien`, grouped under an `Energy` domain rather than the generic market list.
- Add a NAV bucket for digester/digestate/power with a reconciliation residual, matching `navBreakdown` (`finance-plan.ts:441-478`).

## Accessibility

- The herd gauge pairs the bar with text: `120 of 200 head, 80 short`; never a bare fill percentage.
- Units are explicit on every row: head, kg, kg N/P/K, kWh, cents/kWh, dollars.
- The chain is an ordered text checklist with `aria-current` on the active step, not an icon strip.
- Lien status is text plus icon plus colour (`Pledged as collateral`, not only a red badge).
- Dialogs trap focus and return it to the initiating button; settlement receipts are announced through a polite live region.
- Reduced motion stops the digester fan/pulse animation and the chain tick animation; the state text and values remain.

## Player mental model and learnability

- **Prerequisites:** the student knows a herd produces manure and that a field accepts nutrient applications.
- **Likely misconception:** biogas pays monthly or per animal. The card must say `flat annual settlement` and show the next settlement date, not a rate per head.
- **First success:** pass the herd gate, build the one digester, and see one settlement post both the biogas cash and a digestate lot on the same receipt.
- **Teaching order:** herd gate, build once, annual settlement, spread digestate, export power, then the lien.
- **Safe practice:** the card is visible-but-locked before the gate, and the application dialog previews N/P/K and cost before any commitment.

## Usability risks

- **Expecting a second digester or a second payment** - prevention: `one per farm` copy on the card and a settled-this-year state; recovery: a link to the settlement receipt with its date.
- **Trying to sell digestate as grain** - prevention: the lot card states `not a grain lot` and the sale picker excludes it; recovery: the refusal offers `Apply to field` or `Store`.
- **Spreading without seeing the nutrient effect** - prevention: N/P/K applied, handling cost and before/after levels in the dialog; recovery: cancel leaves the lot and field untouched.
- **Exporting power while the site is pledged** - prevention: the lien badge sits on the power card before the attempt; recovery: `Release lien` is one click from the block.
- **Trusting a settlement that already posted** - prevention: the receipt is stamped with year and day and the button becomes `Settled`; recovery: the receipt explains the flat amount.

## Emotional experience and pacing

- **Before:** builder's ambition and curiosity about what manure can become.
- **During:** satisfaction as the four chain rows tick in order, then a pause at the lien.
- **After:** pride in a closed loop; the second year should feel routine, not lucky.
- **Peak and ending:** the first power-export settlement is the peak; the second-year repeat with no double counting is the ending. Remove the worry that the same dollar was counted twice.

## Juice and feedback moments

- **Chain link completes** (level 2): the row ticks with its receipt and a soft mechanical click, opt-in; reduced motion: instant check and text.
- **Annual settlement** (level 3): the biogas amount and the digestate lot appear together, the amount rolling to the settled value; reduced motion: final values; sound: cash plus a low fan hum, opt-in.
- **Spreading digestate** (level 2): the field nutrient bars rise as the lot quantity falls, both ending on settled numbers; reduced motion: instant values; sound: none.
- **Lien block** (level 1): the power card dims, the lien badge gains a lock icon and the release path is highlighted; reduced motion: same; sound: none.

## Open questions

- After one settlement, can a student see manure as three products, or does the chain need an explicit diagram?
- Should digestate have a market alternative, or is apply-only the honest design?
- How visible should the lender lien be before the player first hits it - badge always, or only at the export step?

## Acceptance criteria

- [ ] A student can build a digester, see the annual payment and spread digestate without reading JSON or a tool name.
- [ ] The herd minimum is shown before the build and the gap is actionable.
- [ ] Only one digester can exist and capital is charged once.
- [ ] The biogas payment posts once per year and a second settlement is refused with a receipt link.
- [ ] Digestate appears as inventory, reaches NAV once, and cannot be relabelled as grain.
- [ ] Spreading digestate applies N/P/K through the normal nutrient system with no double credit.
- [ ] Power export is blocked while pledged and the release path is one click away.
- [ ] The whole chain repeats in a second year without double counting.

## Core dependencies (out of scope)

- Biogas rate, digestate nutrient composition and handling cost, power tariff, lien rules, settlement timing and NAV valuation are engine-owned; the UI presents them faithfully.
- Herd head count and manure volumes come from the livestock system; field nutrient levels come from the soil system.
- The lender's pledge and release authority belongs to the credit/lender system; the UI consumes its state.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lien release card
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - `ManureDesk` (`manure-desk.tsx:187-469`) has no digester section at all: no build gate, no herd gauge, no condition, no settlement countdown. - still open
  - `build_digester` sits in the market verb list beside `Sell land`, so the player meets it as a commodity action, not as the start of a chain (`action-catalog.ts:843-864`). - still open
  - `settle_biogas_revenue`, `apply_digestate` and `release_lien` are missing from the catalog, so Guided Farm cannot reach them at all. - still open
  - `get_enterprise_status` already computes the herd shortfall, digestate lots, flat-revenue flag and settlement day (`diversification.ts:505-554`); none of it is projected into `TurnContext` or a desk view. - still open
  - `sales.energyExport` is `unknown` on the wire (`protocol.ts:814`) and is dumped through `EngineSlice` (`market-depth.tsx:614-638`), which truncates at 12 labelled facts and teaches nothing about meter, tariff or lien. - still open
  - `PowerPanel` covers outages and fuel (`power-panel.tsx:112-284`) but not export, tariff or collateral, and it lives on the equipment desk (`equipment-desk.tsx:1438`), far from the digester. - still open
  - A blocked export returns `SALE_REQUIRES_LIEN_RELEASE` in the inbox with no lien badge beforehand and no one-click release; the only lien display is the borrowing-base badge (`finance-desk.tsx:649-670`). - still open
  - Digestate appears in the storage lot list as an ordinary product row; nothing says it cannot be sold as grain or that its value is already in NAV. - still open
  - No component shows the same dollar counted once across cash, inventory and NAV, so the "no double counting" promise is invisible. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
