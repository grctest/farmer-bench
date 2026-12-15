# Controlled drainage outlet - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-12-controlled-drainage-outlet.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already models a per-field outlet (`free` / `controlled`, blocked), computes a bounded retention (35% rising to 60% over 25 days) and derates effective drainage, and the Water desk prints outlet, retention, mm/day and trafficability per field; but the player has no outlet card, badge, hold/release verb, preview, reminder or work-window read, and the only way to change the gate is the raw `manage_water_ops` specialist action.

## What the prompt asks for

- One physical outlet control per tile-drained field with two readable states: free-flowing or controlled (blocked).
- The trade-off made legible: held water means less runoff and a fuller profile but wetter ground, worse trafficability and tighter work windows.
- Retention and effective drainage as plain, unit-labelled numbers tied to the next field operation - never a status flag.
- The seasonal rhythm taught: hold after harvest in wet weather, release before planting and heavy field work.
- Reversibility and fairness: every change previews, can be undone, and never silently costs a season.
- Guided Farm: a `Drainage outlet` card in the field drawer, an outlet badge (`Blocked 14 days`), a `Release before planting` suggestion and an Inbox reminder on the release date.
- Manual: `More tools` -> `Water` -> `Set drainage outlet` / `Block drainage outlet`, plus a field status panel with mode, blocked days, retention and effective drainage.
- AI cockpit: a `Drainage` timeline of each mode change with the retention seen and the work-window consequence.
- A gate diagram, a retention gauge in % and mm, a 14-day work-window ribbon, a blocked banner, a no-tile empty state and Records > Water history.
- Before/while/after feedback, an in-dialog receipt, and the full deal (mode, soil water, trafficability, expected retention, work-window loss) before the confirm press.
- Tutorial steps, later multi-field and automation layers, specific failure messages, a worker `drainage check` duty and an AI decision explanation.
- Accessibility: text-plus-icon gate state, % and mm retention, mm/day drainage, keyboard toggle, focus return, reduced motion, filterable field lists, 360 px stacking and clean axe.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Outlet state visible per field | partial | partial | partial | Water desk table prints `Outlet` as `blocked`, `free`/`controlled` or `open` per field (`water-desk.tsx:1881-1886`); the field stand card appends `outlet blocked` to its Drainage line (`field-stand-card.tsx:366-380`) |
| Blocked days | no | no | no | `outletSetDay` is persisted (`tile-drainage.ts:43`) but only appears inside the retention `basis` sentence (`observe-views.ts:753-759`); no blocked-day count anywhere |
| Retention as a number | partial | partial | no | Water desk `Retention` column as a percent with the basis in a title (`water-desk.tsx:1872-1880`); Field environment board prints `Drainage retained N% - basis` (`field-desk.tsx:1262-1268`); no millimetres and no gauge |
| Effective drainage | partial | partial | no | `effective` mm/day column, shown only when tile is installed (`water-desk.tsx:1867-1871`); no next-operation tie |
| Trafficability linked to the hold | partial | partial | no | `trafficable` / `not trafficable` with a title reason in the same table (`water-desk.tsx:1887-1895`) and badges in `field-desk.tsx:1222-1230`; no causal line to the outlet |
| Hold / release verb | partial | partial | no | `manage_water_ops` actions `outlet` (mode free/controlled), `block`, `unblock` (`water-operations.ts:281-345`); it reaches the dashboard only as an uncovered specialist action (`action-catalog.ts:2674-2704`) |
| Gate diagram / mode switch | no | no | no | No toggle component reads `outletControl`; the only writer records `outletSetDay` (`water-operations.ts:716-735`) |
| Preview / what-if season | no | no | no | No preview surface; the dry-run path is the generic tool preview (`action-dialog.tsx:457-539`) |
| Release-before-planting suggestion | no | no | no | Suggestion engine has no drainage rule (`suggestions.ts:100-451`) |
| Inbox reminder + `Release now` | no | no | no | Journal has an inbox tab (`journal-panel.tsx:368-478`) but no drainage notice is generated |
| Blocked banner with primary `Release` | no | no | no | No banner; `outlet blocked` is a destructive badge on a record row (`water-desk.tsx:1923-1927`) |
| Work-window ribbon (14 days) | partial | no | no | `WorkWindowStrip` draws a crop-year band for perennial windows only (`work-window-strip.tsx:14-69`); no 14-day `Plantable` / `Too wet` / `Frozen` chips |
| History of mode changes | partial | partial | partial | Journal keeps tool-call entries (`language.ts:440-451`); `manage_water_ops status` lists outlet mode and set day (`water-operations.ts:394-402`); no per-field history card |
| No-tile empty state + link | partial | partial | no | Table prints `none` in Tile/Outlet (`water-desk.tsx:1862-1886`); no link to install tile |
| Flood-warning refusal | no | no | no | `setDrainageOutlet` checks only that a field and drainage exist (`water-operations.ts:698-735`) |
| Reversibility / undo | partial | partial | no | Mode can be set back to `free` and outlets unblocked, but there is no undo affordance or receipt |
| AI decision reason | no | no | partial | AI timeline lists log lines and tool calls (`AIScreen.tsx:235-289`; `live-output.tsx:158-185`); decision trace groups calls by domain (`decision-trace.ts:173-248`) with no retention or work-window consequence |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- **No outlet decision surface.** The Water desk Drainage card is a read-only table (`water-desk.tsx:1770-1907`); nothing on it opens the outlet action, and the field stand card's `outlet blocked` text (`field-stand-card.tsx:374`) offers no release.
- **The action is buried.** `manage_water_ops` is not in `DEFINITIONS`, so it appears in the specialist tail (`action-catalog.ts:2674-2704`) next to every other uncovered tool, with an `action` field the player must set to `outlet`, `block` or `unblock` by hand.
- **No preview of consequence.** The engine exposes retention (35% at set day, +1%/day to 60%), effective drainage derate (`tile-drainage.ts:8-18`, `185-203`) and a 25% flow floor while blocked (`tile-drainage.ts:192`), but the dialog shows no before -> after retention, no soil-water rise, no work-window loss.
- **No rhythm.** There is no post-harvest hold nudge, no pre-planting release nudge and no Inbox reminder; the suggestion list is harvested/planted/feed/weather/pest only (`suggestions.ts:116-198`).
- **No work-window read per field.** `WorkWindowStrip` needs a start/end-day spec (`work-window-strip.tsx:31-37`) and is used for perennial windows; tile drainage has no 14-day chip ribbon.
- **Blocked is not explained.** The badge says `outlet blocked` (`water-desk.tsx:1925`) without the benefit (less runoff, nutrient retention) or the risk (wetter ground, tighter window); the glossary `retention` entry teaches the concept but is not linked from the card (`glossary.ts:538-543`).
- **Unknown vs zero.** The table prints `Not published` for missing values (`water-desk.tsx:1853-1894`), which is honest, but a field with no tile and a field with an unmeasured outlet read alike in the Outlet column (`none` / `open`).
- **No field picker by name.** The specialist form lists raw field ids from `context.fields` (`entity-options.ts:176`); the prompt's "picker by name showing its outlet badge" does not exist.
- **No worker duty or automation.** The crew panel has no `drainage check` duty and the automation catalog has no outlet release rule.
- **Manual's tool form hides the mode enum meaning.** `action` arrives as a schema string; nothing maps `free`/`controlled` to `Open gate`/`Hold water`.
- **AI cockpit cannot show the reason.** Trace entries carry tool names and error codes (`decision-trace.ts:192-217`), not the retention the model saw or the window it traded against.

