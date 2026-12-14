# Livestock feed and milking equipment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/10-livestock-feed-and-milking-equipment.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk shows each herd's bulk-tank temperature with teaching bands, dump share, withdrawal block and dairy actions, and the Animals desk has feed reserves and ration records, but there is no SCC readout, no ration mixer, no milking card, no tank litres against 2,000 L and no milk check.

## What the prompt asks for

- Baseline for `tmr_mixer`, `milking_parlor` and `bulk_tank`: condition, hours, service, fuel, configuration stamps, herd head and health, SCC, ration policy, tank temperature and capacity, milk inventory.
- Named limits: T1 specialist acquisition, 75 hp for the mixer, 6 parlor stalls, a 2,000 L tank, 7/28/14-day leads and the dairy bootstrap from the opening layer herd.
- A dairy header: cows, milk today, SCC band, tank temperature and days to the next health task.
- Asset tiles for the three machines with condition, hours, service, configuration and fuel.
- A ration mixer with components, hazard codes, a balance bar, expected intake and waste, and a switch-penalty note.
- A milking card: milking due, units, operator, hygiene state and missed-milking count.
- A bulk tank card: litres against 2,000, temperature against the safe maximum, spoilage share, dump notice, cooler capacity and service state.
- A herd health board: SCC trend, mastitis cards, scheduled health tasks and withdrawal.
- A milk check: litres, grade, SCC discount and net, an estimate until settled.
- Actions: buy asset, bootstrap dairy, mix ration, milk, clean parlor, service tank cooler, dump, repair and sell milk.
- Warnings for feed hazard, missed milking, rising SCC, warm tank, cooler service due, grounded machine, unsafe milk and active withdrawal.
- Disclosures of a spoilage share that will dump the load, an SCC discount already applied, and a herd health effect that outlasts the milking.
- Accessibility: keyboard path, icon-plus-text states, L/kg/°C/kg/$ tabular figures, reduced motion and tooltips for SCC, TMR, hazard codes, spoilage, withdrawal and parlour hygiene.
- An AI cockpit job view with the ration or milking call, SCC and tank deltas, and any refused operator or configuration with its code.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dairy header with SCC band | partial | partial | partial | Herd chips and tank gauge (`dairy-desk.tsx:241-275`); SCC is never read, though `DAIRY_KEY` matches it (`dairy-plan.ts:102-103`) |
| Asset tiles for mixer, parlor, tank | partial | partial | partial | Generic machine rows (`equipment-desk.tsx:233-274`); `MachineView` has no stall or tank capacity (`protocol.ts:1018-1053`) |
| Ration mixer | no | partial | no | Ration records listed only (`animals-desk.tsx:701-708`; `herd-plan.ts:557-560`); engine `evaluateRation` (`livestock-ration.ts:210`) |
| Milking card | partial | partial | partial | Dairy actions per herd (`dairy-desk.tsx:205-227`); no due state, missed count or hygiene line |
| Bulk tank card | partial | partial | partial | Temperature gauge (`dairy-desk.tsx:149-155`), dump share (`:164-168`), cooler badge (`:120-130`); no litres, capacity, spoilage share or service state |
| Herd health board | partial | partial | partial | Health tab withdrawal clocks and alerts (`animals-desk.tsx:716-728`; `herd-plan.ts:281-330`); no SCC trend or mastitis cards |
| Milk check | no | no | no | No milk settlement receipt; product sale is generic |
| Feed hazard codes | no | no | no | `FEED_HAZARD_CODES` and `assessFeedHazard` (`livestock-ration.ts:312-452`); no frontend reader |
| Dairy bootstrap | partial | partial | no | Empty state text (`dairy-desk.tsx:17-18`) and `buy_livestock`; `dairyBootstrapPath` (`dairy-operations.ts:75`) is not surfaced |
| Withdrawal block | yes | yes | partial | Badge and text (`dairy-desk.tsx:131-140`, `:197-203`); `withdrawalActive` (`dairy-plan.ts:52-67`) |
| Tank/cooler actions | partial | yes | partial | `manage_dairy` (`animal-care.ts:1903`); dairy action filter (`dairy-desk.tsx:37-51`) |
| Warnings with ids and action | partial | partial | partial | Dumping, cooler-down and withdrawal chips (`dairy-desk.tsx:241-297`); no SCC or spoilage warning |

## Gaps

