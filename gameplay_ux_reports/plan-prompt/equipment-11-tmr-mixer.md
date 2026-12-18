# TMR mixer wagon - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-11-tmr-mixer.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - `mix_tmr` is a real engine tool with four component families (hay, silage, grain/protein alias, mineral-mix), share-bound validation, pad-condition inputs, a machine gate with fuel and calibration debits, and a persisted ration plus a 7-day dairy top-dress; the herd Ration card already shows completeness, the missing components, the switch-penalty clock and the mixer-calibration debit. But there is no Ration Builder, no balance meter with an expected milk/health effect, no feed-inventory chips, no milk-response card, and the mixing verb is not a curated action - it exists only in the raw tool list, with a friendly label and field grouping but no guided form.

## What the prompt asks for

- A complete ration as a satisfying recipe: four components, visible proportions, a mix order, and an obvious "balanced" state.
- Omissions shown as real milk and health costs - a partial ration is not a cheap ration.
- Feed inventory, wagon fuel and batch capacity visible before committing.
- The dairy response made legible: milk, components, SCC and health move because of the ration.
- Wagon condition, service, breakdown and winter lay-up kept in the same feeding ritual.
- Every mix traceable in records with its cost and outcome.
- Guided Farm: a Feed the herd card, Ration Builder dialog, Feed-short recovery card and milk-response card.
- Manual: component rows in a mix work order, feed-inventory panel, wagon status, calibration, repair and lay-up.
- AI cockpit: a feeding job view with the chosen ration, amounts, mix order, yard conditions, expected versus actual milk response, and every rejection with its reason.
- Failure recovery for missing components, empty feed or diesel, mud/frozen pads, broken wagon, cold start, rejected repair, and retries without double charges.
- A crew feeding duty, a standing feeding plan, and an auto-feeder handoff, all logged.
- Accessibility: keyboard steppers and mix-order controls, text-plus-icon balance meter, reduced motion, units, 360 px layout, axe-clean builder.
- Playability: Mix disabled while incomplete with the reason visible, and a receipt with a do-another action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Feed card with ration, balance meter, one-tap mix | partial | no | no | Ration card with completeness bar, missing list, switch clock and line table (`animals-desk.tsx:567-660`); Feed suggestion (`suggestions.ts:150-160`); no one-tap mix |
| Four component rows with inventory chips and kg steppers | no | no | no | Only a ration readout (`herd-plan.ts:1486-1557`); the tool takes four component families (`inputs.ts:655-674`) but no UI composes them |
| Stacked proportion bar and mix-order list | no | no | no | No proportion visual or order control anywhere; `mix_tmr` accepts component lots and kg (`inputs.ts:598-674`) |
| Balance verdict naming the missing component and its effect | partial | partial | no | "Missing: ..." text (`animals-desk.tsx:643-645`); "Ration incomplete" badge on the herd list (`animals-desk.tsx:3072-3077`); no expected milk/health effect |
| Mix preview: batch kg, per-cow cost, diesel, hours, milk/health delta | no | partial | no | The generic action dialog previews any action (`action-dialog.tsx:506-560`), but `mix_tmr` is not curated and has no summary lines (`action-summary.ts` has no TMR entry) |
| Next-day milk-response card against the forecast | no | no | no | No milk-response view; the only sparkline is the market close (`market-desk.tsx:306,433`); the TMR top-dress is stamped engine-side (`registry-livestock.ts:934-993`) |
| Wagon condition, service, calibration, breakdown, lay-up | partial | partial | no | Generic machine dossier (`equipment-desk.tsx:1419-1484`) and calibration board (`:1656-1748`; `machine-dossier.ts:783`); the mixer consequence is stated (`machine-dossier.ts:444-445`); no dairy-specific wagon page |
| Feed inventory and restock beside the ration | partial | partial | no | Inventory lots appear as generic option labels with quantity (`entity-options.ts:415-445`); no per-component days-of-feed chip |
| Saved rations per herd stage | no | no | no | No saved-ration UI; the engine mints a `RATION-...` id from consultation (`consultation.ts:1015-1054`); `rationId` is a raw input (`registry-livestock.ts:676-681`) |
| Short component queues the job, never a silent partial ration | partial | partial | no | Engine refuses incomplete TMR (`inputs.ts:681`) and out-of-bounds shares (`:744-756`); the generic dialog shows the error with no restock next step |
| Mud / frozen-pad warning with "mix anyway" | no | no | no | Engine accepts `padWaterFraction`, `padTemperatureC`, `silageFrozen` (`inputs.ts:633-639,891-944`); no UI reads them |
| Records: mix log with composition, cost, milk delta | partial | partial | no | Generic journal; no mix log |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The mixing verb is not curated. `action-catalog.ts` offers `feed` (`392-400`) but not `mix_tmr`, so Guided Farm can never compose a ration; Manual can only reach it through the full tool list. The frontend does label it (`tool-labels.ts:28`) and groups its fields (`action-fields.ts:1381`), but no guided form exists.
- The Ration card is read-only. It shows completeness, missing names and a switch clock (`animals-desk.tsx:567-660`; `herd-plan.ts:1505-1557`), but it cannot open a builder or launch a mix.
- No proportion or order. `rationLines` renders text rows (`herd-plan.ts:1560-1625`); the four components, their shares and the mix order are never drawn.
- Feed inventory is not contextual. Lots are a flat picker with quantities (`entity-options.ts:415-445`); there is no "hay 42 t, 18 days" chip per component, and no restock action beside it.
- The wagon is disconnected from the ration. The mixer debit on the card comes from the persisted ration (`herd-plan.ts:1596-1597`), while the wagon's calibration lives on the Equipment desk (`equipment-desk.tsx:1656-1748`); the only dairy link is the raw machine gate in `mix_tmr` (`inputs.ts:891-980`).
- No outcome budget. Nothing shows diesel (5 L/h catalog), hours, cost per cow, batch total or expected milk/health delta before mixing; the engine knows the fuel and wear (`inputs.ts:949-980`; `equipment.json:928`).
- No milk response. The engine stamps `fedTMRUntilDay` (`registry-livestock.ts:934-993`), but the UI never shows the stamp, its expiry or an actual-versus-forecast comparison.
- The pad-condition decision is engine-only: wet, frozen or caked feed arguments exist (`inputs.ts:633-639,891-944`) but no card explains the penalty or offers "mix anyway".
- No batch capacity, no saved rations, no mix log.
- The wagon's catalog capabilities read `construct` (`equipment.json:935`), so the machine's dairy role is not even named in its dossier.
- AI cockpit has no feeding job view: the trace shows calls and rejections (`decision-trace-panel.tsx:335-337`), not the ration, amounts or milk follow-up.
- (new) `RationView` still publishes components as bare strings with no amounts or order (`protocol.ts:3777-3800`), so even a future builder has no per-component data to render from today's context.

