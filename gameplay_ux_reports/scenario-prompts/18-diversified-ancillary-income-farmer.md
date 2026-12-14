# Diversified / ancillary-income farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/18-diversified-ancillary-income-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the catalog already offers agritourism, energy conversion, power export, digester, custom-job and ecosystem-credit actions, the Market desk shows energy-export and custom-hire engine slices, and the Power panel covers outage risk; but there is no portfolio board, offering calendar, insurance card, cap meter, retirement checklist or two-basis NAV strip.

## What the prompt asks for

- Survey the portfolio: offerings, sites and digesters, insurance prerequisites, capital needs and decommissioning liabilities before investing.
- Host visitors honestly: seasonal agritourism with headcount, coverage, labor and a weather-scaled gross clearly marked estimate until settled.
- Turn a field into energy: convert eligible land, settle the annual contract, and see the decommissioning liability as well as the revenue.
- Digest the herd: build a digester only when herd size allows, settle its revenue once, and return digestate nutrients to the soil.
- Sell your hours: post a custom offer and record ancillary income within phase and season caps, respecting owner availability.
- Reconcile the exit: retire an enterprise and see structures, disposal proceeds, remaining liabilities and both NAV bases.
- Repeat the cycle: a second offering and settlement without a duplicate annual payment.
- A portfolio board with Agritourism, Energy, Digester and Custom-work cards, a NAV strip, an offering calendar, a cap meter and a retirement checklist.
- Each card with status, estimated versus settled revenue, a liability chip, the next date and a one-line "what this needs".
- Warnings for no active non-crop policy above 20 heads, cap exhausted, annual settlement already posted, decommissioning still payable and metered-not-requested power.
- Never hide the liability a retirement leaves, that agritourism revenue is standing- and weather-scaled, or which of two power-export tools is canonical.
- Accessibility: a keyboard calendar with a text list, word-based status, units, a NAV table with a text total, reduced-motion settlement and 8th-grade explanations of ancillary, decommissioning, digestate and standing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four enterprise cards | no | no | no | Actions exist in `action-catalog.ts:843-899` (`energy`, `sell-power`, `digester`, `accept-job`, `agritourism`) but render as flat buttons in the market verb group |
| Offering calendar | no | no | no | No calendar for offerings; `CalendarStrip` serves only finance (`finance-desk.tsx:1071-1085`) and contractors |
| Insurance card with headcount gate | partial | partial | no | Policy records in the Finance desk (`finance-desk.tsx:1314-1424`); no card, coverage-vs-headcount view or gate explanation |
| Digester card with herd gate and digestate | partial | partial | partial | `build_digester` (`action-catalog.ts:859-864`); the herd gate is computed in `get_enterprise_status` (`diversification.ts:508-524`); `apply_digestate` exists (`diversification.ts:384-390`) but is not in the catalog |
| Cap meter | no | no | no | The cap is engine-owned (`ancillary-income.ts:54-65`) and reaches the client in `customHire.capCents` (`observe-views.ts:1389-1406`), but `SalesDeskView.customHire` is `unknown` (`protocol.ts:812`) and rendered raw (`market-desk.tsx:728`) |
| Retirement checklist | no | partial | no | `retire_enterprise` (`diversification.ts:644-721`); only bird culling is in the catalog (`action-catalog.ts:707-710`); no checklist |
| Portfolio NAV strip with both bases | partial | partial | partial | Finance NAV breakdown shows one basis (`finance-desk.tsx:773-794`); the season recap separates settled and estimated money (`season-recap.ts:139-163`) |
| Estimated versus settled revenue per stream | partial | partial | partial | `EngineSlice` dumps raw slices (`market-desk.tsx:718-731`); the sale estimate is generic (`sale-estimate.ts:12-33`) |
| Warnings per stream | partial | partial | no | Generic `context.alerts`/`deadlines` in `journal-panel.tsx`; nothing ancillary-specific |
| Journal/inbox per posting | partial | partial | partial | Generic turn receipts and inbox entries; no stream name or liability line |
| Empty state naming prerequisites | no | no | no | No portfolio empty state |

Legend: yes = the mode has a working surface for this requirement; partial = a generic or incomplete surface exists; no = nothing in that mode.

## Gaps