## Proposed UX

- **`Drainage outlet` card (Water desk, per field, collapsible):** a small gate glyph (open / closed), a two-state switch labelled `Hold water` / `Open gate`, `Retention 35% -> 60%` as a gauge in % and mm, `Effective drainage 12 -> 7.2 mm/day`, `Blocked since day 12`, and one consequence line: `Field work needs the gate open for 3 dry days`.
- **Field card badge:** while blocked, `💧 Blocked 14 days` (text, not colour) sits beside the trafficability badge and opens the outlet card; the field stand card's Drainage line keeps `outlet blocked` as its short form (`field-stand-card.tsx:374`).
- **Retention gauge:** a labelled bar with percent and retained millimetres, captioned `Protects: downstream runoff · Costs: trafficability`.
- **Work-window ribbon:** 14 day chips `Plantable`, `Too wet`, `Frozen`, derived from trafficability and the outlet mode, with the blocked state visibly narrowing the green stretch.
- **Primary flow:** the field card shows `Wet: 34 mm available · Outlet: open` -> `Hold water` -> the confirm step shows current mode, soil water, trafficability now, expected retention and the next window loss -> confirm -> the badge flips and a receipt lists field, mode before -> after, retained estimate, day and `Hold another field` / `Done`.
- **Release path:** a `Release before planting` suggestion and an Inbox reminder with `Release now`; the blocked banner keeps `Release` as the primary button, and the release receipt shows avoided runoff and nutrient loss.
- **`What if?` preview:** block-day and release-day pickers bounded to the season (default today), showing retention gain, trafficability loss and window loss; estimates labelled `estimate from today's soil profile and weather`.
- **Empty state:** `No tile system on this field` plus a `Tile drainage` action link; `No drainage records reported` stays as the desk-level empty state (`water-desk.tsx:1909-1912`).
- **Records > Water:** outlet history by field and season with mode, set day, retention at each change and who changed it (player, worker, automation, model).
- **Manual:** a `Set drainage outlet` form with a field picker (name + gate state), a mode picker reading `Open gate` / `Hold water`, and a `Block outlet` toggle; the mode enum never surfaces as `free`/`controlled` raw.
- **Crew:** a `Drainage check` duty in the crew panel; the daily plan lists the outlet fields on its route.
- **Automation:** one rule template `Release the outlet 7 days before the next planting window` with edit/approve.
- **AI cockpit:** a `Drainage` group in the decision trace listing each mode change, the retention at the time, and the work-window consequence, with a `why` column fed by the model's recorded reason if any.

