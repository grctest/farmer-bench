# Livestock heat load - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/22-livestock-heat-load-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page shows a THI number, wind chill, a heat threshold and heat/cold danger flags, and the shelter and microclimate settings exist as engine tools; but there is no thermal-band chip, no heat card with intake, milk and conception lines, no shelter drawer with relief, cost and duration, no fertility heat note, and no heat recap.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/22-livestock-heat-load-farmer.e2e.ts` · 12 expected · 3 unexpected · 0 flaky · 84 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The herd card separates the weather thermal band from the herd's observed heat response | UNEXPECTED FAIL | Error: the herd status carries the weather thermal block · expect(received).toMatch(expected) · Expected pattern: /thermal\|heatThreshold\|heatDanger/ · Received string: "{\"turnId\":\"886bc63e-8606-41f6-a0b7-123de3c2e71b\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-22-l-9ebd9-d-s-observed-heat-response-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-22-l-9ebd9-d-s-observed-heat-response-/error-context.md) |
| Heat-adjusted intake is visible before feeding, and offered versus consumed reconciles | UNEXPECTED FAIL | Error: expect(received).toContain(expected) // indexOf · Expected substring: "herdRationStatus" · Received string: "{\"turnId\":\"650e9d8d-be95-4a5f-8167-edfb8c7bd840\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" · 102 \| ]); (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-22-l-3a051-versus-consumed-reconciles-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-22-l-3a051-versus-consumed-reconciles-/error-context.md) |
| Shade and cooling show relief, cost and duration before confirmation | gap holds | gap: there is no shelter drawer, and no shade or cooling action previews relief, cost and duration - shelter is an All-tools form with no Guided verb (HL-06: ventilation relief has a setup fee but no operating cost or power gate) [assertion: Error: expect(locator).toBeVisible() failed] |
| The conception heat impact is attributed only where the engine publishes it; otherwise… | gap holds | gap: the Breeding tab shows the timeline only (and is not offered for the opening poultry herd); no conception chance or heat share is projected, so no "Heat impact unavailable" state exists either (HL-03: three heat-fertility authorities disagree across reproduction paths) [assertion: Error: expect(locator).toBeVisible() failed] |
| A heat hazard warns while at least one mitigation action is still available | gap holds | gap: alerts appear as a generic block and no heat event card names what mitigation was in place, so no hazard warns beside an available action (HL-04 truncates husbandry notices to three; HL-05 forecast heat alerts use a hardcoded seed and cover only layers/feedlots) [assertion: Error: expect(locator).toBeVisible() failed] |
| The season recap compares mitigated and unmitigated heat days with their cost | gap holds | gap: the recap has a heat-dome row only - no mitigated versus unmitigated heat days and no cost lines [assertion: Error: expect(locator).toBeVisible() failed] |
| A shelter or ration change ends in an in-dialog receipt with the herd, action, relief,… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-22-l-96ed4-rrives-separately-labelled-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-017/environmental-prompts-22-l-96ed4-rrives-separately-labelled-/error-context.md) |
| The shelter drawer preselects the herd and paddock, uses bounded unit-labelled steppers… | gap holds | gap: there is no shelter drawer - no herd or paddock preselected, no bounded shade-unit or fan steppers, no read-only water draw [assertion: Error: expect(locator).toBeVisible() failed] |
| A shelter unit assigned elsewhere is a disabled option naming the other herd, with… | gap holds | gap: no shelter unit picker exists, so an assigned unit cannot appear disabled with the other herd named, and no reassign offers a loss preview [assertion: Error: expect(locator).toBeVisible() failed] |
| A missing fertility heat share reads "Heat impact unavailable", distinct from a zero… | gap holds | gap: no fertility heat share is rendered at all, so there is no unavailable state to distinguish from a zero penalty or to keep the base chance visible (HL-08: the danger flag stays false through the band where fertility is lost) [assertion: Error: expect(locator).toBeVisible() failed] |
| The Animals desk at 360 px has no horizontal overflow, the shelter drawer is axe… | gap holds | gap: there is no shelter drawer and no band chip, so neither their axe run nor a "weather only" accessible name can be checked [assertion: Error: no serious or critical axe violations] |
| A test names the behaviour: the ration's offered and consumed figures reconcile on one… | gap holds | gap: the ration card prints one completeness figure and no offered versus consumed pair, so there is no authoritative reconciliation row (HL-02: consumption never falls with heat intake) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The herd card separates the weather thermal band from the herd's observed heat response` fails before its gap marker: Error: the herd status carries the weather thermal block · expect(received).toMatch(expected) · Expected pattern: /thermal|heatThreshold|heatDanger/ · Received string: "{\"turnId\":\"886bc63e-8606-41f6-a0b7-123de3c2e71b\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".
- **New truth** - `Heat-adjusted intake is visible before feeding, and offered versus consumed reconciles` fails before its gap marker: Error: expect(received).toContain(expected) // indexOf · Expected substring: "herdRationStatus" · Received string: "{\"turnId\":\"650e9d8d-be95-4a5f-8167-edfb8c7bd840\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" · 102 | ]);.
- **New truth** - `A shelter or ration change ends in an in-dialog receipt with the herd, action, relief,…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..



