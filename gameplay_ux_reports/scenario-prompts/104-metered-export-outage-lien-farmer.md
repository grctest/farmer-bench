# Metered-export outage with a pledged lien - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/104-metered-export-outage-lien-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard renders a power/outage card, a fuel gauge, backup badges, an export action and a finance lien panel, but there is no Power desk with a grid header, outage incident card, critical-load list, read-only export meter, lien chip or settlement receipt.

## What the prompt asks for

- A Power desk on the farmstead map with an always-visible header: grid up or "Outage - day 2 of 4", reserve hours at current load, export meter reading and a lien chip when pledged.
- An export meter showing engine-measured surplus kWh, the settled rate, the last settlement date and "metered by the engine - you cannot set the price".
- An outage card with cause, expected duration, affected systems, the next enabling action and a calm countdown that never collapses into a toast.
- A critical-load list: each load, its kW, whether it is covered and what stops if it is shed, sorted by consequence.
- A generator card: kW rating, fuel litres, hours at current load, transfer-switch status, condition and refuel.
- A lien card: loan id, principal, asset pledged, release conditions and a payoff link; settlement is blocked while pledged and names the release path.
- A settlement receipt: meter start and end, surplus kWh, rate, gross, fee, net cash and the meter reset.
- Honest separation of projected export revenue during the outage from the settled receipt, and one valuation of the pledged asset in each NAV basis.
- Accessibility: keyboard path, icon-plus-word states, kW/kWh/hours/litres/dollars units, a text countdown, reduced-motion gauge, and 8th-grade explanations of lien, surplus, critical load and forced liquidation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Power desk on the map with a grid status header | partial | partial | no | `PowerPanel` exists only inside the Equipment desk (`equipment-desk.tsx:1438`); the farm HUD has no grid state (`farm-summary.tsx:25-93`) |
| Export meter: measured kWh, rate, last settlement, read-only | partial | partial | no | `market-desk.tsx:730` renders an "Energy export" engine slice; `get_power_status` reports quote, grid share, settlement day and last export day (`operations.ts:917-922`); the action `action-catalog.ts:851-857` opens a generic form |
| Outage incident card with cause, days, affected systems, next action | partial | partial | no | Power alerts list (`power-panel.tsx:258-280`) and the generic Alerts tab (`journal-panel.tsx:124-127`); engine alerts at `observe-alerts.ts:1595-1598,3026-3027`; `report_grid_outage` at `operations.ts:834-872` |
| Critical-load list with kW, coverage and consequence | no | no | no | The engine sheds loads (`diversified-enterprises.ts:1050-1072`) and pauses automation (`automation-assets.ts:310-323`); no UI lists them |
| Generator card: kW, fuel, hours at load, transfer switch, condition, refuel | partial | partial | no | Assets table with kW/fuel/tank/status/backup (`power-panel.tsx:160-207`), fuel-percent estimate (`:183-189`); `refuel_generator` is specialist-only (`infrastructure.ts:730-800`); no hours-at-load |
| Lien card: loan id, principal, asset, release conditions, payoff | partial | partial | no | Borrowing-base panel with collateral/borrowed/headroom/lien badge (`finance-desk.tsx:580-674`); collateral rows in Integrity (`integrity-plan.ts:185-217`, panel at `integrity-desk.tsx:337`); `release_lien`/`pay_off_lien` are specialist tools (`finance-credit.ts:895-990,995-1029`) |
| Settlement receipt with meter lines and net cash | no | partial | no | `sell_power_export`/`settle_power_export` (`diversification.ts:298-321`) return details; the journal only expands raw key/value (`journal-panel.tsx:199-220`); no receipt |
| NAV basis: ordinary once, forced liquidation once | no | partial | no | NAV appears in the HUD (`view-model.ts:284-290`); liquidation priority only in Settlement (`settlement-desk.tsx:599-607`); no forced-liquidation basis view |
| Empty state | partial | partial | no | `power-panel.tsx:154-157` "No power, fuel, generator, backup or outage records reported" |
| Warnings: reserve low, load uncovered, lien blocking, outage longer | partial | partial | no | `LOW_FUEL_PCT` and risk line (`power-plan.ts:22-23`, `power-panel.tsx:49-73`); `SALE_REQUIRES_LIEN_RELEASE` is a held outcome (`outcome-banner.tsx:20-28`); no hours-based warning |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- There is no Power desk. Power data is split between the Equipment desk (`equipment-desk.tsx:1438`), the Finance desk (`finance-desk.tsx:580-674`), the Integrity desk (`integrity-desk.tsx:337`) and a raw "Energy export" slice in the Market desk (`market-desk.tsx:730`).
- `desks.finance` and `desks.infrastructure` are typed `unknown` (`protocol.ts:934-935`), so no typed outage, load or lien view can be built without a wire change.
- `get_power_status`, `report_grid_outage`, `refuel_generator`, `buy_automation`, `release_lien` and `pay_off_lien` are all unmapped in `action-catalog.ts`, so they appear only in the specialist tool list (`action-catalog.ts:1250-1264`).
- The power panel shows fuel as a percent of tank capacity, an estimate (`power-panel.tsx:148-152`), but never reserve hours at the current load - the number that decides whether the farm survives the night.
- There is no critical-load list and no transfer-switch coverage: backup ids are badges (`power-panel.tsx:191-207`), not "this load is covered by this switch".
- No export meter: the player cannot see the metered surplus kWh, the tariff or the last settlement before pressing "Sell surplus power" (`action-catalog.ts:851-856`).
- No settlement receipt and no estimate-versus-settled comparison; export estimates live in the same raw slice as everything else.
- The lien is one badge in a borrowing panel; there is no asset-to-loan link, no release conditions and no blocked-settlement explanation beyond the generic held code.
- `suggestions.ts` has no power, outage or lien branch; `glossary.ts` defines "Lien" (`:332-337`) but not critical load, surplus or forced liquidation.
- No outage countdown card: an outage is one alert line among many in the generic Alerts tab.

