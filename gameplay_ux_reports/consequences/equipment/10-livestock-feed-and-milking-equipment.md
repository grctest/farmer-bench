# Livestock feed and milking equipment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/10-livestock-feed-and-milking-equipment.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk is a careful milk-room board (tank band with engine marks, SCC, mastitis, withdrawal, milk hold, dump share, ordered sale gate) and the Ration card now reads the typed ration view with completeness, missing components and the switch clock, but there is no TMR mixer action, no milk check with grade and SCC discount, no tank litres against capacity, no dump decision and no dairy asset tiles for the mixer, parlor and tank.

## Since the last report

Static review only this pass: the 2026-12-16 Playwright evidence was not re-run (the user asked for no tests, builds or type-checks), so **Fixed** below means the current code shows the capability, not that its e2e test is green.

- **Remains** - dairy header with head, milk, SCC and tank temperature: chips and per-herd rows (`dairy-desk.tsx:316-350`, `:179-258`), milking panel (`animals-desk.tsx:1133-1255`).
- **Remains** - asset tiles for mixer, parlor and tank: still generic machine rows with condition and Down (`equipment-desk.tsx:247-290`); catalog rows exist (`equipment.json:918-999`) but stalls, hp and capacity are not read on the dairy page.
- **Remains** - tank card: gauge and engine marks (`dairy-desk.tsx:155-177`), `tankBand` / `tankMarkText` / `dumpThresholdText` (`dairy-plan.ts:25-89`).
- **Remains** - tank litres against 2,000 L and spoilage share: dump share is a sentence (`dairy-desk.tsx:179-183`); no litres or capacity readout.
- **Remains** - milking card: `ParlourCrewView` (`protocol.ts:3993-4006`), rows at `animals-desk.tsx:1202-1224`.
- **Remains** - SCC and mastitis board: `dairy-desk.tsx:210-221`; herd health tab (`animals-desk.tsx:1946-1956`).
- **Remains** - withdrawal and milk hold: badges and text (`dairy-desk.tsx:136-145`, `:248-257`, `:272-278`); `milkHold` is typed on `HerdView` (`protocol.ts:3916-3921`).
- **Remains** - milk sale gate in engine order: `SaleGateBanner` (`dairy-desk.tsx:148-153`); `milkSaleGate` (`dairy-plan.ts:402-499`).
- **Partly fixed** - ration mixer with components, hazard, balance and intake: the Ration card now renders completeness, missing and forbidden components, output multiplier and the switch-penalty clock (`animals-desk.tsx:567-666`) from the typed `RationView` (`protocol.ts:3777-3800`). Still no kg steppers, hazard codes or expected intake, and `mix_tmr` has no curated action (only a label, `tool-labels.ts:28`, and a field mapping, `action-fields.ts:1381`).
- **Remains** - missed milking connected to SCC pressure: missed count and SCC are adjacent rows (`animals-desk.tsx:1205-1217`) but no sentence links them.
- **Remains** - cooling lapse trend: current temperature and cooler working/down only (`dairy-desk.tsx:84-87`, `:155-177`).
- **Remains** - dump share as a decision: display only (`dairy-desk.tsx:179-183`); no dump action with a share input in `action-catalog.ts`.
- **Remains** - dairy bootstrap path with cost: still `buy-livestock` plus `dairy-bind-tank` as separate actions (`action-catalog.ts:385-389`, `:543-554`); no single path card.
- **Remains** - dairy actions surfaced: per-herd buttons (`dairy-desk.tsx:280-302`), desk actions (`:389-417`), catalog dairy entries (`action-catalog.ts:543-594`, `:920-930`).
- **Remains** - milk check with grade, SCC discount and net: no settlement receipt in any desk; the desk stops at the sale gate (`dairy-desk.tsx:148-153`).
- **Remains** - deal block and receipt: shared deal (`action-dialog.tsx:694-730`) and receipt (`:883-981`); no dairy-specific lines.

Newly found this pass:

- **Newly found** - the engine already publishes installed and required cooler capacity, the bound machine and a graded dump share from `get_dairy_status` (`animal-care.ts:1927`), but `HerdView` / `ParlourCrewView` carry only temperature, SCC and misses (`protocol.ts:3935-4006`), so the capacity numbers never reach the tank card.
- **Newly found** - the tank gauge is explicitly a 0-20 °C display scale, not a tank volume (`dairy-desk.tsx:169-174`); a student can read "full" from a gauge that measures temperature.
- **Newly found** - bulk-tank capacity still has two authorities: the constant `BULK_TANK_CAPACITY_L = 2000` (`dairy-operations.ts:524`, used at `livestock-tick.ts:1676` and `animal-care.ts:2005`) and the catalog `milk_capacity_l` on the machine (`machinery.ts:801`, `:1201`, `:1878`; enforced at `registry-livestock.ts:1559-1575`).
- **Newly found** - the Ration card's "Changing ration - production dips for N more day(s)" is now the clearest consequence sentence on the dairy surfaces (`animals-desk.tsx:647-659`); the equivalent sentence for a missed milking is still missing.