### Notes
- 2 tests share one cause: `get_herd_status` returns no `details` - `/thermal|heatThreshold|heatDanger/` and `"herdRationStatus"` are absent from results `[{"ok":true,"name":"get_herd_status"}]`.
- 1 test (`A shelter or ration change ends in an in-dialog receipt...`) times out clicking `getByRole('dialog').getByRole('button', { name: 'Review' })`: the button is disabled while the `Apply lime` dialog has the required `Tons per acre` field empty and the implement still on `Choose...` (page snapshot).
<!-- test-run-evidence:end -->

## What the prompt asks for

- See heat pressure early: today's maximum and the thermal band on the herd card, separate from the herd's own heat response.
- Protect intake: the heat-adjusted ration is visible before feeding, and offered versus consumed reconciles afterwards.
- Spend on shelter deliberately: every shade, fan or cooling action shows relief, cost, duration and which herd it helps before confirmation.
- Defend fertility: conception impact attributed to heat, or honestly unavailable when the engine has no number.
- Prevent avoidable harm: condition drift and heat hazards warn while a mitigation action still exists.
- Learn from the year: the recap separates mitigated from unmitigated heat days with losses beside the spend.
- Three modes: a Guided Farm heat card and shelter drawer, brief Manual herd/ration/shelter forms, and a cockpit with band, intake deltas and rejected calls.
- Robust states: an empty "no heat pressure yet" state, a disabled shelter unit naming the other herd, and a receipt separate from the next day's settled response.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Thermal band and today's maximum | partial | partial | partial | THI, wind chill, heat threshold and danger flags render as rows in the Grazing tab (`src/_astro/src/components/game/animals-desk.tsx:1655-1710`; fields `src/_astro/src/game/herd-plan.ts:53-60`; computed `src/farmbench/engine/observe-views.ts:4184-4204`); there is no named band chip and the THI tone thresholds are hard-coded UI-side at 80/72 (`animals-desk.tsx:1660-1663`) although the engine publishes `thermalThreshold` (`observe-views.ts:4200-4203`) |
| Weather separated from herd response | partial | no | no | Both appear on one page: weather-derived danger flags in Grazing (`animals-desk.tsx:1673-1678`) and condition/welfare elsewhere (`animals-desk.tsx:2977-3010`, `src/_astro/src/game/herd-plan.ts:1680-1705`); nothing labels which row is weather and which is the herd |
| Heat-adjusted ration and reconciliation | no | partial | no | The Ration card shows completeness, components and a ration-switch clock (`animals-desk.tsx:464-563`); there is no heat-adjusted offer, no consumed figure and no spoilage reconciliation |
| Shelter with relief, cost and duration | partial | partial | no | `manage_livestock` shelter followup prices open/windbreak/shelter/barn at 0/8000/22000/60000 cents (`src/farmbench/tools/livestock/registry-livestock-followups.ts:976-1046`) but the Guided catalog has only a bedding verb (`src/_astro/src/game/action-catalog.ts:622-630`), so shelter is an All-tools form; no relief, duration or herd assignment is published |
| Cooling / water action | partial | partial | no | Reserve meters show feed and water days (`animals-desk.tsx:424-462`); the heat suggestion routes to the generic `water` action (`src/_astro/src/game/suggestions.ts:228-260`); `heat_paddock_water` exists as a pasture action (`animals-desk.tsx:2184,2379`) |
| Fertility heat note | no | no | no | The breeding tab shows the timeline only (`animals-desk.tsx:1980`); no conception chance or heat share is projected |
| Hazard card and mitigation offer | partial | no | no | Alerts appear as a generic block (`animals-desk.tsx:1723-1740`) and a heat herd-risk suggestion (`suggestions.ts:228-260`); no heat event card names what mitigation was in place |
| In-dialog receipt | partial | partial | no | The generic ActionDialog has preview and receipt stages (`src/_astro/src/components/game/action-dialog.tsx:86,427-460,883`); no herd/action/relief/cost/duration receipt exists |
| Season recap of heat days | no | no | no | The recap has a heat-dome row only (`src/_astro/src/game/season-recap.ts:355-421`); no mitigated/unmitigated heat days or cost lines |
| Empty state | no | n/a | n/a | No heat surface owns one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No thermal-band chip.** The engine has heat bands and a threshold (`livestock-ration.ts:1110-1160`; `observe-views.ts:4184-4204`) but the UI prints a raw THI and colours it with UI-side cutoffs, not the engine's band.
- **The heat story is split across tabs.** Danger flags sit in Grazing, bedding and heat danger in Litter (`animals-desk.tsx:1300-1305`), welfare on the board (`animals-desk.tsx:2977-3010`), and nothing reconciles them.
- **No heat-adjusted ration line.** `heatFactorForHerd` is applied in the nightly tick (`src/farmbench/engine/livestock-tick.ts:255-280`) yet the Ration card shows only the ration as mixed.
- **Shelter is an invisible tool.** The priced shelter ladder exists (`registry-livestock-followups.ts:976-1046`) without a Guided verb, relief figure, duration or assignment conflict.
- **The heat suggestion sends the player to water.** `suggestions.ts:244` maps `heatDanger` to `water`, which is not shade or cooling.
- **No fertility attribution.** Nothing shows conception chance or a heat penalty, and no unavailable state exists.
- **No receipt or recap.** The action receipt is generic, and the year's mitigation is not scored.

