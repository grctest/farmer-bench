# Pasture and grazing-lease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Animals desk already has a rotation board with rest and residual gates, a stocking gauge with the overstock penalty, a reserves card and a grazing lease sheet that shows the honoured rent basis, but there is no pasture map, no acre/AUM mode switch on the lease form, no graze preview beyond the generic dry run, and per-field intake is explicitly not published.

## What the prompt asks for

- See the grass before the herd: forage demand, leased acres or AUMs, standing forage, rest, residual, water, fence and stocking density.
- Lease honestly by acres plus a per-acre rate or by AUM plus a per-AUM rate, mutually exclusive, with the basis and rent schedule shown.
- Rotate within the rules: assign pasture, check rotation, graze, rotate on, fix the fence and heat the water, knowing how a leased field becomes grazable and without assuming a paddock-creation tool.
- Let paddocks recover: rest the vacated paddock, watch parasite load decay and degraded ceilings recover, and do not invent a rest action.
- Watch stocking: animal-unit conversion, aggregate acres, sustainable density, condition penalty and mortality uplift when overstocked.
- Feed and condition: grazed intake sufficiency, reserve cover, condition, products, stored forage as a winter fallback without double counting.
- Judge the year: rent, feed, condition, mortality and terminal NAV, with technical support reported separately from economic viability.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pasture status readout | yes | yes | partial | `RotationBoard` `animals-desk.tsx:2241-2387`; `pastureDeskView` `observation.ts:1589-1660` |
| Pasture map with paddock tiles | no | no | no | paddocks are stacked bordered cards `animals-desk.tsx:2314-2384`; no map or herd highlight |
| Lease by acre or AUM, exclusive | partial | partial | partial | basis sentence `animals-desk.tsx:2680-2685`; both fields exposed `action-fields.ts:578-586`; engine clamps `lease-engine.ts:120-148` |
| Rent schedule and annual cost preview | partial | partial | partial | installments row `animals-desk.tsx:2618-2630`; generic dry run `action-dialog.tsx:420-500` |
| Assign pasture to a field | partial | yes | partial | `manage_pasture` `action-catalog.ts:362-370`; `assign_pasture` chosen as fallback `animals-desk.tsx:2755-2757` |
| Check rotation gates | yes | yes | partial | per-paddock button `animals-desk.tsx:2371-2382`; gate `grazing.ts:476-527` |
| Graze and rotate with rest reset | yes | yes | partial | buttons `animals-desk.tsx:2374-2379`; `grazePaddock` `grazing.ts:269-336`; `advancePaddocksNight` `:404-475` |
| Fence and water repair | yes | yes | partial | words at `animals-desk.tsx:2355-2362`; buttons appear only when broken `:2378-2379` |
| Stocking density against the band | yes | partial | partial | gauge `animals-desk.tsx:2426-2438`; penalty sentence `:2439-2445`; basis `:2449-2453` |
| Per-field intake when density aggregates acres | no | no | no | `NotPublished` `animals-desk.tsx:2454-2457`; protocol comment `protocol.ts:1783-1788` |
| Reserves and grazed intake without double counting | partial | partial | partial | `ReservesCard` `animals-desk.tsx:2462-2497`; no cover days `:2487-2494` |
| Season summary separating technical and economic | partial | n/a | n/a | pasture rows `season-recap.ts:536-571`; no viability split |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- There is no pasture map. The board is a sorted list of cards (`animals-desk.tsx:2314-2384`); the player never sees paddock layout, herd position or rest at a glance.
- The lease form has no basis tabs. Both per-acre and per-AUM inputs are offered together (`action-fields.ts:578-586`), and when both are filled the engine silently honours AUM (`leases.ts:1399-1405`); the sheet explains it only afterwards (`animals-desk.tsx:2680-2685`).
- No live annual or monthly cost line before signing: the Lease pasture button opens the derived generic form (`animals-desk.tsx:2559-2569`), and the schedule appears in the sheet only after the lease exists.
- The empty state tells the player to "Establish one from a pasture field" (`animals-desk.tsx:2262-2267`), which assumes a paddock-creation tool; the prompt explicitly asks for the path from a leased field to grazable without that assumption.
- Residual with no reading prints "not published" (`animals-desk.tsx:2350-2354`), which is honest, but a `0 cm` reading and a missing reading look alike in the summary row.
- Per-field intake is not shown; the card names the gap (`animals-desk.tsx:2454-2457`) but cannot draw the discrepancy the prompt requires between density over all acres and intake from one field.
- The reserves card has no grazed intake and no days of cover (`animals-desk.tsx:2487-2494`).
- The assign path is split between `manage_pasture action=assign` and `assign_pasture`; the card picks whichever exists (`animals-desk.tsx:2755-2757`) without explaining the difference.
- Herd forage demand is not drawn anywhere; the stocking card shows animal units and density but no demand-versus-supply line.
- The rotation board is capped and says so (`animals-desk.tsx:2814-2819`; `PastureDeskView.truncated` `protocol.ts:1870-1873`), but has no graceful map/table fallback for a large paddock count.
- The rest bar exists (`animals-desk.tsx:2336-2340`) but there is no "no rest action exists" teaching beat; recovery is only implied.

