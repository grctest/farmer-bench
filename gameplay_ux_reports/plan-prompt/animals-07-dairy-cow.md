# Dairy cow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-07-dairy-cow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk already exposes the bulk-tank gauge with engine marks, the milk-sale gate, SCC/mastitis/components and the dairy verbs, and the herd page adds a milking tab, but the daily milking rhythm, the four-part TMR, the 2x/3x trade-off, the 305/60 lactation calendar, the graded milk check and the HPAI banner have no player surface.

## What the prompt asks for

- A Dairy barn card on the map, a herd detail screen, a bulk-tank HUD widget, a daily milking suggestion and a milk-check inbox card.
- The daily rhythm: milk, cool, ship, watch SCC.
- The tank as a real object: about 3 °C is good, 4 °C the safe maximum, 9 °C a full dump, and it warms each tick without cooling.
- A complete TMR (hay, silage, grain, mineral) where a missing component cuts yield and health.
- The 3x-versus-2x trade: more labour and mastitis hazard versus a gentler routine.
- The lactation calendar: 305-day lactation, dry-off at day 245, a 60-day dry period, then rebreed.
- An honest milk check: grade, components, SCC band and every dock.
- Manual livestock, facility and tank tools; AI milking, dry-off, breeding and treatment calls with the milk-check outcome.
- Notices of cows in milk, tank temperature, SCC band, days in milk, dry-off countdown and health.
- A ship confirmation showing litres, grade band, component estimates, SCC dock and net check before -> after.
- A tank gauge with 3/4/9 marks and a dump-risk state plus one-click Cool or Ship.
- Four-slot TMR pickers with stock per component; a two-option milking frequency stating labour and mastitis hazard; bounded ship litres.
- Tabs: Home, Feed, Milking, Breeding, Health, Calf, Sell, History.
- The Wood-curve lactation chart with the current point and peak band; withdrawal clocks split into injectable, feed and milk discard.
- A sell preview (grade, fat, protein, SCC band, base price, docks, net), a calf card and a cull-cow quote.
- An empty state that names the freestall, parlor and working bulk tank.
- Blocked-shipment reasons (WITHDRAWAL / TEMPERATURE / SCC) in plain language with the enabling action, as a persistent banner with a countdown.
- An in-dialog milk-check receipt with every dock and the tank reset line, plus the inbox card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dairy herd surface with tank, SCC, mastitis, components, hold | yes | partial | no | `DairyDesk` (`dairy-desk.tsx:304-414`); dairy tabs (`herd-plan.ts:1055-1068`); `MilkingPanel` (`animals-desk.tsx:1032-1120`) |
| Bulk-tank temperature with 3/4/9 marks | partial | partial | no | `dairy-desk.tsx:154-176`; `dairy-plan.ts:16-28,49-82`; the gauge is a 0-20 bar with no min/target markers (`game-ui.tsx:136-203`) |
| Tank widget in the HUD and a dairy card on the map | no | no | no | the HUD carries cash, weather and power only (`farm-summary.tsx:196-262`); `FarmBoard` herds are generic tiles (`farm-board.tsx:205-260`) |
| Milking rhythm and 2x/3x choice with labour and mastitis hazard | no | partial | no | `set_milking` exists (`registry-livestock-husbandry.ts:933-975`); no catalog chore (`action-catalog.ts:540-590`) |
| TMR as four required components | partial | partial | no | `RationCard` (`animals-desk.tsx:464-520`); the engine requires four components (`livestock-ration.ts:92-110`); no four-slot picker |
| Mastitis/SCC and withdrawal clocks | yes | partial | partial | `dairy-desk.tsx:209-220,269-275`; `TreatmentClockList` (`animals-desk.tsx:862-878`); parlour crew (`observe-views.ts:5360-5400`) |
| Milk sale gate in engine order | yes | partial | no | `milkSaleGate` (`dairy-plan.ts:398-499`); `SaleGateBanner` (`dairy-desk.tsx:147-152`) |
| Graded milk check preview and receipt | no | partial | no | the receipt is generic (`action-dialog.tsx:895-975`); `milkGrade` and component pricing are engine-only (`dairy-operations.ts:750-780,1420-1450`) |
| Lactation calendar (305/245/60) and dry-off prompt | partial | partial | no | lactation day and calving due (`dairy-desk.tsx:189-204`); dry-off verb (`action-catalog.ts:1001-1010`); no calendar or curve |
| Breeding and calving timeline | partial | partial | no | `ReproTimeline` (`herd-plan.ts:365-405`); dairy tab list (`herd-plan.ts:1055-1068`) |
| Calf, cull and manure as distinct paths | partial | partial | no | cull quote (`animals-desk.tsx:1816,2016-2020`); manure desk; no Calf tab |
| Empty state and first-run teaching | partial | no | no | `dairy-desk.tsx:21-22`; no dairy objective in `tutorial.ts:97-172` |
| Daily suggestion | partial | no | no | only a generic withdrawal herd-risk card (`suggestions.ts:250-262`) |
| AI milking, dry-off and breeding decisions with outcomes | no | no | partial | the trace humanizes tool names and rejection codes only (`decision-trace-panel.tsx:70-90,135`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The tank gauge contradicts the engine at 9-10 °C: `tankBand` calls anything at or below 10 °C "warm" (`dairy-plan.ts:16-28`) while the engine's full dump is 9 °C (`dairy-plan.ts:4-12`), so a 9.5 °C tank reads "Warm" though it may already be dumping. The teaching bands are deliberately wider, but the dump-risk state must come from the engine marks.
- The gauge shows no 3/4/9 ticks: `MetricGauge` is called with `max={20}` and no `min`/`target` (`dairy-desk.tsx:160-166`), so the thresholds live in a paragraph (`dairy-desk.tsx:167-174`), not on the instrument.
- There is no ship-milk deal: no litres picker, no grade band, no component estimate, no SCC dock, no net before -> after. `milkGrade`/`milkComponentPricing` (`dairy-operations.ts:750-780,1420-1450`) are computed at settlement, and the action receipt prints only generic `*Cents` details (`action-dialog.tsx:913-930`).
- No milk-check inbox card: the inbox is a generic journal tab (`journal-panel.tsx:31,56,125-127`) and there is no dairy-specific message shape.
- The Dairy desk shows one withdrawal line (`dairy-desk.tsx:269-275`), and the sale gate has one withdrawal row (`dairy-plan.ts:420-429`); the three clocks the prompt asks for appear only partly, in the herd Health tab via `TreatmentClockList` (`animals-desk.tsx:862-878`).
- No HPAI banner: the engine has HPAI events and insurance (`insurance-engine.ts:144-158`; `calibrated-livestock.ts:480-484`) but nothing in `dairy-desk.tsx` or `herd-plan.ts` surfaces an HPAI hold; only standstill and quarantine are in the gate (`dairy-plan.ts:400-419`).
- No dry-off due chip or lactation curve: `lactationDay` and `calvingDue` are printed (`dairy-desk.tsx:189-204`) but there is no 305/245/60 calendar, and the Wood curve exists only in the engine (`dairy-operations.ts:144-170`).
- The milking-frequency control is not a control: `set_milking` is a `manage_livestock` sub-action (`registry-livestock-husbandry.ts:944-975`) with no catalog entry and no 2x/3x comparison of labour or mastitis hazard.
- The TMR is a generic ration card; the four required components are not four pickers with stock and missing states, and the heat-intake note is absent.
- The tank cooler verbs are buried in the generic dairy action list (`dairy-desk.tsx:386-414`) rather than in a tank widget; `cool_tank` and `service_cooler` exist (`action-catalog.ts:552-571`).
- The Dairy desk empty state names only the tank gate, not the parlor and freestall (`dairy-desk.tsx:21-22`), and no dairy tutorial step exists (`tutorial.ts:97-172`).
- The parlour crew's next step is printed as an engine phrase (`dairy-desk.tsx:263-267`), often a tool name, rather than a player verb.

## Proposed UX

- Keep the Dairy desk as one page with a sticky milk-room strip and three zones: Today (tank, milkings, SCC), Herd calendar, Actions.
- Tank widget: a vertical thermometer with engine ticks at 3 °C (target), 4 °C (safe max) and 9 °C (dump), a band label ("Good" / "At limit" / "Dump risk"), litres, and one primary verb that changes with state: "Cool now" when warming, "Ship milk" when cool, "View dump" when dumped. Show "0.6 °C per tick warming" as a rate when the cooler is off.
- Milking card: "Milked 2 of 2 today · next at Evening", a 2x/3x segmented control with "2x - 1.4 h labour, lower mastitis" and "3x - +15% milk, 2.1 h labour, higher mastitis" beside it, and a link to the parlour crew.
- TMR card: four rows (hay, silage, grain, mineral), each with stock on hand, a kg input, a missing chip and the expected intake/water; a completeness ring reading "3 of 4 - milk and health pay for the missing silage".
- Milk check dialog: grade band and multiplier as an estimate, fat/protein from the last test or "not tested", SCC band, base price, each dock as a line, net before -> after cash, and a final receipt that stays in the dialog with "Ship" and "Stored".
- Lactation strip: a compact 305-day curve with the current point, the peak band, a dry-off chip at day 245 ("Dry off in 12 days") and a calving countdown; text summary and table below.
- Withdrawal card: three rows - injectable, feed, milk discard - each with its own end time, the treatment that started it, and a marker for which one blocks this ship.
- Blocked states: a persistent banner over the desk with one sentence and one button per block: "Milk cannot ship: antibiotic withdrawal, 2 days left -> View treatment" / "Tank at 9.4 °C - dump risk -> Turn on cooling" / "SCC over the buyer limit -> Review milking routine".
- Inbox card: "Milk check - Grade B, 3.6% fat, 3.0% protein, SCC 240k, base X, SCC dock -Y, net Z" with an expander to the tank and herd.
- HPAI hold: a banner with the cause, days remaining and blocked outlets, reusing the standstill row.
- Empty state: "No dairy herd yet. Cows need a freestall, a parlor and a working bulk tank" plus three buttons.

## Data and server needs

- `milkGrade` and `milkComponentPricing` output in the dairy herd view (grade, multiplier, component multiplier, SCC discount, docks) so the ship dialog can show an estimate without inventing a price.
- A `dumpRisk` field, or the published engine marks plus a threshold-crossing flag; the UI must not derive dump from its own bands.
- `withdrawalClocks` on `DairyHerdRow` (the projection exists at `observe-views.ts:4140-4160` but is not read by `dairy-plan.ts:115-161`).
- `dryOffDueDay` / `daysInMilk` and a `lactationPeakDay` to draw the calendar and curve.
- HPAI hold as a standstill/quarantine cause in the herd view.
- TMR completeness per component (`ration.missing`) on the dairy row, already in the ration readout.
- A milk-lot product row with grade and settlement multiplier for the sell preview.
- A ship-milk preview route or action that returns the graded settlement before commitment.
- The robot's `milkingEffect` and `missedMilkings` in the automation slice (engine data in `operations.ts:846-897`, absent from `AutomationAssetDeskView`, `protocol.ts:1967-1990`).

## Accessibility

- Keyboard path: map -> herd tile -> Dairy desk -> tank -> ship dialog; the ship dialog must trap focus and return it to the tank button (`useFocusTrap`, `action-dialog.tsx:137`).
- Tank temperature must be text plus gauge, never colour alone; `MetricGauge` names the label in `aria-valuetext` (`game-ui.tsx:188-196`), so the label must include the band, one decimal and the 3/4/9 marks rather than leaving them as visual ticks.
- Components, prices and SCC must use tabular figures and units; the current rows already use `tabular-nums` (`dairy-desk.tsx:180-253`).
- The lactation chart needs a text summary and a data table; there is no chart component today.
- Reduced motion: no milk-flow animation; the tank value updates instantly.
- At 360 px the tank gauge, badges and milk-check lines must wrap without horizontal overflow; the header uses `flex-wrap` (`dairy-desk.tsx:116,313`) but the 0-20 bar and long mark paragraph will dominate a narrow column.
- Axe: the tank gauge name must state "3.2 °C - Good", not a colour; the dump-risk state needs `role="alert"` only when it changes, not a live region on every tick.

## Player mental model and learnability

- **Prerequisites:** milk is produced daily, must be kept cold, and is sold on quality.
- **Likely misconception:** the tank stays cold on its own; it warms every tick without a working cooler (`dairy-desk.tsx:167-174`; `dairy-operations.ts:178`).
- **First success:** milk the herd, ship one graded milk check, see the tank reset and the cash line.
- **Teaching order:** milking rhythm -> tank temperature -> TMR components -> SCC and mastitis -> dry-off and the lactation calendar.
- **Safe practice:** the "Buy cows -> ship first milk check -> keep the tank cold" chain before 3x milking and dry-off unlock.

## Usability risks

- **Letting the tank reach dump temperature** - prevention: engine-tick gauge with a dump-risk label and a warming rate; recovery: "Turn on cooling" plus the dumped-milk journal line.
- **Shipping under withdrawal** - prevention: the ship dialog names WITHDRAWAL with hours left and the clock that blocks it; recovery: the withdrawal card lists all three clocks.
- **Trusting a rounded tank integer** - prevention: one decimal and a band label; recovery: the dump event names the temperature reached.
- **Reading SCC as a vague number** - prevention: SCC band with a plain label beside its price effect; recovery: the milk check shows the dock line.
- **Assuming the milk check equals litres x price** - prevention: the preview shows each dock and the net; recovery: the receipt keeps the lines.
- **Missing a dry-off date** - prevention: a due chip on the herd and the desk; recovery: the dry-off action with its milk-forgone/feed-saved note (`action-catalog.ts:1001-1010`).

## Emotional experience and pacing

- **Before:** rhythm and responsibility - animals that need you twice a day.
- **During:** steady focus with a recurring twinge at the tank and SCC.
- **After:** a clean check is quietly satisfying; a refused load is a fair, explained setback.
- **Peak and ending:** the milk check landing is the daily peak; the rhythm is the long arc. Remove panic - the gauge must warn before the dump.

## Juice and feedback moments

- **Milking** (level 2): litres fill the tank gauge; reduced motion: numeric litres; sound: soft churn, opt-in.
- **Milk check** (level 2): the inbox card stamps the grade and the net rolls; reduced motion: final figures; sound: none.
- **Tank cooling** (level 1): the thermometer settles toward 3 °C with a "Good" label; reduced motion: instant; sound: none.
- **Mastitis detected** (level 1): a health card appears with the cow and discard clock; reduced motion: same; sound: none.

## Open questions

- Is twice-daily milking too repetitive over a long run, and should the rhythm compress?
- Do students read SCC as a herd penalty or a cow disease before the first refused load?
- Should one dump be reversible as a lesson before it becomes permanent?

## Acceptance criteria

- [ ] A student can milk, cool, feed, treat and ship without reading JSON or a tool name.
- [ ] Milking, treatment and shipping show a preview and a confirmation.
- [ ] The milk check and every dock are inspectable in the dialog and the inbox.
- [ ] The tank gauge shows the 3/4/9 marks and the dump consequence, and agrees with the engine at 9 °C.
- [ ] The TMR shows all four components as required.
- [ ] Mastitis and SCC are visible and drive the price before the ship button.
- [ ] All three withdrawal clocks are separate rows.
- [ ] A blocked shipment names WITHDRAWAL / TEMPERATURE / SCC in plain words with the enabling action.
- [ ] Dry-off at the right day is prompted and explained.
- [ ] Milk, calf and cull sales are distinct.
- [ ] Every number (litres, °C, SCC, cents) is bounded, unit-labelled and formatted; the net is an estimate until settlement.
- [ ] The ship dialog shows tank, withdrawal and SCC beside the choice and cash before -> after.
- [ ] A test fails if the tank stops warning before 9 °C or a withdrawal clock stops blocking the ship action.

## Core dependencies (out of scope)

- Lactation curves, mastitis probabilities, SCC price bands and component yields are engine calibration.
- Class III and component prices are catalog/engine market truth.
- HPAI hold and withdrawal durations are engine compliance rules.
- Heat and cold stress come from the weather system; the UI only displays the signal.