## Proposed UX

- **Feed the herd card** (Guided): herd count, days of feed, today's ration as a small stacked bar with a missing-component chip, a milk sparkline and one primary `Mix a batch`, plus `Feed stored ration` as secondary.
- **Ration Builder dialog:** four rows - hay, silage, grain, mineral-mix - each with an inventory chip ("42 t · 18 days"), a kg stepper bounded by stock and batch capacity, and its share of the bar. The stacked bar closes to 100% with a verdict: "Complete - balanced" or "Missing mineral-mix - milk and health will drop". A mix-order list has move-up/move-down buttons as well as drag.
- **Preview footer:** batch weight, kg per cow, cost per cow, batch total, diesel, mixing hours and expected milk/health delta, clearly labelled a forecast. A pad-condition badge warns when the yard is muddy or the silage frozen, with `Wait` and an explicit `Mix anyway` that records the penalty.
- **Mix receipt:** composition, cost, hours and the scheduled milk follow-up, with `Mix another batch`; the same receipt lands in records.
- **Next-day milk card:** actual versus forecast on the sparkline, a delta chip, and a link back to the mix receipt.
- **Wagon page:** a role banner ("This wagon mixes the dairy ration"), condition, hours, service, calibration with the ration-output consequence, fuel and lay-up, with a link back to Feed.
- Primary flow: Feed card -> builder -> components from inventory -> balance verdict -> preview -> Mix -> receipt -> next-day milk card -> restock or adjust.

## Data and server needs