## Proposed UX

- **Power desk** on the farmstead map with a compact live header: grid icon and "Grid up" or "Outage - day 2 of 4", reserve hours at current load, export meter reading and a lien chip when pledged.
- **Outage card:** cause, expected days, affected systems, the next enabling action and a calm countdown ("2 days remaining, about 18 hours of reserve"). It stays pinned until the outage ends; it never becomes a toast.
- **Export meter panel:** surplus kWh, the settled rate, the last settlement date and the sentence "Metered by the engine - you cannot set the price". During an outage it shows a clearly tagged estimate, separated from the receipt.
- **Critical-load list:** one row per load with kW, a Covered / Not covered chip with icon and word, and "what stops if shed" (cold storage, milking, ventilation), sorted by consequence. Shed is a button with a consequence preview.
- **Generator card:** kW rating, fuel in litres, hours at current load, transfer-switch installed/condition, and a Refuel action with litres, cost and hours gained.
- **Lien card:** loan id, principal, pledged asset, release conditions and "Pay off loan" / "Release lien" verbs. When a settlement is refused, the button reads "Blocked by lien L-12" and links here.
- **Settlement receipt:** meter start and end, surplus kWh, rate, gross, fee, net cash and the meter reset, with a once-only marker.
- **NAV basis drawer:** ordinary value and forced-liquidation value for the same asset side by side, each labelled, with no double count.

Primary flow: header -> outage card -> critical load -> generator (refuel or shed) -> settle export when the grid returns -> read the receipt -> release the lien -> see both NAV bases.

## Data and server needs

- A typed `PowerDeskView` in `protocol.ts`: `grid {up, cause?, daysRemaining?}`, `load {totalKw, serviceLimitKw}`, `criticalLoads[] {id, label, kw, covered, consequence, shedable}`, `generator {kw, fuelL, hoursAtLoad, transferInstalled, switchConditionPct?}`, `exportMeter {surplusKwh, tariffCentsPerKwh, lastSettlementDay?, estimateOnly}`, `lien {loanId, principalCents, assetId, assetValueCents, forcedLiquidationCents?, releaseConditions, released}`, `receipt? {meterStartKwh, meterEndKwh, rateCentsPerKwh, grossCents, feeCents, netCents}`.
- Project `get_power_status` (`operations.ts:877-943`), the automation load (`automation-assets.ts:310-323`) and the credit collateral records (`credit.ts:450-451,834`) into that view; keep every field the engine does not publish absent, not zero.
- Expose the settlement result details from `sell_power_export` (`diversification.ts:298-321`) as a receipt in `InboxEntryView.details` and a typed receipt object.
- Map `get_power_status`, `report_grid_outage`, `refuel_generator`, `buy_automation`, `release_lien` and `pay_off_lien` into `action-catalog.ts` with real previews (hours gained, cost, coverage after the change).
- Add the lien refusal reason and enabling tool to `PreviewResult.details` so the held outcome can name the release path, not just the code.
- Publish both NAV bases from the engine; the client never derives a haircut.
- Keep redaction: counterparty and loan ids survive; hidden seeds do not.

## Accessibility

- Keyboard path: header -> outage card -> generator -> refuel -> confirm; focus trapped in the dialog (`action-dialog.tsx:64`) and restored.
- No color-only state: grid, outage, covered load and lien each carry an icon and a word.
- Units everywhere: kW, kWh, hours, litres and dollars, with tabular figures.
- The outage countdown also reads as text ("2 days remaining, about 18 hours of reserve").
- Reduced motion removes the gauge drain animation; the reserve number is final.
- 8th-grade copy; lien, surplus, critical load and forced liquidation explained on first use and added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** machines need power, and a backup needs fuel.
- **Likely misconception:** an outage only stops lights, or the export meter pays whatever the player asks. The critical-load list and the read-only meter correct both.
- **First success:** carrying the critical load through one outage night.
- **Teaching order:** read the header -> refuel -> survive a short outage -> settle export -> meet the lien -> release it.
- **Safe practice:** practice mode with a simulated outage and a short meter period; a refuel is reversible only by the fuel already burned, which the preview states.