## Proposed UX

- **Pasture map (one card on the Animals desk):** acre-weighted paddock tiles with grass-height fill, a rest ring, water and fence icons, the herd's current paddock outlined, and a table view toggle. Selecting a tile scrolls the rotation board to that paddock.
- **Lease sheet tabs:** a two-tab control (Per acre / Per AUM). Each tab shows its own inputs and a live line - `120 ac x $210/ac = $25,200/yr · two installments $12,600 on day 1 and day 215` or `180 AUM x $200/AUM = $36,000/yr`. The inactive tab is disabled with the reason written out, and the conversion line stays visible.
- **Rotation board:** keep the `Next: P-3 because 24 rest days and 8 cm residual` sentence (`animals-desk.tsx:2284-2293`), add a rest bar per row and a plain "why blocked" sentence from the rotation code.
- **Paddock card:** a compact header (acres, kg/ha, herd, rest x/y, residual with band, parasites, fence, water), one-line warnings, then Graze / Rotate / Check / Fix fence / Heat water as the only verbs.
- **Stocking card:** keep the gauge and penalty sentence; add the density basis and a demand-versus-supply line when the engine publishes herd demand, otherwise an honest unavailable note.
- **Reserves card:** name grazed intake, stored feed and cover days when each is published; keep the no-double-count sentence.
- **Primary flow:** map -> paddock -> check rotation -> preview (rent or grazing days, rest reset, density after) -> confirm -> receipt -> tile and journal update.
- **Progressive disclosure:** the map is the only new surface; lease, stocking and reserves stay compact cards below it.

## Data and server needs

- `PastureDeskView` already carries paddocks, stocking, reserve, leases, pasture acres, `acresPerAum` and capacity (`protocol.ts:1857-1876`); add a stable herd-to-paddock link for map highlighting and explicit `restDaysRequired` and residual band words per paddock (already typed at `protocol.ts:1783-1830`).
- Publish the graze preview (rent or grazing days, rest reset, density after, condition risk) from the same engine numbers the Night pass uses (`grazing.ts:269-336, 404-475`).
- Add a `basis` enum to the `lease_pasture` input so the form can switch honestly instead of sending both fields (`leases.ts:1319-1400`); keep the AUM clamp engine-side (`lease-engine.ts:131-148`).
- Per-field intake needs an engine split; until then the UI carries the named gap (`animals-desk.tsx:2454-2457`).
- The paddock slice is capped at `MAX_DESK_ARRAY` (`observation.ts:252`, `:1599-1600`); the map must honour `truncated` rather than silently dropping paddocks.

## Accessibility

- Keyboard: map tiles focusable with arrow-key navigation, Enter to select and Escape to return to the board; lease tabs with Home/End.
- No colour-only status: rest, residual, water and fence each carry an icon and a word (`animals-desk.tsx:2341-2362` already pairs words with colour).
- Units with tabular figures: acres, AUM, kg/ha, cm, days and dollars; glossary entries exist for AUM (`glossary.ts:251`) and stocking density (`:280`), and residual/rest need the same first-use treatment.
- The map has a table view; reduced motion removes tile transitions while the numbers stay.
- 360 px: the map collapses to the paddock table with no horizontal overflow and the lease tabs remain reachable.
- 44 px tiles and buttons; axe has no serious/critical violations on the board and with the lease sheet open; each tile's accessible name matches its visible label ("Paddock 4 - 12 days rest", not `tile-4`).

