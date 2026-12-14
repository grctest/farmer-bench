# Stone picker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-23-stone-picker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the crop desk's stone survey already pairs a load-vs-tolerance meter with a pick/skip verdict, the 3 ac/h hours chip, an after-pass bruise estimate and a `Plan stone pass` action, but the dockage consequence, the schedule impact, the cost comparison below tolerance and any picking history are missing.

## What the prompt asks for

- Make the stone load visible: field stone class, crop tolerance ceiling and a before/after meter.
- Teach that picking is selective: it pays above the ceiling and wastes a slow pass below it.
- Make the 3 ac/h capacity felt so field choice matters.
- Link stone removal to the harvest consequence that is actually modeled (dockage) without overpromising.
- Keep picker wear, service, breakdown, repair and lay-up on one asset page.
- Keep every pass traceable to the field's stone history.
- Provide a Stone Picking Planner, a stone survey card, a slow-pass notice, a below-ceiling refusal and a harvest dockage note.
- Queue picking per field, show each field's stone class and expected dockage gain, and let the AI cockpit show each pass and its harvest consequence.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stone load vs crop tolerance meter | yes | partial | partial | `StoneRow` with a native `<meter>`, `pick`/`skip` badge and headline (`field-pass-planner.tsx:53-114`); values come from the field view (`observe-views.ts:2867-2882`); Manual sees only raw field facts (`field-desk.tsx:88-95`) and the AI sees tool calls in the trace (`decision-trace-panel.tsx:190-200`) |
| 3 ac/h time cost | partial | no | no | `{survey.hours} h · 3 ac/h` (`field-pass-planner.tsx:79-83`) derived from `STONE_PICKER_ACRES_PER_HOUR` (`field-ops-plan.ts:3-4`, `52-55`); no window end and no queue impact |
| Below-ceiling warning, choose anyway | partial | no | no | Headline "Below tolerance ... skip" plus a `Plan pass anyway` button (`field-pass-planner.tsx:64-65`, `104-110`); no cost-versus-savings number |
| Before/after stone and bruise estimate | partial | no | no | `After pass: {stoneAfterPick} load · {bruiseRiskAfterPickPct}% bruise risk` (`field-pass-planner.tsx:95-102`); after-pick is `load - 1` (`observe-views.ts:2871`) |
| Harvest consequence (dockage) | no | no | no | Bruise risk is published (`soil-grading.ts:383-394`) and the potato cure forecast includes stone load (`observe-views.ts:2883-2924`) but no frontend renders dockage or the cure forecast |
| `stone_pick` action with machine/operator | yes | partial | partial | `stone-pick` action prefilled from the row (`action-catalog.ts:63-73`; `field-pass-planner.tsx:107`); Manual reaches it through the generic `start_work_order` form (`scheduler.ts:340-360`) |
| Picker asset page (condition, hours, service, repair, lay-up) | partial | partial | partial | Generic dossier, service marker, repair and auction sections (`equipment-desk.tsx:758-1261`); machine care wizard (`machine-care-wizard.tsx:24-80`) |
| Picking log / stone history | no | no | no | Records is a generic id index (`records-dialog.tsx:38-60`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **Dockage is the modeled consequence and it is never shown.** The survey shows a bruise percentage (`field-pass-planner.tsx:95-102`) but not what it costs at harvest, so the player cannot weigh a 14 h pass against a grade loss.
- **One pass removes one class, silently.** The engine removes exactly one stone class per pass (`crop-operations.ts:2035-2037`) and the UI mirrors that (`observe-views.ts:2871`), yet nothing says a second pass may be needed on a very stony field.
- **The slow pass has no schedule context.** The hours chip exists, but there is no window end and no "what else slips"; the booking board lives only inside the machine dossier (`equipment-desk.tsx:1145-1191`).
- **Below the ceiling, the warning lacks the arithmetic.** `Plan pass anyway` (`field-pass-planner.tsx:109`) does not show cost versus expected savings, so the "honestly small result" is only discovered afterwards.
- **No survey means no row at all.** Unknown verdicts are filtered out (`field-pass-planner.tsx:210-212`), so a field without stone data silently disappears instead of saying `no stone survey` - the opposite of the prompt's honesty rule.
- **Condition and wear never reach the preview.** The dossier shows condition (`equipment-desk.tsx:768-774`), but the stone row does not say that a worn picker covers fewer acres.
- **Wet or frozen ground is a hidden penalty.** The engine adds compaction and posts a notice (`crop-operations.ts:2041-2090`), and tramples a young stand (`2066-2072`), but the planner shows no trafficability warning.
- **No shop compare card.** The equipment shop tab is a single `Buy machinery` button (`shop-dialog.tsx:126-136`), so new/used/lease, 2.4 m and 3 ac/h are not comparable in place.

## Proposed UX

- **Stone card** per field: `Stone load 2 / tolerance 0 · potato` on a meter, a `Pick` chip, `14 h at 3 ac/h`, and a primary `Plan stone pass`; a secondary `Skip - below tolerance` when applicable.
- **Expandable detail** under the meter: `One pass removes one stone class: 2 -> 1`, `Bruise risk 4.2% -> 1.1% est.`, `Diesel and cost est.` and `Queue: 14 h, finishes day 8`.
- **Below-ceiling card**: `The crop can tolerate this load - a pass costs ~14 h and ~$X to avoid ~$Y est. dockage`, with `Skip` as the primary and `Pick anyway` as the quiet secondary.
- **Trafficability warning** when the field is saturated or frozen: `Wet ground: picking adds compaction - wait for a drier window`.
- **No-survey state** per field: `No stone survey - scout before planning`, never an implied clean field.
- **Harvest dockage note** on the harvest card once a pass settles: `Stones reduced: est. dockage 4.2% -> 1.1%`.
- **Picker asset page**: condition ring, hours, service due, attached tractor, and the last stone passes with field and hours.
- **Primary flow:** field card raises `Stone load high` -> planner shows meter, hours, bruise before/after -> confirm -> stone meter falls, dockage forecast improves, log records the pass -> next stony field or skip.
- **AI cockpit:** a per-pass group in the decision trace with field, acres, hours, stone removed and the booked bruise outcome (`decision-trace-panel.tsx:320-340`).

## Data and server needs

- Publish a harvest dockage forecast in percent and money next to `stoneBruiseRiskPct` (`observe-views.ts:2867-2882`; `soil-grading.ts:383-394`) so the before/after can be priced.
- Expose passes needed (`ceil(load / 1)` bounded) or the per-pass removal rule as a typed field so the UI does not hardcode `-1` like `field-ops-plan.ts:47` does today.
- Surface `cureForecast` (`observe-views.ts:2883-2924`) in a field view type; it is currently an orphan projection with no consumer.
- Keep `stoneLoad` honest for non-stone-sensitive crops (`observe-views.ts:2587`) and return an explicit `stoneSurvey: 'none'` rather than omitting the key.
- Include picker condition and acres-per-hour in the machine projection (`protocol.ts:1017-1063`) for the preview and shop compare.
- Provide a typed stone-pass record (field, day, hours, load before/after, bruise before/after) for the log.

## Accessibility

- The meter is a native `<meter>` with `aria-valuetext` already (`field-pass-planner.tsx:36-48`); the survey also needs a text line so the visual meter is redundant, not required.
- Warning states use icon plus text; the below-ceiling verdict is a sentence, not a color.
- Reduced motion removes the stone-map shading animation; the numeric load and verdict still update.
- Units always shown: ac, ac/h, h, L, hp, m, t, %; money with separators.
- The planner is fully keyboard operable and the primary action follows the preview.

## Player mental model and learnability

- **Prerequisites:** the student knows a stony field is hard on root crops and that harvest can dock for stones.
- **Likely misconception:** picking stones always pays. Below the crop's tolerance ceiling a 3 ac/h pass costs more than it saves, so the survey verdict must lead the decision.
- **First success:** pick a field clearly above tolerance and see the bruise estimate and harvest forecast improve.
- **Teaching order:** the survey and tolerance ceiling, the slow-pass time cost, the dockage link, then field selection.
- **Safe practice:** a below-ceiling field warns but can still be forced with a small honest result; a rejected pass does not double-pick or double-charge.

## Usability risks

- **Picking a below-ceiling field** - prevention: the cost-versus-savings line and a `Skip` primary; recovery: `Pick anyway` stays available and the result is honestly small.
- **Underestimating the time cost** - prevention: hours, window end and queue impact in the row; recovery: the booking board shows what slips.
- **Expecting a quality gain the engine does not model** - prevention: dockage is the only promise; recovery: the harvest report is the truth.
- **Trusting a field with no survey as clean (trust)** - prevention: an explicit `No stone survey` row; recovery: survey before planning.

## Emotional experience and pacing

- **Before:** patient assessment - is this ground worth the hours?
- **During:** slow, physical, attentive work with a visible before/after.
- **After:** satisfaction of a cleaner field and a better grade forecast.
- **Peak and ending:** the stone meter falling is the peak; the harvest dockage note is the ending. Remove the waste of a long pass that did not pay.

## Juice and feedback moments

- **Stone load falls** (level 2): the meter drops and the bruise figure ticks down to its final value; reduced motion: final values; sound: stone rattle, opt-in.
- **Survey verdict settles** (level 1): the tolerance line and verdict text update; reduced motion: same; sound: none.
- **Slow-pass notice** (level 1): the hours chip expands with the window end; reduced motion: same; sound: none.
- **Below-ceiling recommendation** (level 1): the skip card appears with the cost comparison; reduced motion: same; sound: none.

## Open questions

- Is 3 ac/h slow enough to make field choice meaningful, or just tedious?
- Do students connect stone picking to harvest dockage without a hint?
- Should the game model a bruise-quality effect, or is dockage enough?

## Acceptance criteria

- [ ] A student can decide whether to pick a field and run the pass without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The stone load and crop tolerance are shown as a comparable meter with a text equivalent.
- [ ] A below-ceiling field is warned with cost versus savings, and the result is honestly small if forced.
- [ ] The 3 ac/h time cost, window end and queue impact are visible before confirming.
- [ ] The modeled harvest consequence is visible after the pass.
- [ ] A field with no survey says so instead of disappearing.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The picking log persists and is inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-pick.

## Core dependencies (out of scope)

- The stone load, crop tolerance, dockage and fuel math are engine-owned.
- Stone removal is consumed by harvest dockage today; a bruise/blight-quality effect must appear only if the engine consumes persisted stone state.
- The below-ceiling gate depends on defined stone data; a missing survey is an engine/projection decision, not UI copy.
- Working width, tractor requirement and throughput come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
- **Still open** (this report's own Gaps):
  - **Dockage is the modeled consequence and it is never shown.** The survey shows a bruise percentage (`field-pass-planner.tsx:95-102`) but not what it costs at harvest, so the player cannot weigh a 14 h pass against a grade loss. - still open
  - **One pass removes one class, silently.** The engine removes exactly one stone class per pass (`crop-operations.ts:2035-2037`) and the UI mirrors that (`observe-views.ts:2871`), yet nothing says a second pass may be needed on a very stony field. - still open
  - **The slow pass has no schedule context.** The hours chip exists, but there is no window end and no "what else slips"; the booking board lives only inside the machine dossier (`equipment-desk.tsx:1145-1191`). - _likely addressed - verify_ (wave: "machine identity page")
  - **Below the ceiling, the warning lacks the arithmetic.** `Plan pass anyway` (`field-pass-planner.tsx:109`) does not show cost versus expected savings, so the "honestly small result" is only discovered afterwards. - still open
  - **No survey means no row at all.** Unknown verdicts are filtered out (`field-pass-planner.tsx:210-212`), so a field without stone data silently disappears instead of saying `no stone survey` - the opposite of the prompt's honesty rule. - still open
  - **Condition and wear never reach the preview.** The dossier shows condition (`equipment-desk.tsx:768-774`), but the stone row does not say that a worn picker covers fewer acres. - still open
  - **Wet or frozen ground is a hidden penalty.** The engine adds compaction and posts a notice (`crop-operations.ts:2041-2090`), and tramples a young stand (`2066-2072`), but the planner shows no trafficability warning. - still open
  - **No shop compare card.** The equipment shop tab is a single `Buy machinery` button (`shop-dialog.tsx:126-136`), so new/used/lease, 2.4 m and 3 ac/h are not comparable in place. - _likely addressed - verify_ (wave: "dealer browser/compare")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