## What the prompt asks for

- The three assets `tmr_mixer`, `milking_parlor` and `bulk_tank` with condition, hours, service, fuel, configuration stamps, herd head and health, SCC, ration policy, tank temperature and capacity, milk inventory.
- The limits named: T1 acquisition, 75 hp for the mixer, 6 parlor stalls, 2,000 L tank, 7 / 28 / 14-day leads, and the dairy bootstrap from the opening layer flock.
- First effects: a bad ration lowering intake, a missed milking raising SCC, a cooling lapse raising tank temperature.
- Compounding: SCC and mastitis climbing, spoilage share rising, milk grade falling, wear and missed windows.
- The spread: one herd, shared milking capacity, contaminated milk, calves and water, processor standing.
- At the year boundary: herd health, SCC, contamination, temperature history, service debt, damaged output.
- First warnings (cause, ids, deadline, action) and recovery at a real cost: service, calibrate, clean, health work, cooling repair, dump and dispose, replace - once and bounded.
- The buyer view: grade and SCC discount the check; refused milk has no easy outlet; a damaged machine sells low.
- Ration mixer (components and policy), milking routine card, bulk tank card with temperature and spoilage, herd health and alert cards, dairy bootstrap card, milk check.
- A deal block before Confirm, an in-dialog receipt, and accessibility: keyboard path, icon-plus-text SCC/temperature/withdrawal, L or kg / °C / $, reduced motion, tooltips, 360 px fit.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dairy header with head, milk, SCC, tank temperature | yes | yes | partial | Summary chips and herd rows (`dairy-desk.tsx:316-350`, `:179-258`); milking panel (`animals-desk.tsx:1133-1255`) |
| Asset tiles for mixer, parlor and tank | partial | partial | no | Generic machine rows (`equipment-desk.tsx:247-290`); catalog rows unread (`equipment.json:918-999`) |
| Tank card: temperature, band, engine marks, dump thresholds | yes | yes | partial | Gauge and marks (`dairy-desk.tsx:155-177`); `dairy-plan.ts:25-89` |
| Tank litres against 2,000 L and spoilage share | partial | partial | no | Dump-share sentence only (`dairy-desk.tsx:179-183`); capacity exists engine-side (`animal-care.ts:1927`, `:2005`) |
| Milking card: due, done, missed, operator, hygiene | yes | partial | partial | `ParlourCrewView` (`protocol.ts:3993-4006`); rows (`animals-desk.tsx:1202-1224`) |
| SCC and mastitis board | yes | yes | partial | SCC and mastitis cells (`dairy-desk.tsx:210-221`); herd health tab (`animals-desk.tsx:1946-1956`) |
| Withdrawal and milk hold | yes | yes | partial | Badges (`dairy-desk.tsx:136-145`); hold row (`:248-257`); `milkHold` (`protocol.ts:3916-3921`) |
| Milk sale gate in engine order | yes | yes | partial | `SaleGateBanner` (`dairy-desk.tsx:148-153`); `milkSaleGate` (`dairy-plan.ts:402-499`) |
| Ration mixer with components, hazard, balance and intake | partial | partial | no | Completeness/missing/switch (`animals-desk.tsx:567-666`); `RationView` (`protocol.ts:3777-3800`); no `mix_tmr` action |
| Missed milking connected to SCC pressure | partial | partial | no | Adjacent rows only (`animals-desk.tsx:1205-1217`) |
| Cooling lapse trend | partial | partial | no | Current °C and cooler state (`dairy-desk.tsx:84-87`, `:155-177`) |
| Dump share as a decision | no | no | no | Display only (`dairy-desk.tsx:179-183`) |
| Dairy bootstrap path with cost | partial | partial | no | Separate buy + bind actions (`action-catalog.ts:385-389`, `:543-554`) |
| Dairy actions surfaced | yes | yes | partial | Per-herd (`dairy-desk.tsx:280-302`); desk (`:389-417`); catalog (`action-catalog.ts:543-594`) |
| Milk check with grade, SCC discount and net | no | no | no | No settlement receipt; only the sale gate (`dairy-desk.tsx:148-153`) |
| Deal block and receipt | partial | partial | partial | Shared deal (`action-dialog.tsx:694-730`) and receipt (`:883-981`) |

