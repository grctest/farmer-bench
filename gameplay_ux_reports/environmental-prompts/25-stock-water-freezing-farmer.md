# Stock water freezing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/25-stock-water-freezing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already computes frozen share, drinkable litres, heater effect, trough checks and a frozen-paddock rotation gate, and the rotation board shows heated versus unheated paddock water, but the herd water surface never shows the drinkable share, there is no trough list, and the `manage_water_ops` heater verb has no guided entry.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/25-stock-water-freezing-farmer.e2e.ts` · 11 expected · 2 unexpected · 0 flaky · 62 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The water card shows the freeze forecast, the drinkable share and the reserve cover… | UNEXPECTED FAIL | Error: the water read publishes supply and freeze state · expect(received).toMatch(expected) · Expected pattern: /water\|frozenFraction\|drinkable/i · Received string: "{\"turnId\":\"2aa42183-82fb-48db-9c87-00942dffca29\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-25-s-1eb07-fore-the-first-thirsty-day-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-25-s-1eb07-fore-the-first-thirsty-day-/error-context.md) |
| A heater action shows coverage and cost and visibly changes the trough's water state | UNEXPECTED FAIL | Error: the water-ops read publishes heated troughs and alerts · expect(received).toMatch(expected) · Expected pattern: /heatedTroughs\|alerts\|troughChecks/ · Received string: "{\"turnId\":\"aa5a36f8-cc44-4116-8096-0c647085fe21\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"manage_water_ops\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-25-s-be8d4-s-the-trough-s-water-state-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-018/environmental-prompts-25-s-be8d4-s-the-trough-s-water-state-/error-context.md) |
| A paddock below the safe water share cannot be allocated without a stated reason | gap holds | gap: the rotation board shows only a heated/unheated flag - no paddock water share - so no allocation is refused with a "water below safe share" reason (SWF-01: the refusal codes are unregistered and become harness errors; SWF-08: an unavailable weather read falls back to a warm 10 C) [assertion: Error: expect(locator).toBeVisible() failed] |
| Thirst tiers and any freeze-driven death are named and attributed in the journal | gap holds | gap: no thirst tier exists in the herd detail or pasture view, and the freeze alert names only the herd and percent - no freeze mortality is attributed (SWF-04: the report keeps 10% usable at full freeze and ignores tested quality) [assertion: Error: expect(locator).toBeVisible() failed] |
| Freeze warnings are raised on the forecast while an enabling action still exists | gap holds | gap: the frost-watch badge exists but no freeze warning is raised on the forecast beside an enabling action (heat, move or rest) - the freeze alert only fires after a night already wrote frozenFraction >= 0.5 (SWF-03) [assertion: Error: expect(locator).toBeVisible() failed] |
| Trough, paddock and herd are pickers; no trough id is a label and no volume is entered… | gap holds | gap: there is no trough list and no trough picker, and no reserve-draw volume field carrying a unit and a maximum [assertion: Error: expect(locator).toBeVisible() failed] |
| The heater dialog shows coverage, kWh per night and the drinkable share before → after… | gap holds | gap: there is no heater dialog, so it shows no coverage, no kWh per night and no drinkable share before → after, and no receipt repeats them [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled trough action states its reason and links to the enabling action | gap holds | gap: no trough action exists, so none can be disabled with its cause on the row and a link to the enabling action [assertion: Error: expect(locator).toBeVisible() failed] |
| The water card and trough list at 360 px have no horizontal overflow, and Heat, Service… | gap holds | gap: there is no trough list and no Heat, Service or Rest controls, so their 44 px targets cannot be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| Axe reports no serious or critical violations with the heater dialog open | gap holds | gap: there is no heater dialog to open, so axe cannot be run against it [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The water card shows the freeze forecast, the drinkable share and the reserve cover…` fails before its gap marker: Error: the water read publishes supply and freeze state · expect(received).toMatch(expected) · Expected pattern: /water|frozenFraction|drinkable/i · Received string: "{\"turnId\":\"2aa42183-82fb-48db-9c87-00942dffca29\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".
- **New truth** - `A heater action shows coverage and cost and visibly changes the trough's water state` fails before its gap marker: Error: the water-ops read publishes heated troughs and alerts · expect(received).toMatch(expected) · Expected pattern: /heatedTroughs|alerts|troughChecks/ · Received string: "{\"turnId\":\"aa5a36f8-cc44-4116-8096-0c647085fe21\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"manage_water_ops\"}]}".



### Notes
- 2 tests share one cause: tool results carry no `details` - `get_herd_status` lacks `/water|frozenFraction|drinkable/i` and `manage_water_ops` lacks `/heatedTroughs|alerts|troughChecks/`, each returning only `{"ok":true,"name":...}`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A freeze-threat card combining the forecast low, hours below freezing, trough status, drinkable share and reserve cover in days before the first thirsty day.
- The frozen share shown as a number with its cause, and the number visibly shrinking after an action.
- Thirst tiers and any freeze-driven mortality named and attributed, never a vague "an animal died".
- Heater install and service with coverage, power cost in kWh per night and the troughs served, and a real change to the water state.
- Frozen paddocks rested and not allocated, with the rotation board explaining why.
- A reserve draw bounded in litres with the cover-days equivalent beside the field.
- A freeze event card and a winter recap showing whether heaters and reserves paid.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Freeze forecast and tonight's low | partial | partial | no | `weather-strip.tsx:37-64` shows seven-day min/max; `water-desk.tsx:1158-1174` shows tonight's low and a freeze-risk badge for irrigation winterisation, not stock water |
| Drinkable share and frozen fraction per herd | no | no | no | `observe-views.ts:4198-4226` publishes `frozenFraction`, `drinkableWaterL`, `drinkableSharePct`, `heaterEffective`; `protocol.ts:3374-3380` types only `frozenWaterFraction`; `herd-plan.ts:1462-1469` reads it but no panel renders it |
| Trough list with herd, heater state and share | no | no | no | No trough entity is projected; `water-desk.tsx` is the irrigation desk (`water-rights`, pivots, drainage), and `animals-desk.tsx:1262-1267` shows only water days for a batch herd |
| Water reserve and cover days | partial | partial | no | `herd-plan.ts:262-278` and `497-545` build reserve meters with a basis line; `animals-desk.tsx:424-462` renders them on Home and Feed, using `waterDaysRemaining` or reserve ÷ default draw |
| Heater install and service | partial | partial | no | `animals-desk.tsx:2360-2362, 2379` offers `heat_paddock_water` from a rotation row; `water-operations.ts:30-45, 169-190` (tool registry) has trough check and heater, but nothing in `_astro` references `manage_water_ops` |
| Rotation gate on frozen water | yes | partial | no | `animals-desk.tsx:2232-2239` labels `WATER_FROZEN`; `2294-2313` lists blocked paddocks; `protocol.ts:1750-1771` publishes `waterHeated` and the rotation verdict |
| Thirst tier and attributed mortality | no | no | no | No thirst tier exists in the herd detail or pasture view; the freeze alert at `observe-alerts.ts:1742-1749` names the herd and percent only |
| Freeze event card and receipt | partial | partial | partial | The generic `ActionDialog` preview/receipt at `action-dialog.tsx:86-116, 435-506` covers any tool; `day-recap-dialog.tsx:180-242` lists finance and work orders but no animal losses |
| Winter recap | no | no | no | `season-recap.tsx:119-131` has weather and inputs sections only; no heater spend or water-kept-drinkable rows |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- `animals-desk.tsx` Home/Feed never renders `nutrition.frozenWaterFraction`, `drinkableWaterL` or `heaterEffective` even though `herd-plan.ts:1462-1469` parses them; the herd card reads only reserve litres and days.
- `manage_water_ops` (trough check, heater, ice-breaking) is absent from the guided action catalog; the freeze alert at `observe-alerts.ts:1742-1749` points at a tool the Guided Farm cannot open.
- The Water desk is irrigation-only: no stock-water troughs, no drinkable share, no heater coverage map, no reserve quality panel.
- The rotation board shows "Water heated/unheated" but not the drinkable share, and offers no explicit Rest verb with a reason for a low-share paddock.
- The freeze alert and `STOCK_WATER_FROZEN` notice are the only loss-adjacent surfaces; there is no thirst tier, no freeze mortality line, and no morning freeze card.
- The herd detail's water days can disagree with the pasture board's frozen reading because they come from different projections; nothing labels which is which.
- `language.ts:207-208` teaches `WATER_FROZEN`, but `glossary.ts` has no trough, heater or thirst entry (its only "freeze" match is a loan covenant at line 373).

## Proposed UX

- Add a compact **Water day** card at the top of the Animals desk, shown only when a frost is forecast or any herd reports frozen water. Header: `Stock water · frost tonight -3 °C` with a freeze badge; body: a drinkable-share bar (`Drinkable 620 L of 1,000 L · 38% frozen`), the source and update day (`engine trough check, day 214`), and reserve cover (`4.2 days at current draw`).
- Under the share, one row per trough/paddock: paddock, herd, heater state, drinkable share, sorted frozen-first. Each row ends with `Heat`, `Service` or `Rest`, disabled with its cause written on the row ("no power connection", "already heated", "water below safe share").
- The heater dialog takes a trough picker whose rows read paddock, herd and current drinkable share, a heater-type select, and a nightly kWh and cost line. The confirm block repeats coverage, nightly cost and expected drinkable share before → after; the receipt keeps them until dismissed.
- Reserve draw is a litres field bounded by the reserve on hand, defaulting to the cover gap, with the cover-days equivalent shown beside it and restated in the preview.
- On the rotation board, add a third chip to each paddock row: `Water 54%` in words plus a `Rest` button. A paddock below the safe share is disabled with "water below safe share - herd cannot move in".
- On the herd page, add a thirst-tier strip under the reserve meters: current tier, what it means in one sentence, and the next tier down with its trigger.
- The morning after a hard freeze, a freeze event card in the day recap: the low, the frozen share, what was heated, and what it cost.
- Empty state exactly as the prompt: "No freeze pressure yet. Frozen troughs will appear here on the first hard frost."
- Season recap: a winter row block with heater spend, trough-nights protected and stock losses attributed to water.

## Data and server needs

- Carry the already-computed herd observation fields `frozenFraction`, `drinkableWaterL`, `drinkableSharePct`, `heaterEffective` (`observe-views.ts:4198-4226`) through `HerdView`/`HerdDetailView` instead of leaving them in the index signature (`protocol.ts:3426-3458`).
- Publish the water-ops record: trough ids per herd, `heatedTroughs`, last `troughChecks` with frozen fraction and clear flag (`engine/water-operations.ts:96-115`), plus the heater and ice-breaking costs (`72-76`).
- Add paddock drinkable share beside `waterHeated` in `PasturePaddockView` (`protocol.ts:1750-1771`), from the same grazing readout that computes `frozenWaterFraction` (`engine/grazing.ts:554-654`).
- Publish hours below freezing from the forecast, or keep the card to the low and say the hours are not published.
- Expose `manage_water_ops` actions in the guided catalog with trough and herd pickers, or add dedicated `heat_trough` / `check_trough` verbs with prefill.
- No engine change is needed for the basic card; freeze fraction, usable water, heater effect and the rotation gate already exist (`livestock-reserves.ts:321-347`, `grazing.ts:626-654`).

## Accessibility

- Keyboard path: Water day card → trough list → heater dialog → confirm; focus returns to the trough row that opened it.
- Frozen share is a number plus a word ("38% frozen"), never an ice-blue fill alone; the bar has an accessible name with both.
- °C, L, kWh and days in tabular figures; the cover-days equivalent is always a labelled unit, never a bare number.
- Reduced motion: the frozen-share bar snaps to its value; ice crackle and wind are decorative and can be off.
- Plain words: "drinkable share", "reserve cover" and "thirst tier" are explained once on first use and added to the glossary.
- At 360 px the card, trough rows and heater dialog stack in one column with no horizontal overflow; Heat, Service and Rest keep 44 px targets.
- Axe clean on the Animals desk with the heater dialog open; each trough row's accessible name matches its visible text (paddock, status, share), never a trough id.

## Player mental model and learnability

- **Prerequisites:** animals need liquid water, ice reduces what is drinkable, and a heater or an open source solves it.
- **Likely misconception:** that a full trough means unlimited water; students will forget that ice locks part of it and that a frozen paddock blocks a rotation.
- **First success:** installing a heater on the herd's trough before a frost and seeing the drinkable share stay high in the morning.
- **Teaching order:** freeze forecast → frozen share → thirst tier → heater → rotation, learned through one mild freeze.
- **Safe practice:** Practice mode with a starter herd; heater actions are previewed and a move can be reversed the same day.

## Usability risks

- **A frozen paddock is allocated anyway** - prevention: the rotation refuses a paddock below the safe water share and the board lists it under "Needs you" (`animals-desk.tsx:2294-2313`); recovery: the board shows open paddocks and the herd can be moved.
- **The freeze warning arrives after the loss** - prevention: raise the alert on the forecast low while a heater or move action still exists; recovery: the card keeps the enabling action and the journal keeps the timeline.
- **Heater coverage is overestimated** - prevention: coverage is per trough and shown on each row; recovery: service reveals gaps and the coverage map lists unheated troughs.
- **The drinkable share is trusted as exact** - prevention: label it as the engine figure for the current trough state with its update day; recovery: the trough detail shows the inputs behind it.
- **A trough action is disabled with no visible reason** - prevention: a greyed Heat or Service states its cause on the row; recovery: the row links to the power or service action.
- **A reserve draw entered in litres is read as days** - prevention: the field is in L and shows the cover-days equivalent beside it; recovery: the preview restates both before it commits.

## Emotional experience and pacing

- **Before:** preparedness - a cold night is coming and there is time.
- **During:** urgency with a clear next step as the ice forms.
- **After:** relief when the herd drinks, and an honest sting when a heater failed.
- **Peak and ending:** the peak is the first hard freeze survived with water open; the ending is the winter recap. Remove helplessness: a loss always names the missing action.

## Juice and feedback moments

- **Frozen-share bar rises** (level 1): the bar steps up with the share in words and the trough row re-sorts; reduced motion: value changes in place; sound: none.
- **Heater comes on** (level 2): the trough badge turns from "frozen" to "open" and the share settles; reduced motion: badge and final share; sound: a soft hum, opt-in.
- **Herd drinks after a freeze** (level 3, milestone): the thirst tier eases and the herd tile settles once; reduced motion: static tier; sound: a gentle water sound, opt-in.

## Open questions

- Should the player see a thaw time estimate, and how uncertain is it?
- Is heater power cost best shown per night, per month, or both?
- When a trough is partly frozen, is a percent share clearer than litres available?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The water card shows the freeze forecast, the drinkable share and the reserve cover before the first thirsty day.
- [ ] A heater action shows coverage and cost and visibly changes the trough's water state.
- [ ] A paddock below the safe water share cannot be allocated without a stated reason.
- [ ] Thirst tiers and any freeze-driven death are named and attributed in the journal.
- [ ] Freeze warnings are raised on the forecast while an enabling action still exists.
- [ ] Trough, paddock and herd are pickers; no trough id is a label and no volume is entered without a unit and a maximum.
- [ ] The heater dialog shows coverage, kWh per night and the drinkable share before → after before it installs, and the receipt repeats them.
- [ ] A disabled trough action states its reason and links to the enabling action.
- [ ] The water card and trough list at 360 px have no horizontal overflow, and Heat, Service and Rest are 44 px targets.
- [ ] Axe reports no serious or critical violations with the heater dialog open.

## Core dependencies (out of scope)

- The freeze fraction, usable-water share, reserve quality, thirst tiers, heater effects and freeze mortality are engine calibration; the UI displays them.
- The nightly herd pass owns water consumption, thirst and deaths; the UI previews and reports.
- Weather generation decides the freezing nights; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
