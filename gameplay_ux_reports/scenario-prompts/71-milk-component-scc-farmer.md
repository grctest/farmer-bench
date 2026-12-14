# Milk components, SCC and the cold chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/71-milk-component-scc-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk already shows tank temperature with teaching bands, dump share, lactation day, health and withdrawal, and the engine prices fat, protein and SCC, but the desk never shows SCC, components, dry-off economics or a milk sale ticket, and the milk sale is a generic form.

## What the prompt asks for

- **See the tank at a glance:** lactation stage, components, SCC, tank temperature, cooler state, withdrawals and the next action.
- **Run lactation well:** daily milk, milking frequency, the 305-day curve, dry-off timing and economics, and the parlor or robotic-milker prerequisite.
- **Understand components:** fat and protein, the Class III bases, premiums and penalties, and grade thresholds that become lot value and cash.
- **Hold SCC inside the premium gate:** schedule and run an SCC diagnostic, consume the result, treat mastitis, and know the discount, premium and rejection thresholds.
- **Protect the cold chain:** cool the tank, service the cooler, watch per-tick warming, dump shares and notices, and recover before a Night emergency.
- **Sell honestly:** collect milk in kg, mint a raw lot, and sell only when withdrawal, SCC and temperature gates pass - with the same thresholds at every outlet.
- **Compare strategies:** premium, high-SCC, warm-tank, withdrawn and missed-milking farms by dumped units, realized price, inventory, cash and NAV.
- **Screens:** tank strip, Lactation card, Components card, SCC card, Cold-chain card, milk sale ticket, season summary.
- **Never hide** a component penalty, an SCC discount, a dumped share or the reason a load is refused; if the sale cannot expose the true tank temperature, the ticket must say how temperature was checked.
- **Accessibility:** keyboard path, icon plus word for SCC band, temperature and withdrawal, units in kg/L/C/%/days/cents, a text summary for the temperature chart, reduced motion, plain explanations of SCC, components, dry-off and Class III pricing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tank strip: temperature, safe band, dump share | yes | partial | partial | Gauge with band label and teaching thresholds (`dairy-desk.tsx:143-162`; `dairy-plan.ts:22-41`); dump share text (`dairy-desk.tsx:53-58`, `:164-167`) |
| Tank strip: SCC, fat and protein | no | partial | partial | Row shape omits them (`dairy-plan.ts:74-88`); SCC only through `get_dairy_status` (`animal-care.ts:2305-2312`) or `milk_test` (`observability.ts:1570-1620`) |
| Lactation stage and 305-day curve | partial | partial | partial | Lactation day and calving due shown (`dairy-desk.tsx:175-190`); curve fraction exists (`dairy-operations.ts:144-152`) but is not drawn |
| Dry-off timing and economics | no | partial | no | `shouldDryOff` and `dryOffEconomics` (`dairy-operations.ts:1139-1150`, `:1531`); no UI, no catalog verb |
| Components, bases and grade thresholds | no | partial | partial | `milkGrade` with fat/protein/SCC reasons (`dairy-operations.ts:753-780`); `CALIBRATED_DAIRY` (`calibrated-livestock.ts:210-227`) |
| SCC card with history and thresholds | no | partial | partial | Thresholds 200/250/400 (`dairy-operations.ts:1172-1176`) and 750k reject (`calibrated-livestock.ts:226`); diagnostic (`herd-health-programme.ts:289-310`); no card |
| Mastitis treatment with withdrawal | partial | partial | partial | `dairy-treat-mastitis` catalog entry (`action-catalog.ts:334-342`); withdrawal chips (`dairy-desk.tsx:131-140`, `:197-203`) |
| Cold-chain card with warming history | partial | partial | partial | Temperature facts and bands (`dairy-desk.tsx:143-162`); cooling actions (`action-catalog.ts:314-332`); no per-tick history or projected dump share |
| Milk sale ticket with itemized adjustments | no | partial | partial | Settlement itemizes generic lines (`settlement-preview.ts:148-203`); milk lot carries protein only, not fat or SCC (`observe.ts:1880-1915`; `protocol.ts:646-680`) |
| Same gates at every outlet | no | yes | partial | `MILK_ALTERNATE_OUTLETS` and one shared outlet gate (`dairy-operations.ts:843-880`, `:905-990`); sale path `registry-livestock-sales.ts:938-990` |
| Season comparison of dairy strategies | no | no | no | Generic `SeasonRecap` (`season-recap.tsx:50`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- **No SCC anywhere on the Dairy desk.** `DairyHerdRow` (`dairy-plan.ts:74-88`) carries tank temp, dump share, cooler state, lactation day, calving due, product units, withdrawal and health - but not `scc`, `milkFatPct` or `milkProteinPct`, even though `DAIRY_KEY` names `scc` and `mastitisCases` only to decide whether a herd is dairy-capable (`dairy-plan.ts:100-104`). The player can only see SCC by running a tool and reading the result.
- **No price on the strip.** The summary badge shows milk units but no price per unit (`dairy-desk.tsx:244-249`); the engine has Class III pricing and component adjustments (`dairy-operations.ts:1225`, `:1316`), so the prompt's "more litres is not more money" misconception cannot be corrected at the point of decision.
- **No Components card.** The 3.1% protein and 3.8% fat bases with their per-pound adjustments (`calibrated-livestock.ts:217-220`) are never shown with the resulting premium or penalty.
- **No SCC card or history sparkline.** The diagnostic result is a one-off tool outcome (`herd-health-programme.ts:289-310`) and the threshold bands are unlabelled in the UI.
- **No cold-chain card beyond the gauge.** The per-tick warming model (`dairy-operations.ts:204-249`) and the dump share curve (`:642`) are not charted; the two paid actions sit as generic buttons in the action list (`dairy-desk.tsx:205-227`, `:314-342`) without their cost before opening the dialog.
- **No dry-off verb or economics.** `dryOffEconomics` (`dairy-operations.ts:1531`) and `shouldDryOff` (`:1139-1150`) have no catalog entry (`action-catalog.ts:302-352`).
- **The milk sale is a generic form.** `sell` -> `sell_product` (`action-catalog.ts:446-451`) opens the schema form; there is no tank-to-lot-to-outlet flow, no acceptance preview and no discount explanation on the ticket. `GrainSaleWizard` is grain-framed (`grain-sale-wizard.tsx:15`, `:68-90`) and its estimate has only base/haircut rows (`sale-estimate.ts:10-53`).
- **The ticket cannot itemize SCC or fat.** `SaleableLotObservation` projects `proteinPct` but not `fatPct` or `scc` (`observe.ts:1880-1915`), and `SaleableLotView` mirrors that (`protocol.ts:646-680`); the settlement lines exist in the details but the player-facing lot row cannot explain a milk discount by its cause.
- **Temperature authority is now honest in the engine.** The sale path uses the unclamped head-weighted tank temperature (`dairy-operations.ts:490-530`; `registry-livestock-sales.ts:938-945`), so the old MC-01 "clamped gate" caveat is no longer true in this source - the remaining gap is that the ticket does not state which temperature gate it checked.
- **Mastitis pressure is invisible.** Missed milkings, SCC uplift and bedding staleness feed mastitis (`dairy-operations.ts:993-1040`; `lat.md/livestock.md:105`), but the desk shows only the withdrawal.
- **Glossary is thin.** SCC is defined (`glossary.ts:207-213`); components, Class III pricing, dry-off and dump share are not.

## Proposed UX

- **Tank strip (always visible):** litres/kg in the tank, temperature with band word, SCC badge with band word and price effect, fat/protein chips, days to dry-off, withdrawal chip, cooler icon - each with an icon and a word, and a "Sell milk" primary verb when the gates pass.
- **Lactation card:** days in milk, curve position drawn as a small line with a text summary, milking frequency, and a dry-off row with "Suggested day 305 - saves $X in feed, costs Y kg milk" and a confirm.
- **Components card:** fat and protein with their bases, the per-unit adjustment and the resulting premium or penalty, and the grade threshold line ("Premium if fat >= 3.8 and protein >= 3.1 and SCC < 200k").
- **SCC card:** the last result with day and skill, a bounded sparkline, the three threshold bands as labelled rows (elevated 200k, mastitis 250k, reject 400k; settlement reject 750k), the next diagnostic due, and one "Run SCC check" action.
- **Cold-chain card:** the last ticks as a text-first table with a chart toggle, the dump share if the tank stays warm, and two paid actions with their cost before opening the dialog.
- **Milk sale ticket:** litres, grade, base price, fat adjustment, protein adjustment, SCC adjustment, temperature check (with how it was checked), fees and net - each line marked estimate or settled; a refused load shows the threshold it crossed and the release.
- **Primary flow:** Dairy desk -> tank strip -> if warm, service the cooler with the cost shown -> run an SCC check if the badge is in the discount band -> treat mastitis if needed -> collect milk -> sell with the itemized preview -> the ticket posts and the journal names any discount.
- **Season summary:** realized price per unit, dumped units, premium/standard/utility load counts and the cash/NAV split, separating technical support from economic viability.
- Empty state: "No milk in the tank. Milk your herd during the milking window to fill it."

## Data and server needs

- Extend `DairyHerdRow` and `dairyHerdRows` (`dairy-plan.ts:74-203`) with `scc`, `milkFatPct`, `milkProteinPct`, `mastitisCases`, `missedMilkings`, `milkingsPerDay`, `coolerCapacityCPerTick` and `dryOffDueDay` from the existing herd observation (`observe.ts` dairy rows) - no new engine truth is needed.
- Add `fatPct` and `scc` to `SaleableLotObservation` (`observe.ts:1880-1915`) and `SaleableLotView` (`protocol.ts:646-680`) so a milk ticket can name each adjustment.
- Project the component pricing breakdown (base, fat, protein, SCC, grade) from `dairy-operations.ts:1200-1330` into the sale preview details rather than only the net.
- Return the dry-off economics (`dryOffEconomics`, `dairy-operations.ts:1531`) in the action preview for a new `dry-off` catalog verb.
- Expose the tank warming projection (`nextTankTempC`, `dairy-operations.ts:204-249`) and the dump share at the current and next tick so the card can show "if the cooler stays down: 30% dumped".
- State on the ticket how temperature was checked: with the unclamped sale authority (`registry-livestock-sales.ts:938-945`) it can say "tank temperature checked at sale" instead of the old clamp caveat.

## Accessibility

- Keyboard: tank strip -> card -> dialog -> confirm; focus trapped in the dialog (`action-dialog.tsx:64`) and restored on close.
- SCC band, temperature band and withdrawal each carry an icon and a word, never colour alone (`dairy-plan.ts:29-41` is the pattern).
- Units always: kg, L, °C, %, days, cents; tabular figures for counts and money (`animals-desk.tsx:179`).
- The temperature and SCC history have a text summary and a table toggle.
- Reduced motion removes gauge animation; the settled value is always text. Sound is opt-in.
- Copy: 8th-grade; SCC, components, dry-off and Class III pricing explained on first use and linked to the glossary.

## Player mental model and learnability

- **Prerequisites:** milk comes from lactating cows; quality affects price; a warm tank spoils milk; a treated cow's milk is withheld.
- **Likely misconception:** "more litres always means more money." Components, SCC and temperature set the price per litre; the sale ticket must lead with net and show each adjustment, and the first discounted load must be explained on the ticket, not after it.
- **First success:** collecting and selling a load with a clean, itemized ticket.
- **Teaching order:** tank and milking -> a sale -> components -> SCC and mastitis -> the cold chain -> dry-off.
- **Safe practice:** practice herd; the tank can be cooled any time; a sale is previewed and can be cancelled before commit.

## Usability risks

- **Litres are read as money** - prevention: the tank strip shows price per unit next to litres; recovery: the ticket itemizes the difference.
- **SCC is read as a health score, not a price gate** - prevention: the SCC badge shows the threshold band and the price effect; recovery: the history and the diagnostic result.
- **A warm tank is not noticed until the dump** - prevention: temperature and the projected dump share are always on the strip; recovery: service or emergency cool with the cost shown.
- **Trust risk: the sale gate checks a temperature the player cannot see** - prevention: the ticket labels how temperature was checked; recovery: the cold-chain history shows the real tank temperature.

## Emotional experience and pacing

- **Before:** the calm of a good milking routine.
- **During:** attention at the tank and the SCC card, a sharp decision when the cooler fails.
- **After:** satisfaction at a premium ticket; annoyance at a discount the ticket explains.
- **Peak and ending:** the first premium load is the peak; the season summary of price per litre is the ending. Remove the feeling of being cheated: every discount has a named cause and a next step.

## Juice and feedback moments

- **Milk collected** (level 2): litres fill the tank gauge and settle on the collected amount; reduced motion: final gauge; sound: a soft milk pour, opt-in.
- **Premium ticket** (level 3, milestone): the net counts up line by line and settles; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Cooler alarm** (level 2): a calm amber card with the dump share and the two actions; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should SCC be shown as one herd number or per-cow, at each detail level?
- Is the dry-off decision best taught by economics or by a welfare note?
- How much of the component pricing should the student see before the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The tank strip always shows temperature, SCC band and withdrawal state before a sale.
- [ ] The sale ticket itemizes component and SCC adjustments and marks each as estimate or settled.
- [ ] A warm tank shows the projected dump share and the cost of cooling or servicing before the player decides.
- [ ] Withdrawal, SCC and temperature gates block the sale identically at every outlet, and the refusal names the release.
- [ ] Worker skill affecting price is shown as a line on the ticket.
- [ ] Dry-off shows its economics before it is confirmed.
- [ ] The season summary separates technical support from economic viability.

## Core dependencies (out of scope)

- Lactation curves, component derivation, SCC pricing factors, tank warming and dump shares, milk settlement and grade thresholds are engine-owned (`dairy-operations.ts:1172-1330`; `calibrated-livestock.ts:210-227`); the UI displays their results.
- The sale path's temperature authority is engine state (`registry-livestock-sales.ts:938-945`); the UI only states how it was checked.
- If the engine does not publish a per-lot SCC or fat value, the UI shows an honest unavailable line rather than estimating one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): welfare breakdown; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; ~75 code sentences.
- **Still open:**
  - **No SCC anywhere on the Dairy desk.** `DairyHerdRow` (`dairy-plan.ts:74-88`) carries tank temp, dump share, cooler state, lactation day, calving due, product units, withdrawal and health - but not `scc`, `milkFatPct` or `milkProteinPct`, even though `DAIRY_KEY` names `scc` and `mastitisCases` only to decide whether a herd is dairy-capable (`dairy-plan.ts:100-104`). The player can only see SCC by running a tool and reading the result.
  - **No price on the strip.** The summary badge shows milk units but no price per unit (`dairy-desk.tsx:244-249`); the engine has Class III pricing and component adjustments (`dairy-operations.ts:1225`, `:1316`), so the prompt's "more litres is not more money" misconception cannot be corrected at the point of decision.
  - **No Components card.** The 3.1% protein and 3.8% fat bases with their per-pound adjustments (`calibrated-livestock.ts:217-220`) are never shown with the resulting premium or penalty. - likely addressed - verify
  - **No SCC card or history sparkline.** The diagnostic result is a one-off tool outcome (`herd-health-programme.ts:289-310`) and the threshold bands are unlabelled in the UI.
  - **No cold-chain card beyond the gauge.** The per-tick warming model (`dairy-operations.ts:204-249`) and the dump share curve (`:642`) are not charted; the two paid actions sit as generic buttons in the action list (`dairy-desk.tsx:205-227`, `:314-342`) without their cost before opening the dialog.
  - **No dry-off verb or economics.** `dryOffEconomics` (`dairy-operations.ts:1531`) and `shouldDryOff` (`:1139-1150`) have no catalog entry (`action-catalog.ts:302-352`).
  - **The milk sale is a generic form.** `sell` -> `sell_product` (`action-catalog.ts:446-451`) opens the schema form; there is no tank-to-lot-to-outlet flow, no acceptance preview and no discount explanation on the ticket. `GrainSaleWizard` is grain-framed (`grain-sale-wizard.tsx:15`, `:68-90`) and its estimate has only base/haircut rows (`sale-estimate.ts:10-53`).
  - **The ticket cannot itemize SCC or fat.** `SaleableLotObservation` projects `proteinPct` but not `fatPct` or `scc` (`observe.ts:1880-1915`), and `SaleableLotView` mirrors that (`protocol.ts:646-680`); the settlement lines exist in the details but the player-facing lot row cannot explain a milk discount by its cause.
  - **Temperature authority is now honest in the engine.** The sale path uses the unclamped head-weighted tank temperature (`dairy-operations.ts:490-530`; `registry-livestock-sales.ts:938-945`), so the old MC-01 "clamped gate" caveat is no longer true in this source - the remaining gap is that the ticket does not state which temperature gate it checked.
  - **Mastitis pressure is invisible.** Missed milkings, SCC uplift and bedding staleness feed mastitis (`dairy-operations.ts:993-1040`; `lat.md/livestock.md:105`), but the desk shows only the withdrawal.
  - **Glossary is thin.** SCC is defined (`glossary.ts:207-213`); components, Class III pricing, dry-off and dump share are not. - likely addressed - verify
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