## Gaps

- The ration is readable but not editable: no component kg rows, no hazard codes as words, no expected intake or waste, no balance bar; `mix_tmr` is reachable only through the All tools form (`inputs.ts:598-612`).
- There is no milk check. Grade, SCC discount and net are never itemised, so a student cannot see why a check was short; the desk stops at the sale gate.
- Tank litres and capacity are absent. The gauge is a 0-20 °C teaching band, not a 2,000 L tank; the engine's capacity readout is dropped in the protocol.
- The three specialist assets have no dairy tiles: condition and Down come from a generic fleet row, and parlor stalls, mixer hp and tank capacity are catalog facts no desk reads.
- A missed milking and a rising SCC are shown side by side but never linked ("2 missed - SCC pressure persists"), and the same is true for a cooling lapse.
- There is no dump decision: `dumpShare` is read-only, so the player cannot choose to dump a load and see the loss before it happens.
- The dairy bootstrap is two unrelated actions with no card, cost or lead-time disclosure.
- Herd-wide effects are rows, not a story: no "this missed milking raised SCC across 62 head" sentence.
- Milk settlement and the processor's grade gate are not in the frontend; only the `MILK_HOLD` and `WARM_TANK` codes hint at them (`language.ts:69`, `:246`).

## Proposed UX

- **Dairy header** on the Dairy desk: cows, milk today, SCC band with words, tank temperature, litres against capacity and dump share, plus days to the next health task. One row, no gauge duplication.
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
- Carry the `get_dairy_status` fields (installed/required cooler capacity, bound machine, graded dump share) into `ParlourCrewView` or a new tank view (`animal-care.ts:1927`; `protocol.ts:3993-4006`).
- Publish the ration policy (components, hazard codes, expected intake, waste) from `RationView` (`protocol.ts:3777-3800`) and the engine's `mix_tmr` result (`inputs.ts:598-612`).
- Add milk check settlement lines (grade, SCC discount, haul fee, net) to a typed dairy or sales slice; none exists today.
- Project tank litres beside `tankTempC` (`protocol.ts:3999`), or state "capacity not published".
- Expose a cooling-lapse trend (temperature history) or mark it "not published"; the herd carries only the current reading.
- Add a dump action with a bounded share to `action-catalog.ts`, or keep the share read-only and say so on the card.
- Surface `milkingsMissed` and SCC together with an engine-worded consequence (`protocol.ts:3993-4006`).
- Carry the dairy bootstrap as one path (buy herd -> bind tank -> first milking) with cost and lead time, reusing `buy-livestock` and `dairy-bind-tank` (`action-catalog.ts:385-389`, `:543-554`).

## Accessibility

- Keyboard path: Dairy page -> herd section -> action -> Confirm -> milk check; Escape closes one dialog and returns focus.
- SCC, temperature, hazard and withdrawal are icon plus text with numbers ("SCC watch - 240k, tank 4 °C"), never colour alone.
- Milk in L or kg, temperature in °C, feed in kg and money with tabular figures.
- Reduced motion: the tank gauge settles; a mastitis warning does not flash (`juice.ts:14-22`).
- Tooltips for SCC, TMR, hazard codes, spoilage, withdrawal and parlor hygiene from `glossary.ts:223-238` (not re-verified this pass).
- The mixer and milking card fit 360 px with no horizontal overflow; component steppers and Confirm are 44 px targets.
- A missing tank probe reads "not published - no reading", never 0 °C or a green dot.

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
- [ ] No raw asset id (`tmr_mixer`, `milking_parlor`, `bulk_tank`), tool name or JSON appears on a player surface; the machine is named in words.
- [ ] Ration kg, milking count and dump share are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The ration and milking dialogs show the deal (intake, count, SCC direction, cost, cash before -> after) before Confirm and end in a receipt with "Do another".
- [ ] The milking dialog is 360 px overflow-free and axe serious/critical clean, and SCC and tank temperature read without colour.
- [ ] The tank card shows litres against the bound tank's capacity, and a herd with no bound tank says so in words.

## Core dependencies (out of scope)

- Ration evaluation, SCC, mastitis, milk spoilage, cooling and herd health are engine procedures; the UI displays them.
- Milk grade, settlement multipliers, asset capacity and buyer gates are engine/catalog truth (`equipment.json:918-999`, `dairy-plan.ts:402-499`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