- SCC is never shown: `DAIRY_KEY` includes `scc` and `mastitisCases` for herd detection (`dairy-plan.ts:102-103`), but `DairyHerdRow` (`:74-88`) reads neither, and the engine sets and gates on SCC (`registry-livestock-sales.ts:936-1050`).
- The tank gauge is a temperature with a 0-20 °C display scale (`dairy-desk.tsx:156-160`); litres against `BULK_TANK_CAPACITY_L = 2000` (`dairy-operations.ts:531`), spoilage share (`:722`) and service state are not shown.
- No ration mixer: the only feed surface is a list of linked ration records (`animals-desk.tsx:701-708`) and a reserve meter (`herd-plan.ts:352-421`); the hazard codes, balance, intake, waste and switch penalty (`livestock-ration.ts:210-475`) have no UI.
- No milking card: milking due, units, operator, hygiene and missed-milking count are absent, even though `missedMilkingFactor` (`dairy-operations.ts:171`) drives SCC pressure.
- The three dairy assets are generic machine rows; the catalog's `stalls: 6` and `milk_capacity_l: 2000` (`equipment.json` bulk tank and parlor entries) are not projected into `MachineView`.
- No milk check or settlement receipt for milk grade and SCC discount (`milkGrade`, `dairy-operations.ts:757`).
- No mastitis cards or SCC trend; the health tab shows withdrawal clocks and alerts only (`animals-desk.tsx:716-728`).
- The dump is automatic at the sale gate (`lifecycle-verbs.ts:101`); the player has no tank-dump decision with a deadline, only a dump-share number.
- No lead-time notes for the 7/28/14-day assets; the delivery window exists but is not joined to the dairy page.
- No bootstrap disclosure: `dairyBootstrapPath` (`dairy-operations.ts:75`) has no card with cost before it runs.

## Proposed UX

- **Dairy header:** cows, milk today (L), an SCC band with a label ("Low / Watch / High"), tank temperature with a dot against the safe maximum, and days to the next health task. Each band is a word plus a number.
- **Asset strip:** mixer, parlor and tank tiles with condition, hours, service chip, configuration stamp and fuel; the tank tile adds litres/capacity and the cooler service state.
- **Ration mixer sheet:** component rows with available kg, a balance bar against the species ration, expected intake and waste, hazard chips with a one-line explanation, and a switch-penalty note ("Changing ration over 7 days; sudden switches cost intake"). Confirm is a preview, not a blind submit.
- **Milking card:** milking due today, units, operator with qualification, hygiene state and missed-milking count; the button is "Milk the herd" with the expected litres and SCC direction.
- **Bulk tank card:** a fill bar to 2,000 L, temperature against the safe maximum, spoilage share, a dump notice with the loss, cooler capacity and a Service button.
- **Herd health board:** SCC trend as a small line with the last value, mastitis cards with head counts, scheduled tasks and withdrawal.
- **Milk check:** litres, grade, SCC discount and net, labelled estimate until the receipt settles, with a line-by-line explanation.
- **Bootstrap card:** dairy path, cost, animals and the three assets with leads, before anything runs.
- **Refusal recovery:** keeps the herd and asset selected and offers Rebalance ration, Resume milking, Service cooler, Treat mastitis, Dump.

## Data and server needs

- Add `scc`, `mastitisCases`, `milkingsPerDay`, `missedMilkings`, `tankLitres`, `tankCapacityL`, `spoilageShare` and `milkGrade` to `DairyHerdRow` (`dairy-plan.ts:74-88`) from the herd observation.
- Project the parlor and tank configuration (`stalls`, `milk_capacity_l`) into `MachineView` or a dedicated dairy-asset view; today the catalog values never reach the wire.
- Add a ration preview (balance, intake, waste, hazard codes, switch penalty) as `PreviewResult.details` from `evaluateRation` and `assessFeedHazard`.
- Add a milk-check projection with litres, grade, SCC discount and net, and the processor's refusal code when the gate blocks.
- Expose the cooler capacity and service cost (`requiredCoolerCapacityCPerTick`, `COOLER_SERVICE_COST_CENTS`, `dairy-operations.ts:268-298`) beside the tank temperature.
- Add herd, asset, ration and milking choices to `entity-choices.ts`.

## Accessibility

- Keyboard path: Dairy page -> ration or milking -> preview -> confirm -> milk check.
- SCC, temperature, hazard and withdrawal are icon plus text with numbers; the SCC band is a word.
- Milk in L or kg, temperature in °C, feed in kg and $ with tabular figures and explicit units.
- Reduced motion: the tank gauge settles; a mastitis warning does not flash.
- SCC, TMR, hazard codes, spoilage, withdrawal and parlour hygiene have plain-language tooltips.

## Player mental model and learnability

- **Prerequisites:** animals eat a balanced ration; milk must be clean and cold; sick cows make less and worse milk; machines need service.
- **Likely misconception:** "the milk is fine as long as the cows look fine." The header must show SCC and tank temperature before they become visible to the eye, so the player learns the hidden slope.
- **First success:** a full week of milking with stable SCC and a tank that stays cold.
- **Teaching order:** ration -> milking routine -> cooling -> SCC and mastitis -> health tasks -> repair -> refusal and disposal.
- **Safe practice:** practice mode; the ration is previewed; milk can be dumped before it is refused.