## Player mental model and learnability

- **Prerequisites:** grass grows back when rested; cows eat a lot; rented land has rent and terms.
- **Likely misconception:** a paddock with green grass is ready. Rest days and residual height matter more than colour, so the card shows both before the graze button.
- **First success:** one full rotation where the herd gains condition and the vacated paddock starts recovering.
- **Teaching order:** the map, then a lease, then a graze, then a rotate, then rest, then stocking density.
- **Safe practice:** practice herd; grazing decisions show a preview; the lease is confirmed with its cost.

## Usability risks

- **The herd is grazed on an unrested paddock** - prevention: the rest bar and rotation badge on every tile and row; recovery: the post-graze regrowth penalty is explained.
- **AUM and acres are confused** - prevention: the lease tabs show the conversion and total animal units before confirm; recovery: the stocking card explains both numbers.
- **Overstocking is not felt until condition falls** - prevention: density against the band stays visible with the penalty sentence; recovery: condition and mortality effects attributed in the recap.
- **Trust mismatch: density counts all acres while intake comes from one field** - prevention: name the basis beside each number; recovery: keep the honest gap rather than draw a uniform bite.
- **A zero-grass paddock reads as "no data" because the row is blank** - prevention: residual always shows a number with its unit, and "not measured" is written out; recovery: the check-rotation action fills the reading.
- **The lease rate field is accepted but silently ignored** - prevention: the sheet marks the honoured input and disables the other with a reason before confirm; recovery: the journal line names the rate applied.

## Emotional experience and pacing

- **Before:** landless ambition - a herd and a map.
- **During:** attentive walking of paddocks, a satisfied rotation, tension when grass is short.
- **After:** relief when the herd is fed and the pasture recovers; worry at a rent decision.
- **Peak and ending:** the first full rotation is the peak; the year-end NAV with the herd in condition is the ending. Remove vagueness: every decision shows its cost in grass, money and days.

## Juice and feedback moments

- **Rotation complete** (level 2): the old paddock fades to a resting state and the rest counter starts; reduced motion: static state change; sound: soft grass, opt-in.
- **Lease signed** (level 3): the new field outline settles on the map with its rent chip; reduced motion: static outline; sound: one warm stamp, opt-in.
- **Stocking warning** (level 2): a calm amber card with density and consequence; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the unit default to acres or hectares for a student?
- How much AUM math should be shown versus done for the player?
- Is the pasture map or the rotation list the primary teaching surface?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Leasing accepts exactly one basis (acres or AUM) and shows the conversion and rent schedule before confirm.
- [ ] A leased field's path to grazable is explained without assuming a paddock-creation tool.
- [ ] Rest days and residual are shown before a paddock can be grazed, and the penalty is explained after.
- [ ] Rotating rests the vacated paddock and the rest is visible on its tile.
- [ ] Stocking density against the sustainable band is always visible, and overstocking consequences are explained.
- [ ] Grazed intake reaches sufficiency and reserves without double counting pasture.
- [ ] The UI shows actual per-field intake when density aggregates all acres.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON, field id or paddock id appears on the map or lease sheet; paddocks read by name and number.
- [ ] Acres, AUM, rate and herd size are bounded, unit-labelled and defaulted; the inactive lease basis is disabled with a written reason.
- [ ] The graze and lease confirm show current state (rest, residual, density, rent paid) beside the choice, and the deal before commitment.
- [ ] A graze or rotate ends in a receipt with `Do another`, and a rotation states `No cash moves`.
- [ ] A paddock with no grass reading shows "not measured", never a blank that reads as zero.
- [ ] The map and lease sheet render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: grazing an unrested paddock is blocked or explicitly overridden, and the regrowth penalty appears on the receipt.

## Core dependencies (out of scope)

- Lease calculation and rent settlement, paddock rest, residual, growth, parasite decay, animal-unit conversion, stocking penalties, pasture intake and condition drift are engine-owned (`grazing.ts`, `lease-engine.ts`); the UI displays their results.
- Intake debiting only the first eligible field while density aggregates all pasture acres (F1), honoured rate inputs being listed as ignored (F2), and a 65th paddock throwing a `TypeError` (F3) are engine issues; the UI must show the discrepancy and cap the map gracefully rather than crash.