- There is no Enterprise portfolio board. The four streams have no card, status, liability chip or next date; they exist only as buttons in the market group of `GameScreen.tsx`.
- No offering calendar and no insurance card: the non-crop policy is a generic finance record, and the 20-head gate is only explained by the tool after refusal.
- No digester card with the herd gate, digestate balance or last settlement, even though `get_enterprise_status` already computes `herdHead`, `headShortfall` and `gateMet` (`diversification.ts:508-524`).
- No cap meter: `customHire.capCents` is projected to the client but typed `unknown` and shown as raw JSON-like text, so the student cannot see remaining room before accepting a job.
- No retirement checklist, so decommissioning payables and disposal proceeds are invisible until they hit NAV.
- The NAV strip shows one basis; `FinanceDesk` does not offer the forced-liquidation basis beside the ordinary one.
- `energyExport`, `customHire`, `assetSales`, `ecosystem` and `coopPatronage` are untyped sales slices (`protocol.ts:812-816`), and only their raw engine text is rendered.
- `power-panel.tsx` covers outage risk and backup, but it is buried in the Equipment desk (`equipment-desk.tsx:1438`) rather than tied to the energy stream that earns revenue.

## Proposed UX

- **Portfolio board (Office tab "Portfolio"):** four cards in a 2x2 grid with a NAV strip above and the calendar and cap meter below.
- **Stream card:** title, status chip, "Estimated $X / Settled $Y" lines, a liability chip ("decommissioning $8,000"), the next date and a one-line "what this needs" ("needs a non-crop policy"). A primary action plus a Details link.
- **Offering calendar:** a month strip of agritourism weekends and energy settlement dates, each day showing coverage and a policy icon; a text list repeats the same events.
- **Insurance card:** policy id, coverage, expiry and "Gates agritourism above 20 visitors".
- **Digester card:** herd gate ("needs 80 head, you have 64"), capacity, last settlement, digestate available and nutrient return, with Apply digestate and Settle biogas actions.
- **Cap meter:** a labeled bar - "Ancillary income $6,400 of $10,000 this season - $3,600 left" - plus the dominance-guard reason when a job is blocked.
- **Retirement checklist:** rows for structures, disposal proceeds, decommissioning payable, contracts, inventory and NAV effect; each row links to its action and a footer totals the net.
- **NAV strip:** cash, receivables, structure value, liabilities, ordinary NAV and forced-liquidation NAV, each bucket labeled as a table with a text total.
- **Primary flow:** notice a window -> open a card -> preview capital, coverage, expected revenue (estimate), liability and cap remaining -> confirm -> posting receipt, card update and journal line.
- **Empty state:** "No ancillary enterprises yet. Agritourism needs insurance; energy needs an eligible field; the digester needs livestock."

## Data and server needs

- Type `SalesDeskView.energyExport`, `customHire`, `assetSales`, `ecosystem` and `coopPatronage` in `protocol.ts:812-816`; `customHire` already carries offers, standing, `capCents` and `enablingTool` (`observe-views.ts:1389-1406`).
- Project a typed `portfolio` desk slice for agritourism events, energy sites and annual revenue, digesters and apiary colonies from `get_enterprise_status` (`diversification.ts:424-560`).
- Add `ancillaryCap` (earned cents, cap cents, basis phase or season, remaining) from `ancillary-income.ts:54-65`.
- Add `insuranceGate` (policy id, active, coverage, expiry, headcount threshold) and `digesterGate` (required head, current head, digestate kg, nutrient N/P/K).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for offerings and retirement with capital, coverage, expected gross, liability, cap remaining, disposal proceeds and NAV effect.
- Surface settlements in `InboxEntryView` so the receipt is inspectable after the toast; keep `redactSeeds` because revenue, caps and liabilities are not seeds.

## Accessibility

- The calendar has a keyboard grid and a text list of the same events.
- No color-only status: capped, covered, settled and retired each carry a word.
- Units everywhere: dollars, kWh, head, kg of digestate, with tabular figures.
- NAV buckets are a table with a text total, not only a stacked bar.
- Reduced motion removes the settlement count-up; the final value appears.
- Ancillary, decommissioning, digestate and standing are explained on first use (`glossary.ts:426` covers digestate only).

## Player mental model and learnability

- **Prerequisites:** a farm can earn from more than crops, and an asset can carry a liability.
- **Likely misconception:** ancillary income is free money. The insurance gate, the cap meter and the decommissioning line correct that: every stream has a prerequisite and a tail.
- **First success:** hosting one agritourism weekend and reading the settled receipt.
- **Teaching order:** agritourism with insurance, then energy with its liability, then the digester, then custom work with caps, then retirement.
- **Safe practice:** practice mode; offerings are seasonal and previewed, and a retirement can be previewed before confirm.