## Data and server needs

- Publish `outletSetDay`, `outletBlockedDays`, `outletModeWord` and `retentionMm` beside the existing `outletControl`, `outletBlocked`, `effectiveDrainageMmPerDay` and `drainageRetention.basis` field slice (`observe-views.ts:3630-3649`, `746-761`; `observe.ts:1239-1242`).
- Type the field row: `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:4214`) passed straight through (`observation.ts:5142`), so every desk re-guesses key names; a `FieldView` with the drainage keys would stop the Water desk, field desk and stand card drifting.
- Add a per-field 14-day work-window projection (plant/harvest eligibility by day) or expose the existing window gate reason (`trafficabilityReason`, closed windows in `field-work.ts:682-690`) as day chips.
- Add a drainage notice to the inbox feed when a field is blocked and a planting window is near, with an action ref for `manage_water_ops unblock`.
- Add outlet prefill options in `entity-options.ts` (field label with gate state) and an `outletMode` option list (`Open gate`, `Hold water`) so the specialist form stops asking for raw modes.
- If the prompt's flood refusal is wanted, `setDrainageOutlet` must check the flood warning in the engine (`water-operations.ts:698-735`); the UI can only show the refusal once it exists.
- Expose whether the outlet serves a field or a drainage system; today it is strictly per `FieldDrainage` (`tile-drainage.ts:28-67`).

## Accessibility

- Gate state is text plus icon: `Open gate` / `Hold water (blocked since day 12)`, never colour alone; the switch has an accessible name matching its visible label.
- Retention carries `%` and `mm`, effective drainage `mm/day`, blocked days `days`; units follow the player's setting, and an unpublished value reads `not measured`, never `0`.
- The mode switch is a real toggle reachable by Tab, toggled by Space/Enter, ring visible; the outlet dialog traps focus and returns it to the field card on close (`useFocusTrap` in `action-dialog.tsx:137`).
- Reduced motion: gauge and gate changes snap to final values; no meaning is carried by water animation.
- Long field lists filter by name and sort by blocked days; the Water desk table is already scrollable (`water-desk.tsx:1774`).
- At 360 px the card, gauge, chips and preview stack in one column with no horizontal overflow, and the switch and `Release` keep 44 px targets.
- Axe clean with the outlet dialog open; the retention bar is a `role="img"` with the full sentence as its label.

## Player mental model and learnability

