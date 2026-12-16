# Livestock feed and milking equipment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/10-livestock-feed-and-milking-equipment.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk is already a careful milk-room board with the tank band, engine marks, SCC, mastitis, withdrawal, dump share and an ordered sale gate, and the Animals desk adds milking counts and a ration card, but there is no TMR mixer or ration policy view, no milk check with grade and SCC discount, no tank litres against capacity, and no asset tiles for the mixer, parlor and tank.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/10-livestock-feed-and-milking-equipment.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 175 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The dairy bootstrap path is disclosed with cost before it runs | gap holds | gap: the bootstrap is two unrelated actions with no card, cost or lead-time disclosure before it runs (report; gate 1 confirms dairyBootstrapPath is implemented and all three assets are purchasable, absent from the opening fleet) [assertion: Error: expect(locator).toBeVisible() failed] |
| SCC and tank temperature are visible before they reach the processor | gap holds | gap: SCC and bulk-tank temperature render only inside a dairy herd row, and the opening farm has no dairy herd - the header shows counts, not SCC or °C (report; gate 6 proves WARM_TANK, COOLER_FAILURE and bulkTankObservation exist with the herd and enabling tool) [assertion: Error: expect(locator).toBeVisible() failed] |
| A missed milking, a bad ration and a cooling lapse each show their herd-wide effect | gap holds | gap: no milking, ration or cooling surface exists without a dairy herd, and nothing shows a herd-wide effect for each failure - the counts and the cause sit side by side with no linking sentence (report; gate 3 bounds missedMilkingFactor at -15% per session, capped at 3 misses, and gate 4 traces parlor/tank effects to the whole herd and the processor) [assertion: Error: expect(locator).toBeVisible() failed] |
| Unsafe milk is refused at every outlet and dumping posts the loss once | gap holds | gap: the market desk has no milk outlet gate and no dump action with a share input, so neither the every-outlet refusal nor the single loss line is shown (report; gate 8 proves milkOutletBlock runs for every outlet and gate 9 once-keys the full dump posting) [assertion: Error: expect(locator).toBeVisible() failed] |
| Feed, milk, repair and dump entries reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-10--d4bf4-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-10--d4bf4-concile-once-in-the-ledger-/error-context.md) |
| No raw asset id (`tmr_mixer`, `milking_parlor`, `bulk_tank`), tool name or JSON appears… | verified | passed end to end |
| Ration kg, milking count and dump share are bounded, unit-labelled and defaulted; an… | gap holds | gap: no ration, milking or dump controls exist on the dairy page, so nothing is bounded, unit-labelled or defaulted (report; F1: bulk-tank capacity has two authorities, BULK_TANK_CAPACITY_L = 2000 reported versus machine.milkCapacityL enforced) [assertion: Error: expect(locator).toBeVisible() failed] |
| The ration and milking dialogs show the deal (intake, count, SCC direction, cost, cash… | gap holds | gap: there is no ration or milking dialog with a deal block, and no in-dialog receipt with "Do another" (report; F2: mix_tmr needs no bound tractor, operator or 75 hp power unit) [assertion: Error: expect(locator).toBeVisible() failed] |
| The milking dialog is 360 px overflow-free and axe serious/critical clean, and SCC and… | gap holds | gap: there is no milking dialog to test, and no SCC or tank-temperature band renders without a herd [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Feed, milk, repair and dump entries reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.



### Notes

- `getByText('Year boundary')` is a strict-mode violation: 2 elements match - the `Year boundary` heading and the `No carryover is reported yet; it appears after the first crop-year boundary.` paragraph.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The three asset ids `tmr_mixer`, `milking_parlor` and `bulk_tank` with condition, hours, service, fuel, configuration stamps, herd head and health, SCC, ration policy, tank temperature and capacity, milk inventory.
- The limits named: T1 acquisition, 75 hp for the mixer, 6 stalls, 2,000 L tank, 7 / 28 / 14-day leads, and the dairy bootstrap from the opening layer flock.
- First effects: a bad ration lowering intake, a missed milking raising SCC, a cooling lapse raising tank temperature.
- Compounding: SCC and mastitis climbing, spoilage share rising, milk grade falling, wear and missed windows.
- The spread: one herd, shared milking capacity, contaminated milk, calves and water, processor standing.
- At the year boundary: herd health, SCC, contamination, temperature history, service debt, damaged output.
- First warnings: bad ration, missed milking, rising SCC, tank too warm, grounded machine, unsafe milk - cause, ids, deadline, action.
- Recovery at a real cost: service, calibrate, clean, health work, cooling repair, dump and dispose, replace - once and bounded.
- The buyer view: grade and SCC discount the check; refused milk has no easy outlet; a damaged machine sells low.
- Ration mixer (components and policy), milking routine card, bulk tank card with temperature and spoilage, herd health and alert cards, dairy bootstrap card, milk check.
- A deal block before Confirm, an in-dialog receipt, and accessibility: keyboard path, icon-plus-text SCC/temperature/withdrawal, L or kg / °C / $, reduced motion, tooltips, 360 px fit.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dairy header with head, milk, SCC, tank temperature | yes | yes | partial | Summary chips and per-herd rows (`dairy-desk.tsx:313-347`, `:178-255`); milking panel (`animals-desk.tsx:1034-1122`) |
| Asset tiles for mixer, parlor and tank | partial | partial | no | Generic machine rows with condition and Down only (`equipment-desk.tsx:239-282`); catalog rows (`equipment.json:918-999`) |
| Tank card: temperature, band, engine marks, dump thresholds | yes | yes | partial | Gauge and marks (`dairy-desk.tsx:154-176`); `tankBand` / `tankMarkText` / `dumpThresholdText` (`dairy-plan.ts:30-94`) |
| Tank litres against 2,000 L and spoilage share | partial | partial | no | Dump share is shown (`dairy-desk.tsx:178-182`); no litres or capacity readout |
| Milking card: due, done, missed, operator, hygiene | yes | partial | partial | `ParlourCrewView` (`protocol.ts:3518-3530`); rows at `animals-desk.tsx:1101-1122` |
| SCC and mastitis board | yes | yes | partial | SCC cells/mL and mastitis cases (`dairy-desk.tsx:209-220`); herd health tab (`animals-desk.tsx:1946-1956`) |
| Withdrawal and milk hold | yes | yes | partial | Withdrawal badge and text (`dairy-desk.tsx:64-81`, `:135-144`); hold row (`:247-254`); `withdrawalActive` (`dairy-plan.ts:97-113`) |
| Milk sale gate in engine order | yes | yes | partial | `SaleGateBanner` (`dairy-desk.tsx:147-152`); `milkSaleGate` (`dairy-plan.ts:411-499`) |
| Ration mixer with components, hazard, balance and intake | partial | no | no | Ration card on the feed tab (`animals-desk.tsx` RationCard) and `rationSummary` (`herd-plan.ts:684-692`); `mix_tmr` is an engine tool (`inputs.ts:610-612`) with no catalog action |
| Missed milking connected to SCC pressure | partial | partial | no | Counts and SCC sit on the same panel (`animals-desk.tsx:1101-1122`) but nothing states the causal link |
| Cooling lapse trend | partial | partial | no | Current temperature and cooler working/down (`dairy-desk.tsx:154-176`, `:83-86`); no trend line |
| Dump share as a decision | no | no | no | Display only (`dairy-desk.tsx:178-182`); no dump action with a share input |
| Dairy bootstrap path with cost | partial | partial | no | Buy livestock (`action-catalog.ts:381-387`) plus bind tank (`:540-551`); no single path card with cost |
| Dairy actions surfaced | yes | yes | partial | Per-herd actions (`dairy-desk.tsx:277-299`); desk actions (`:386-408`); catalog (`action-catalog.ts:540-590`, `:1001-1011`) |
| Milk check with grade, SCC discount and net | no | no | no | No milk settlement receipt in any desk; only the sale gate |
| Deal block and receipt | partial | partial | partial | Shared deal section (`action-dialog.tsx:694-730`) and receipt (`:883-981`); no dairy-specific lines |

## Gaps

- There is no ration mixer. `mix_tmr` exists in the engine (`inputs.ts:610-612`) and the herd carries a `ration` field (`protocol.ts:3477`), but the dashboard shows a summary card, not components, hazard codes, a balance bar, expected intake or a switch penalty.
- There is no milk check. Grade, SCC discount and net are never itemised, so the player cannot see why a check was short; the desk stops at the sale gate (`dairy-desk.tsx:147-152`).
- Tank litres and capacity are absent: the gauge is a teaching band against a 0-20 °C display scale (`dairy-desk.tsx:168-174`), not a 2,000 L tank card, and the spoilage share is a sentence.
- The three specialist assets have no dairy tiles: condition and Down come from a generic fleet row (`equipment-desk.tsx:239-282`), and parlor stalls, mixer hp and tank capacity are catalog facts (`equipment.json:918-999`) that no view reads.
- A missed milking and a rising SCC are shown side by side but never linked ("2 missed - SCC pressure persists"), and the dashed line between cause and effect is left to the player.
- The cooling lapse has no trend: only the current temperature and a working/down badge (`dairy-desk.tsx:83-86`, `:154-176`).
- There is no dump decision: `dumpShare` is read-only, so the player cannot choose to dump a load and see the loss before it happens.
- The dairy bootstrap is two unrelated actions with no card, cost, or lead-time disclosure.
- Herd-wide effects are listed as rows, not a story: no "this missed milking raised SCC across 62 head" sentence.
- Milk sale settlement and the processor's grade gate are not in the frontend; only the `MILK_HOLD` and `WARM_TANK` codes hint at them (`language.ts:69`, `:246`).

## Proposed UX

- **Dairy header** on the Dairy desk: cows, milk today, SCC band with words, tank temperature, dump share, and days to the next health task. One row, no gauge duplication.
- **Asset tiles**: mixer, parlor and tank as three compact cards with condition, hours, service chip, configuration stamp ("6 stalls", "2,000 L") and one action each (Calibrate, Clean, Service cooler).
- **Ration mixer**: component rows with kg steppers, the hazard codes as words, a balance bar, expected intake and waste, and the switch penalty before Confirm; a ration change is previewed and phased over days.
- **Milking card**: due, done, missed, operator qualification, hygiene state, and a sentence that ties a missed milking to the SCC direction ("2 missed - SCC pressure persists across the herd").
- **Bulk tank card**: litres against capacity, temperature against the safe maximum, spoilage share, dump notice, cooler capacity and service state, all from published fields.
- **Milk check**: litres, grade, SCC discount line, haul fee, net - labelled estimate until settled, then a receipt with the settled lines and "Do another".
- **Dump dialog**: a bounded share defaulting low, the loss shown live, and a receipt that posts the loss once.
- **Herd health board**: SCC trend, mastitis cards, scheduled tasks and withdrawal, each with a due day.
- **Primary flow**: notice the dairy page -> fix the most urgent row (ration, milking, cooling) -> see the deal -> Confirm -> read the receipt -> the header band moves.
- **Progressive disclosure**: the header is always visible; one herd section expands; the mixer, milking and tank dialogs are one drawer each.

## Data and server needs

- Surface `tmr_mixer`, `milking_parlor` and `bulk_tank` as typed dairy asset rows with capacity, stalls and hp from the catalog (`equipment.json:918-999`), or name the missing values as not published.
- Publish the ration policy (components, hazard codes, expected intake, waste) from `HerdView.ration` (`protocol.ts:3477`) and the engine's `mix_tmr` result (`inputs.ts:610-612`).
- Add milk check settlement lines (grade, SCC discount, haul fee, net) to a typed dairy or sales slice; none exists today.
- Project tank litres and capacity beside `tankTempC` (`protocol.ts:3523`), or state "capacity not published".
- Expose a cooling-lapse trend (temperature history) or mark it "not published"; `HerdView` carries only the current reading.
- Add a dump action with a bounded share to `action-catalog.ts`, or keep the share read-only and say so on the card.
- Surface `milkingsMissed` and SCC together with an engine-worded consequence (`protocol.ts:3518-3530`).
- Carry the dairy bootstrap as one path (buy herd -> bind tank -> first milking) with cost and lead time, reusing `buy-livestock` and `dairy-bind-tank` (`action-catalog.ts:381-387`, `:540-551`).

## Accessibility

- Keyboard path: Dairy page -> herd section -> action -> Confirm -> milk check; Escape closes one dialog and returns focus.
- SCC, temperature, hazard and withdrawal are icon plus text with numbers ("SCC watch - 240k, tank 4 °C"), never colour alone.
- Milk in L or kg, temperature in °C, feed in kg and money with tabular figures.
- Reduced motion: the tank gauge settles; a mastitis warning does not flash (`juice.ts:14-22`).
- Tooltips for SCC, TMR, hazard codes, spoilage, withdrawal and parlor hygiene from `glossary.ts:223-238`.
- The mixer and milking card fit 360 px with no horizontal overflow; component steppers and Confirm are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** animals eat a balanced ration; milk must be clean and cold; sick cows make less and worse milk; machines need service.
- **Likely misconception:** "the milk is fine as long as the cows look fine." The header must show SCC and tank temperature before they become visible to the eye, so the player learns the hidden slope.
- **First success:** a full week of milking with a stable SCC and a tank that stays cold.
- **Teaching order:** ration -> milking routine -> cooling -> SCC and mastitis -> health tasks -> repair -> refusal and disposal.
- **Safe practice:** practice mode; the ration is previewed; milk can be dumped before it is refused.

## Usability risks

- **A cooling lapse is noticed only after the tank dumps** - prevention: the tank card shows the temperature trend and spoilage share from the first warm tick; recovery: service the cooler before the load is lost.
- **A missed milking is not connected to SCC** - prevention: the milking card shows the missed count and the herd pressure together; recovery: resume and treat.
- **A ration switch looks free** - prevention: the switch penalty and expected intake change are shown before commit; recovery: phase the change over days.
- **Milk check numbers are trusted without a source** - prevention: the check labels estimate versus settled, and the SCC discount line is itemised; recovery: open the settlement receipt.
- **The parlor is grounded and milking is simply greyed** - prevention: the disabled Milking button names the reason ("parlor grounded - repair or use alternate capacity") with the repair action beside it; recovery: the herd stays selected so the next valid action is one click.
- **A tank with no temperature reading reads as cold** - prevention: a missing probe shows "not published - no reading" with the spoilage share held, never 0 °C or green; recovery: service the probe and the card fills in.

## Emotional experience and pacing

- **Before:** the morning responsibility of animals that depend on you.
- **During:** steady rhythm in the milking parlour; quiet focus on the ration.
- **After:** relief at a clean tank, or the sober weight of a dump.
- **Peak and ending:** the peak is a full tank of high-grade milk within temperature; the ending is the milk check and the herd's health record. Remove shame: a dump is a hard but teachable decision, shown as one.

## Juice and feedback moments

- **Milking completes** (level 2): the milk total ticks up and the tank gauge rises; reduced motion: final numbers; sound: a soft rhythmic pump, opt-in.
- **Tank at safe temperature** (level 2): the temperature dot settles green with a text label and the spoilage share drops; reduced motion: final dot; sound: none.
- **Milk check settles** (level 3): grade, SCC discount and net land line by line on the receipt; reduced motion: final receipt; sound: a quiet stamp.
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
- [ ] No raw asset id (`tmr_mixer`, `milking_parlor`, `bulk_tank`), tool name or JSON appears on a player surface; the machine is named in words.
- [ ] Ration kg, milking count and dump share are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The ration and milking dialogs show the deal (intake, count, SCC direction, cost, cash before -> after) before Confirm and end in a receipt with "Do another".
- [ ] The milking dialog is 360 px overflow-free and axe serious/critical clean, and SCC and tank temperature read without colour.

## Core dependencies (out of scope)

- Ration evaluation, SCC, mastitis, milk spoilage, cooling and herd health are engine procedures; the UI displays them.
- Milk grade, settlement multipliers, asset capacity and buyer gates are engine/catalog truth (`equipment.json:918-999`, `dairy-plan.ts:411-499`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