## Usability risks

- **A cooling lapse is noticed only after the tank dumps** - prevention: the tank card shows the temperature trend and spoilage share from the first warm tick; recovery: service the cooler before the load is lost.
- **A missed milking is not connected to SCC** - prevention: the milking card shows the missed count and the herd pressure together; recovery: resume and treat.
- **A ration switch looks free** - prevention: the switch penalty and expected intake change are shown before commit; recovery: phase the change over days.
- **Milk check numbers are trusted without a source** - prevention: the check labels estimate versus settled and itemises the SCC discount; recovery: open the settlement receipt.

## Emotional experience and pacing

- **Before:** the morning responsibility of animals that depend on you.
- **During:** steady rhythm in the milking parlour; quiet focus on the ration.
- **After:** relief at a clean tank, or the sober weight of a dump.
- **Peak and ending:** the peak is a full tank of high-grade milk within temperature; the ending is the milk check and the herd's health record. Remove shame: a dump is a hard but teachable decision, shown as one.

## Juice and feedback moments

- **Milking completes** (level 2): the milk total ticks up and the tank gauge rises; reduced motion: final numbers; sound: a soft rhythmic pump, opt-in.
- **Tank at safe temperature** (level 2): the temperature dot settles green with a text label and the spoilage share drops; reduced motion: final dot; sound: none.
- **Milk check settles** (level 3): the grade, SCC discount and net land line by line on the receipt; reduced motion: final receipt; sound: a quiet stamp.
- **Tank dump** (level 3): the load dims and the loss line posts; reduced motion: final line; sound: one low note, opt-in.

## Open questions

- How much of the ration model should a student see, versus a simple balance bar?
- Should a tank dump be automatic or a player decision with a deadline?
- Is one herd enough, or should the dairy be a separate enterprise with its own failure modes?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The dairy bootstrap path is disclosed with cost before it runs.
- [ ] SCC and tank temperature are visible before they reach the processor.
- [ ] A missed milking, a bad ration and a cooling lapse each show their herd-wide effect.
- [ ] Unsafe milk is refused at every outlet and dumping posts the loss once.
- [ ] Feed, milk, repair and dump entries reconcile once in the ledger.

## Core dependencies (out of scope)

- Ration evaluation, SCC, mastitis, milk spoilage, cooling and herd health are engine procedures (`livestock-ration.ts:210-475`, `dairy-operations.ts:145-760`); the UI displays them.
- Milk grade, settlement multipliers, asset capacity and buyer gates are engine/catalog truth (`registry-livestock-sales.ts:936-1050`; `equipment.json` dairy asset rows).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - SCC is never shown: `DAIRY_KEY` includes `scc` and `mastitisCases` for herd detection (`dairy-plan.ts:102-103`), but `DairyHerdRow` (`:74-88`) reads neither, and the engine sets and gates on SCC (`registry-livestock-sales.ts:936-1050`).
  - The tank gauge is a temperature with a 0-20 °C display scale (`dairy-desk.tsx:156-160`); litres against `BULK_TANK_CAPACITY_L = 2000` (`dairy-operations.ts:531`), spoilage share (`:722`) and service state are not shown.
  - No ration mixer: the only feed surface is a list of linked ration records (`animals-desk.tsx:701-708`) and a reserve meter (`herd-plan.ts:352-421`); the hazard codes, balance, intake, waste and switch penalty (`livestock-ration.ts:210-475`) have no UI.
  - No milking card: milking due, units, operator, hygiene and missed-milking count are absent, even though `missedMilkingFactor` (`dairy-operations.ts:171`) drives SCC pressure.
  - The three dairy assets are generic machine rows; the catalog's `stalls: 6` and `milk_capacity_l: 2000` (`equipment.json` bulk tank and parlor entries) are not projected into `MachineView`.
  - No milk check or settlement receipt for milk grade and SCC discount (`milkGrade`, `dairy-operations.ts:757`).
  - No mastitis cards or SCC trend; the health tab shows withdrawal clocks and alerts only (`animals-desk.tsx:716-728`).
  - The dump is automatic at the sale gate (`lifecycle-verbs.ts:101`); the player has no tank-dump decision with a deadline, only a dump-share number.
  - No lead-time notes for the 7/28/14-day assets; the delivery window exists but is not joined to the dairy page.
  - No bootstrap disclosure: `dairyBootstrapPath` (`dairy-operations.ts:75`) has no card with cost before it runs.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