## Proposed UX

- **Heat card at the top of the Animals desk** when a herd has heat pressure, collapsed to one row otherwise. Header: `Heat · moderate band` with a sun icon and the words `weather only`.
- **Thermal-band chip:** four named bands with today's band filled, a threshold tick, and the maximum in °C. Its accessible name is `Moderate band, weather only`.
- **Herd response strip beside it:** observed condition, water use and hazard badges, each with its own source label (`herd record`, `weather`) so weather and animals are never one blurry number.
- **Heat card lines:** intake as percent and kg, milk in L, and `what changed since yesterday` in one sentence. A value the engine does not publish reads `not published`, never zero.
- **Ration panel addition:** `Normal offer 120 kg · heat-adjusted offer 108 kg · consumed 104 kg` with a spoilage note when feed is left, and one authoritative consumed row.
- **Shelter drawer:** rows for shade, fans and cooling with bounded unit steppers, water draw as a read-only figure, relief as the engine reports it, cost and duration. A unit assigned elsewhere is a disabled row `with Dairy herd` and a reassign path that previews the other herd's loss.
- **Receipt in the dialog:** herd, action, relief, cost, duration, `Do another` and `Done`. The next day's settled herd response arrives as a separate labelled update, not in the receipt.
- **Breeding heat note:** `Conception chance 62% · heat share: unavailable - not reported by the herd model` while keeping the unpenalised base visible.
- **Heat event card in the journal:** what the stretch did, what mitigation was in place, what it saved.
- **Recap panel:** mitigated versus unmitigated heat days, losses beside the spend, one plain verdict.
- **Empty state:** `No heat pressure yet. The herd card will show the first band as the season warms.`
- **Primary flow:** herd card -> heat card -> band and intake -> shelter drawer -> preview -> confirm -> receipt -> next-day response -> recap.
- **Progressive disclosure:** band and shade on one herd; heat rations and cooling across two herds mid game; hazards and the recap comparison later.

## Data and server needs

- Publish named thermal bands and the band today per species, rather than only `thi` and `thermalThreshold` (`observe-views.ts:4184-4204`).
- Publish intake delta, milk delta and condition drift from the nightly settlement (`livestock-tick.ts:227-280`) as labelled estimate or settled rows.
- Publish shelter options with relief, cost, duration, water draw and current assignments; the fee ladder exists (`registry-livestock-followups.ts:1003-1012`) but assignments and relief do not.
- Publish a conception chance and the heat share where the engine computes it; otherwise return an explicit unavailable with the reason.
- Separate the weather-derived rows from herd-state rows in the herd projection so the strip can label each source.
- Heat event attribution rows with day, band, mitigation in place and saved or lost, for the journal and recap.
- The pudding: `heatFactorForHerd` inputs (species, tMax, humidity, airflow, density, water, shelter, shorn) already exist in the tick; expose the output as a preview, never recompute it in the UI.

## Accessibility

- Keyboard path: herd card -> heat card -> shelter drawer -> confirm; focus returns to the band chip on close.
- Bands, hazards and costs carry an icon and text, never colour alone; band names are words.
- °C, kg, L and percent use tabular figures; the estimate label sits beside every projected value.
- Reduced motion: band changes and value updates snap to the final state; the heat shimmer on the field tile is decorative and can be off.
- At 360 px the heat card, herd strip and shelter drawer fit with no horizontal overflow, and each shelter row keeps 44 px targets.
- Axe serious/critical clean with the drawer open; the band chip is announced as its word plus "weather only", and the response badges each carry their source in text.
- First-use plain copy for "thermal band", "intake" and "conception".