- Curate `mix_tmr` in `action-catalog.ts` with component pickers drawn from inventory feed lots and a machine picker filtered to delivered, serviceable `tmr_mixer` rows.
- Project per-component inventory (product, kg, days at the herd's burn rate) into the builder; quantity data already exists for inventory lots (`entity-options.ts:415-445`).
- Extend `RationView` with component amounts and mix order, not only component names (`protocol.ts:3777-3800`).
- Add `mix_tmr` summary lines (batch kg, per-cow kg, cost per cow, batch total, diesel, hours, forecast delta) to `action-summary.ts`.
- Link the ration's `rationOutputDebitPct` to the wagon machine id so the calibration board and the ration card tell one story.
- Project the milk-response follow-up: the TMR top-dress stamp and its expiry, plus milk-test history for the actual-versus-forecast card.
- Return pad-condition penalties and the missing-component restock step in structured form.

## Accessibility

- Steppers take arrow keys and typed entry; the mix-order list has move-up/down buttons as well as drag; Tab runs components, order, preview, Mix.
- The balance meter reads as text ("3 of 4 components"), not colour alone.
- Reduced motion disables the drum animation and number tweening; the final values are unchanged (`global.css:216`).
- Quantities always carry units (kg, t, L, h) and per-cow cost is explicitly labelled.
- Escape closes the builder with a discard guard when the draft is dirty and returns focus to the Feed card.
- At 360 px the four rows and the bar stack without horizontal overflow; 44 px targets on steppers and Mix; axe clean with the builder open.

## Player mental model and learnability

- **Prerequisites:** the student knows a dairy herd eats a daily ration, that feed sits in inventory, and that milk responds to what cows eat.
- **Likely misconception:** a partial ration is a cheap ration. The verdict must name the missing component and its effect before Mix.
- **First success:** build the fixed four-ingredient guided ration, mix it, and see the next-day milk card compare actual to forecast.
- **Teaching order:** Feed card -> four components -> balance verdict -> mix order -> cost per cow -> yard conditions and saved rations.
- **Safe practice:** a short component queues the job with a restock next step and never burns diesel on a silent partial ration; a rejected repair leaves cash and the wagon unchanged.

## Usability risks

- **Mixing with a missing component** - prevention: the verdict names the missing feed and its milk/health effect, and Mix stays disabled with that reason; recovery: a restock shortcut, with the herd keeping its current feed state.
- **Forcing a mix on a muddy or frozen pad** - prevention: a condition warning with the expected penalty and a wait option; recovery: the penalty is recorded and shown afterwards if mixed anyway.
- **Trusting per-cow cost as the batch total** - prevention: per-cow and batch totals sit side by side; recovery: the records log reconciles cost per mix.
- **Laying the wagon up and forgetting to reactivate** - prevention: the wagon reads unavailable until reactivated; recovery: the Feed card flags the herd unfed and links to activation.
- **Unknown feed stock read as plenty** - prevention: every component chip says tons on hand or "stock unknown"; recovery: the restock action sits beside the chip.
- **Mix enabled while incomplete** - prevention: the button is disabled with the verdict as its visible reason, not a silent grey; recovery: restock or an explicit "mix anyway" that records the penalty.

## Emotional experience and pacing

- **Before:** custodial pride - the herd depends on this morning's ration.
- **During:** recipe-like focus as the proportions balance.
- **After:** satisfaction when milk follows the forecast; honest concern when health flags appear.
- **Peak and ending:** the verdict turning "Complete - balanced" is the peak; the next-day milk response is the ending. Remove the anxiety of an unexplained milk dip.

## Juice and feedback moments

- **Balance verdict settles** (level 1): the stacked bar closes to 100% and the verdict text changes; reduced motion: instant verdict; sound: none.
- **Mix runs** (level 2): the wagon drum turns and the bunk fills; reduced motion: static fill with final numbers; sound: mixer hum, opt-in.
- **Milk response card** (level 2): actual and forecast lines draw together on the sparkline; reduced motion: final numbers with a delta chip; sound: none.
- **Short component** (level 1): the missing row is outlined with the restock action; reduced motion: same; sound: none.

## Open questions

- Is per-cow cost or total batch cost the number a student understands better for choosing a ration?
- How many days does a milk-response signal need before it is attributable to the ration rather than noise?
- Should mix order be taught as fixed first, or shown as a free choice with a warning from day one?

## Acceptance criteria

- [ ] A student can build and feed a complete ration without reading JSON or a tool name.
- [ ] The balance meter names the missing component and its expected effect before mixing.
- [ ] The mix preview shows feed, diesel, hours, cost and expected milk/health delta.
- [ ] The next-day milk card compares actual to forecast and links to the mix that caused it.
- [ ] A short component queues the job with a restock next step; it never yields a silent partial ration.
- [ ] A forced mix in mud/frozen conditions records the penalty and shows it afterwards.
- [ ] Feed, cash, hours and condition each change exactly once per mix.
- [ ] The wagon's service, repair, lay-up and resale states are reachable from the same asset page.
- [ ] No raw tool name, JSON or feed id appears in the builder; components are named feeds.
- [ ] Each kg stepper is bounded by inventory and batch capacity, unit-labelled, and defaults to the balanced amount.
- [ ] Per-cow cost and batch total are shown together, and the milk/health delta is labelled a forecast before Mix.
- [ ] A component with unknown stock reads "stock unknown", never as full, and a test names that behaviour.
- [ ] Mix is disabled with the missing-component reason visible, and the mix ends in a receipt with a do-another action.
- [ ] At 360 px the builder has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The exact milk-yield, SCC and herd-health response to a ration, feed digestibility, and the per-component nutrient math are engine-owned.
- Batch capacity and the mixer's tank default must come from the engine; the UI must not show a capacity the simulation does not enforce.
- Whether a mixer-specific calibration debit is consumed by settlement is engine-dependent; if it is not live, show calibration as read-only status instead of a dead control.
- Diesel pricing, maintenance cost, repair downtime and auction economics are engine numbers; the UI displays the final amounts.