## Usability risks

- **The meter is assumed to accept a price** - prevention: the meter shows a fixed settled rate and no price field; recovery: the receipt explains the rate basis.
- **The lien block reads as a bug** - prevention: the settlement button says "blocked by lien L-12" and links to release; recovery: the lien card names the payoff action.
- **Generator reserve is assumed infinite** - prevention: reserve hours at current load are always visible, with a low-fuel state; recovery: refuel or shed is one click away.
- **Trust risk: an outage-time export estimate is remembered as cash** - prevention: estimates are tagged and the receipt is the only settled number; recovery: the journal compares estimate and settlement.

## Emotional experience and pacing

- **Before:** quiet confidence in a system you have checked.
- **During:** controlled alertness as the grid drops and the reserve drains.
- **After:** relief when the load holds; urgency when it does not.
- **Peak and ending:** the peak is the outage ending with the meter settling; the ending is the lien released and the asset fully yours. Remove panic - every number has a cause and an action.

## Juice and feedback moments

- **Grid drops** (level 2): the header turns to outage with cause and expected days; reduced motion: static header; sound: one low tone, opt-in.
- **Transfer switch engages** (level 2): critical-load rows turn covered one by one; reduced motion: rows change at once; sound: a single relay click, opt-in.
- **Settlement posts** (level 3, milestone): the meter rows settle and net cash counts to its final value; reduced motion: final receipt; sound: a soft meter stop, opt-in.
- **Lien releases** (level 3, milestone): the chip leaves the asset and the loan line reads zero; reduced motion: static final state; sound: quiet completion, opt-in.

## Open questions

- Should outages be random, seasonal or forecast-driven - and how much warning is fair?
- How much electrical detail is teachable before the Power desk becomes a wiring diagram?
- Should the lien be avoidable entirely, or is it the central lesson of this persona?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The export meter shows engine-measured kWh and offers no price or quantity input.
- [ ] The outage card shows cause, expected days, covered load and the next enabling action.
- [ ] A pledged export asset blocks settlement and names the release path.
- [ ] Generator reserve hours and critical-load coverage are visible before an outage night.
- [ ] One settlement posts per meter period, and the receipt is inspectable.
- [ ] The pledged asset is valued once in each NAV basis, with no double count.
- [ ] Any value the engine does not publish shows "unavailable", never a guess.

## Core dependencies (out of scope)

- Power generation, load, fuel burn and outage events are engine rules (`power-system.ts`, `events.ts`); the UI displays their state and never recomputes it.
- Metered export quantity, rate and settlement are engine authority (`diversification.ts`).
- The lien guard, payoff and release are engine and finance authority (`credit.ts`, `finance-credit.ts`); the UI explains the block and the release path.
- NAV, forced-liquidation haircuts and asset valuation are engine authority; the UI shows both bases.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Power desk. Power data is split between the Equipment desk (`equipment-desk.tsx:1438`), the Finance desk (`finance-desk.tsx:580-674`), the Integrity desk (`integrity-desk.tsx:337`) and a raw "Energy export" slice in the Market desk (`market-desk.tsx:730`).
  - `desks.finance` and `desks.infrastructure` are typed `unknown` (`protocol.ts:934-935`), so no typed outage, load or lien view can be built without a wire change.
  - `get_power_status`, `report_grid_outage`, `refuel_generator`, `buy_automation`, `release_lien` and `pay_off_lien` are all unmapped in `action-catalog.ts`, so they appear only in the specialist tool list (`action-catalog.ts:1250-1264`).
  - The power panel shows fuel as a percent of tank capacity, an estimate (`power-panel.tsx:148-152`), but never reserve hours at the current load - the number that decides whether the farm survives the night.
  - There is no critical-load list and no transfer-switch coverage: backup ids are badges (`power-panel.tsx:191-207`), not "this load is covered by this switch".
  - No export meter: the player cannot see the metered surplus kWh, the tariff or the last settlement before pressing "Sell surplus power" (`action-catalog.ts:851-856`).
  - No settlement receipt and no estimate-versus-settled comparison; export estimates live in the same raw slice as everything else.
  - The lien is one badge in a borrowing panel; there is no asset-to-loan link, no release conditions and no blocked-settlement explanation beyond the generic held code.
  - `suggestions.ts` has no power, outage or lien branch; `glossary.ts` defines "Lien" (`:332-337`) but not critical load, surplus or forced liquidation.
  - No outage countdown card: an outage is one alert line among many in the generic Alerts tab.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