## Player mental model and learnability

- **Prerequisites:** animals eat less when hot, shade and cooling help, and heat can cost milk and pregnancies.
- **Likely misconception:** a hot day is one number and one response - students read the band as the herd's health. The two labelled rows correct it.
- **First success:** deploying shade and watching the band chip hold one level lower the next day, with the relief settled.
- **Teaching order:** band -> intake -> milk -> shade -> cooling -> fertility -> hazard, all by doing on a mild first heat day.
- **Safe practice:** Practice mode with a small herd, a previewed shelter cost and a cancelable action.

## Usability risks

- **The weather band is read as the herd's condition** - prevention: two labelled rows with different sources; recovery: the herd detail reconciles them and the journal names each.
- **The heat-intake number disagrees with what the herd ate** - prevention: one authoritative consumed figure, any second source labelled with its origin; recovery: a reconciliation row explains the difference and links to the herd record.
- **Shelter is assumed permanent** - prevention: duration and daily cost in the confirmation; recovery: the card shows the expiry day and a renew action.
- **A truncated notice hides a hazard** - prevention: `showing 3 of 5 - open all`; recovery: the full list is one click away.
- **A shelter unit is disabled with no visible reason** - prevention: it stays in the row with the other herd named and the default skips it; recovery: reassign previews the other herd's loss.
- **A missing fertility heat share reads as no impact** - prevention: "Heat impact unavailable" renders distinctly from a zero penalty; recovery: the unpenalised base chance stays visible.

## Emotional experience and pacing

- **Before:** alert but not alarmed - a hot week is coming and there is time.
- **During:** protective focus, weighing a cost against a visible relief.
- **After:** relief when the herd holds, and an honest weight when a loss lands despite the effort.
- **Peak and ending:** the peak is the first heat wave survived with the herd intact; the ending is the recap that says what the mitigation bought. Remove helplessness: never show a loss without the action that could have changed it.

## Juice and feedback moments

- **Thermal band crosses** (level 1): the chip steps to the next named band and the threshold tick moves once; reduced motion: the chip changes in place; sound: none.
- **Shade or cooling lands** (level 2): the relief value settles on the shelter row and the herd tile's heat badge fades one step; reduced motion: a 150 ms highlight, no motion; sound: a soft fan hum, opt-in.
- **Heat wave ends** (level 3, milestone): the recap card counts the mitigated days and the losses avoided once; reduced motion: static recap; sound: a short warm chime, opt-in.
- **Decision surfaces stay level 1:** the shelter drawer and ration change are calm while a choice is open.

## Open questions

- Is a THI-style band clearer for students than a species-specific heat-load score?
- Should shelter relief be shown in degrees, in index points, or only as "one band lower"?
- How many days of heat can the forecast show before uncertainty makes it noise rather than warning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The herd card separates the weather thermal band from the herd's observed heat response.
- [ ] Heat-adjusted intake is visible before feeding, and offered versus consumed reconciles.
- [ ] Shade and cooling show relief, cost and duration before confirmation.
- [ ] The conception heat impact is attributed only where the engine publishes it; otherwise an unavailable state is shown.
- [ ] A heat hazard warns while at least one mitigation action is still available.
- [ ] The season recap compares mitigated and unmitigated heat days with their cost.
- [ ] A shelter or ration change ends in an in-dialog receipt with the herd, action, relief, cost and duration, and the settled herd response arrives separately labelled.
- [ ] The shelter drawer preselects the herd and paddock, uses bounded unit-labelled steppers for units and fans, and shows water draw read-only.
- [ ] A shelter unit assigned elsewhere is a disabled option naming the other herd, with reassign offering its loss preview.
- [ ] A missing fertility heat share reads "Heat impact unavailable", distinct from a zero penalty.
- [ ] The Animals desk at 360 px has no horizontal overflow, the shelter drawer is axe serious/critical clean, and the band chip is announced as its word plus "weather only".
- [ ] A test names the behaviour: the ration's offered and consumed figures reconcile on one authoritative row.

## Core dependencies (out of scope)

- Daily maximum temperature, the thermal bands, heat intake factors, shelter relief, fertility factors, condition drift and heat hazards are engine calibration (`livestock-ration.ts:1110-1160`; `livestock-tick.ts:227-280`); the UI displays them and never recomputes them.
- The nightly herd settlement owns the actual intake, milk, gain and conception outcomes; the UI previews and then reports.
- Weather generation decides the heat days; the UI attributes them.
- Where the engine has no published heat figure for a path, the UI shows an honest unavailable state instead of an estimate.