## Usability risks

- **Annual settlement is expected monthly** - prevention: the card says "pays once a year, next 30 Nov"; recovery: the receipt shows the year it covered.
- **The decommissioning liability is forgotten at exit** - prevention: the liability chip is on the card and repeated in the retirement checklist; recovery: the payable remains visible in NAV.
- **The cap is read as a target** - prevention: the meter shows a limit, not a goal, with the guard's reason; recovery: the next phase resets it.
- **Trust risk - agritourism gross is remembered as cash** - prevention: "estimated" on the offering and "settled" only on the receipt; recovery: the journal compares both.

## Emotional experience and pacing

- **Before:** curiosity about what else the farm could be.
- **During:** the pleasure of balancing a portfolio - insurance, dates, caps, liabilities.
- **After:** satisfaction when several streams post; caution when one carries a tail.
- **Peak and ending:** the peak is the first year the ancillary streams beat the crops; the ending is the retirement checklist and the NAV. Remove spreadsheet tedium: each card must answer "what now?" in one line.

## Juice and feedback moments

- **Offering posted** (level 2): the calendar day fills and the labor posting appears; reduced motion: static; sound: a small crowd murmur, opt-in.
- **Annual settlement** (level 3): the contract line settles and the net counts to its final value; reduced motion: final receipt; sound: a soft meter stop, opt-in.
- **Digester running** (level 2): the gas and digestate meters fill together; reduced motion: final meters; sound: a low hum, opt-in.
- **Enterprise retired** (level 2): the card closes and the remaining liability stays in amber; reduced motion: static; sound: one low note, opt-in.

## Open questions

- How many ancillary streams can a student hold before the board needs a filter?
- Should liabilities be netted into the headline NAV or always shown separately?
- Does agritourism teach more as a revenue line or as a labor-and-coverage puzzle?
- Is the digester gate better taught by refusing the build or by showing the shortfall before the button?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Agritourism above 20 heads is blocked without an active non-crop policy.
- [ ] Each annual settlement posts at most once per year.
- [ ] The ancillary cap and the dominance guard are visible before accepting a job.
- [ ] Energy conversion stops crop development and enters NAV once.
- [ ] Digestate application returns nutrients within setback and capacity rules.
- [ ] Retirement shows disposal proceeds, remaining payables and the NAV effect.
- [ ] Estimated revenue is visually distinct from settled revenue everywhere.
- [ ] Any value the engine cannot publish shows "unavailable", never a guess.

## Core dependencies (out of scope)

- Offering definitions, standing and weather scaling are engine and catalog models; the UI shows the estimate and the settled receipt.
- Energy output, export metering and annual settlement are engine authority; the UI displays posted values.
- Digester herd gates, biogas revenue and digestate nutrients are engine rules; the UI explains them.
- Ancillary caps, dominance and late liability are engine authority; the UI shows the remaining cap.
- Structure values, decommissioning liabilities and NAV are engine and scoring authority; the UI shows both bases.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - There is no Enterprise portfolio board. The four streams have no card, status, liability chip or next date; they exist only as buttons in the market group of `GameScreen.tsx`. - likely addressed - verify
  - No offering calendar and no insurance card: the non-crop policy is a generic finance record, and the 20-head gate is only explained by the tool after refusal.
  - No digester card with the herd gate, digestate balance or last settlement, even though `get_enterprise_status` already computes `herdHead`, `headShortfall` and `gateMet` (`diversification.ts:508-524`).
  - No cap meter: `customHire.capCents` is projected to the client but typed `unknown` and shown as raw JSON-like text, so the student cannot see remaining room before accepting a job.
  - No retirement checklist, so decommissioning payables and disposal proceeds are invisible until they hit NAV.
  - The NAV strip shows one basis; `FinanceDesk` does not offer the forced-liquidation basis beside the ordinary one.
  - `energyExport`, `customHire`, `assetSales`, `ecosystem` and `coopPatronage` are untyped sales slices (`protocol.ts:812-816`), and only their raw engine text is rendered.
  - `power-panel.tsx` covers outage risk and backup, but it is buried in the Equipment desk (`equipment-desk.tsx:1438`) rather than tied to the energy stream that earns revenue.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