- **Prerequisites:** the student knows a tile-drained field sheds water and that planting needs trafficable ground; the glossary already defines `retention` and `trafficable` (`glossary.ts:72`, `538-543`).
- **Likely misconception:** blocking the outlet protects the field. The card must show retention and trafficability side by side, and never call a wet field `protected`.
- **First success:** block the outlet after harvest and watch retention climb from 35% while the work-window ribbon tightens.
- **Teaching order:** read the outlet badge, hold water, watch retention and trafficability, release before planting, read the release receipt.
- **Safe practice:** the `What if?` preview of block and release days before the first real change, on a field with no crop at risk.

## Usability risks

- **Leaving the outlet blocked into the planting window** - prevention: `Release before planting` suggestion and an Inbox reminder with `Release now`; recovery: the blocked banner keeps `Release` primary.
- **Reading `Blocked` as `Protected`** - prevention: badge and card state the benefit (less runoff) and the risk (too wet to work); recovery: the trafficability warning names the limit and the next dry window.
- **A retention estimate read as a promise** - prevention: the preview labels retention as an estimate from the soil profile and weather, and the gauge switches to measured after nights pass; recovery: the card explains which night drained it.
- **A missing sensor reading treated as dry** - prevention: an unpublished value reads `not measured`, and the trafficability line says when it is unknown; recovery: the card offers a manual field check before the gate is blocked.
- **Blocking during a flood warning** - prevention: once the engine refuses it, the dialog explains why; recovery: retry after the warning clears.

## Emotional experience and pacing

- **Before:** curiosity after harvest - the field is wet and the season is done.
- **During:** quiet stewardship as retention rises night by night and the ribbon narrows.
- **After:** a small, earned decision when the gate opens in time for planting.
- **Peak and ending:** the release receipt with avoided runoff and nutrient loss is the peak; the reopened work-window ribbon is the ending.

## Juice and feedback moments

- **Outlet blocked** (level 1): the badge flips to `Blocked 14 days` and the gate glyph closes; reduced motion: instant glyph; sound: none.
- **Retention climbs** (level 2): the bar steps nightly in percent and millimetres; reduced motion: value updates without the fill; sound: none.
- **Release receipt** (level 3, milestone): the gauge drops, the ribbon reopens and the avoided-loss line counts up to its settled value; reduced motion: final values with a highlight; sound: none.

## Open questions

- Should retention be led by percent, millimetres, or both, for a student who has never seen a water table?
- How many dry days does the ribbon need before planting feels believable rather than punitive?
- Is the outlet the right unit, or should one gate serve a whole drainage system (the engine is per field today)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can block and release an outlet and explain what each state does to water, trafficability and work windows.
- [ ] The outlet card shows retention, effective drainage and the next field-operation consequence before the player commits.
- [ ] A blocked outlet produces a visible warning when the field becomes too wet to work.
- [ ] The player can set a release reminder and act on it from the Inbox.
- [ ] Rejections are specific and non-destructive; nothing changes on a failed action.
- [ ] Every change appears in the journal and can be inspected later.
- [ ] The AI cockpit shows the model's outlet decisions and their stated reason.
- [ ] No raw tool name, mode code or field id appears on the outlet surface; the field is chosen by name and the mode reads `Open gate` or `Hold water`.
- [ ] Retention, effective drainage and blocked days are unit-labelled (mm, mm/day, days) and follow the unit setting; retention is labelled an estimate until measured.
- [ ] The confirm step shows current mode, soil water and trafficability beside expected retention and work-window loss, and a block or release ends in a receipt with the mode before -> after.
- [ ] An unmeasured soil-moisture reading renders as `not measured`, not 0 mm, and a test names that behaviour.
- [ ] At 360 px the outlet card and preview have no horizontal overflow and axe reports no serious/critical violations with the dialog open.

## Core dependencies (out of scope)

- The drainage coefficient maths, controlled-drainage retention formula, blowout probability and the work-window and yield effects are engine-owned (`tile-drainage.ts:185-203`; `water-operations.ts:764-777`); this report only asks that their outcomes be visible, explainable and honest.
- Tile system design (spacing, depth, cost per acre) belongs to the tile drainage feature (`tile-drainage.ts:20-25`, `69-70`).
- Whether the outlet is blocked per field or per drainage system is an engine data-model decision (`tile-drainage.ts:28-67`).
- A flood-warning refusal must be added in the engine before the UI can promise it (`water-operations.ts:698-761`).
