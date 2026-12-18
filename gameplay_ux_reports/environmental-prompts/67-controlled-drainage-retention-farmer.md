# Controlled-drainage retention - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported as a readout, not as a control. The Water desk carries a drainage table with tile condition, effective coefficient, retention percent, a raw outlet string and trafficability (`src/_astro/src/components/game/water-desk.tsx:1774-1908`), and the Field environment board prints `Drainage retained 62% - <basis>` beside soil water, ponding and a trafficability badge with its reason (`src/_astro/src/components/game/field-desk.tsx:1252-1298`). But there is no outlet verb anywhere in the action catalog, no mode control or blocked-days counter, no design coefficient to compare with the effective one, no work-window chip tied to trafficability, and no preview, receipt, inbox notice or season summary (`src/_astro/src/game/action-catalog.ts` has no `outlet`/`block` action; `src/_astro/src/game/season-recap.ts:795-801` refuses counterfactuals). The retained share is a read-only fraction with no cap shown, so the trade between water kept and field closed cannot be weighed.

## What the prompt asks for

- A drainage block on the field card with outlet mode (Open / Controlled / Blocked), days blocked, retained share, effective coefficient and trafficability.
- A retained share that is a bounded, growing percentage with its cap visible, labelled a model estimate.
- An outlet control in the field plan whose change alters the next day's field moisture and is visibly reflected.
- A work-window chip showing whether an operation is allowed today, why not, and a next-likely-open day labelled an estimate.
- Tile detail with design coefficient, condition and an asset derate row for a failed ditch or culvert, distinct from a player block.
- A confirmation sentence showing both sides — share kept versus field closed — before Commit.
- A receipt with old → new mode, share before → after as a model estimate, coefficient and estimated days to trafficability, plus `Change another field`.
- Field and operation pickers showing acres and trafficability and player verbs, not ids or free text; a real three-state radio group.
- Job queue with crew/hours, automation that opens the outlet ahead of an operation and can be cancelled.
- A season retention-versus-work-window summary, empty state, 360 px stacking, 44 px targets and axe clean.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Drainage table on Water desk | partial | partial | partial | Tile/condition, effective mm/day, retention %, outlet string and traffic rows (`src/_astro/src/components/game/water-desk.tsx:1819-1908`); read-only, basis hidden in a title |
| Retained share on field card | partial | partial | partial | `src/_astro/src/components/game/field-desk.tsx:1263-1268` prints a fraction as a percent with its basis; no cap or estimate label |
| Outlet mode as three labelled states | no | no | no | No outlet field or control exists in the field environment row type (`field-desk.tsx:1038-1064`); no catalog verb |
| Days blocked counter | no | no | no | No block counter is read from the field record (`field-desk.tsx:1066-1189`) |
| Effective vs design coefficient | partial | partial | no | Effective `mm/day` is shown (`water-desk.tsx:1819-1821,1869-1873`); the design coefficient is not projected, so there is no comparison |
| Soil water + ponding context | yes | partial | partial | Gauge with field capacity and wilting point, and a recorded/modelled ponding line (`field-desk.tsx:1233-1262`) |
| Trafficability + reason | yes | partial | partial | Badge (`field-desk.tsx:1223-1231`) and reason line (`1296-1298`) |
| Work-window chip tied to trafficability | no | no | no | Generic `WorkWindowStrip` exists (`work-window-strip.tsx:15-71`) but is not driven by drainage or trafficability |
| Tile detail + asset derate distinction | no | partial | no | Infrastructure records exist in the server projection (`src/_elysia/app/src/sessions/observation.ts`) but no tile detail card separates a failed culvert from a player block |
| Outlet change preview / receipt | no | no | no | No outlet action exists; the shared dialog shell is available (`src/_astro/src/components/game/action-dialog.tsx:115,474-506`) but unused for this verb |
| Field picker by acres/trafficability | no | no | no | The board prints the raw `fieldId` in monospace (`field-desk.tsx:1215-1219`); entity choices carry a trafficable flag (`src/_astro/src/game/entity-choices.ts:12,74-75`) |
| Season retention-vs-window summary | no | no | no | No drainage row in the recap (`src/_astro/src/game/season-recap.ts:804-817`); no counterfactual (`795-801`) |
| Empty state | partial | n/a | n/a | Board renders nothing when there are no fields (`field-desk.tsx:1201`); no teaching empty state |
| Job queue / automation | no | no | no | Generic work orders desk only (`src/_astro/src/components/game/work-orders-desk.tsx:77-81`) |

## Gaps

- **No outlet control exists.** A search of `action-catalog.ts` finds no `outlet`, `block` or `unblock` action; only a comment about errors blocking Review (`action-catalog.ts:2526`). The field environment row type (`field-desk.tsx:1038-1064`) has no outlet mode or coefficient field.
- **The drainage table is read-only and raw.** `water-desk.tsx:1823-1826,1884-1887` prints the raw `outletControl` string and `1878` hides the retention basis in a `title` tooltip; no control, cap or estimate label reaches the player.
- **The retained share has no cap, bound or estimate label.** `field-desk.tsx:1263-1268` and `water-desk.tsx:1874-1882` print the engine fraction times 100; nothing states the cap or that the share is modelled.
- **No blocked-days counter.** Neither the Water desk drainage table (`water-desk.tsx:1774-1908`) nor the field row builder (`field-desk.tsx:1066-1189`) reads a days-blocked or outlet-set-day value.
- **The work window is disconnected from trafficability.** `WorkWindowStrip` (`work-window-strip.tsx:15-71`) draws generic crop windows; it is not wired to the field's `trafficable` flag or a next-open-day estimate.
- **No tile/derate distinction.** The board shows a trafficability reason (`field-desk.tsx:1296-1298`) but nothing separates "outlet blocked by you" from "asset derate"; a missing derived share is reported as `not reported` (`1264-1265`), which is at least honest.
- **Raw field id.** `field-desk.tsx:1215-1219` uses the id as the section name and prints it in monospace, rather than a picker label with acres and trafficability.
- **No decision, receipt or journal line.** With no verb, there is no preview of share kept versus field closed, no `Change another field` receipt and no inbox notice.
- **No season accounting.** The recap has no drainage enterprise (`season-recap.ts:804-817`) and refuses counterfactuals (`795-801`).

## Proposed UX

- **Drainage block** in the Field card, reusing `FieldEnvironmentBoard` (`field-desk.tsx:1198`): outlet mode as a labelled radio group `Open · Controlled · Blocked`, a `Blocked 4 days` counter, a retained-share bar with its cap drawn and the number written on it (`38% of a 62% cap`, tagged `model estimate`), the effective coefficient in `mm/day` against the design value, and a trafficability pill with the engine's reason.
- **Tile detail** as a separate row: design coefficient, condition %, outlet state and an `asset derate` row for a failed ditch/culvert with a `Repair` link; the two rows use different icons and words so a player block is never confused with a broken tile. A missing derived share reads `not available` with the coefficient explained.
- **Outlet confirmation** in the shared dialog shell (`action-dialog.tsx:115,474-506`): `Holding water for 4 more days keeps an estimated 38% of rainfall, but the field stays closed to machinery. Open now to drain in about 2 days.` Both sides appear above Confirm; the modal day is labelled `estimate` with the moisture and drain rate that produced it one expand away.
- **Work-window chip** beside the operation picker: a calendar strip marking today, the chosen verb (`Plant`, `Haul`, `Spray`) and blocked days, with `Likely open day 148 (estimate)` and the reason; it updates daily.
- **Receipt** after the change: field, old → new mode, share before → after as a model estimate, coefficient, estimated days to trafficability and `Change another field` before Done.
- **Field and operation pickers**: fields by name, acres and trafficability word; operations by player verb; the outlet radio is arrow-key operable and defaults to the field's current mode, never to `Blocked`.
- **Job queue / automation**: outlet changes and tile repairs as work orders with crew and hours in the Crew panel and plan queue; an automatic pre-operation open appears with its reason and a cancel control.
- **Season summary**: retained-water days against work-window days lost, labelled settled where published; no unrun counterfactual.
- **Per-mode:** Guided Farm gets the block, confirmation and receipt; Manual keeps the schema form with a read-only drainage strip; the AI cockpit lists outlet calls, coefficient before/after, next-tick water delta, trafficability change and refusals.

## Data and server needs

- Project outlet mode, days blocked, effective and design coefficient, retained share with its cap, and a basis/estimate flag on the field observation. `field-desk.tsx:1088-1148` reads only `drainageRetention.fraction` and `basis`; a `drainageRetainedFraction` exists but no cap or mode is published.
- Publish a daily water-balance delta and a next-likely-open-day estimate with the inputs (current moisture, drain rate), so the chip can label it an estimate rather than a promise.
- Publish a tile asset derate separate from the player outlet state, with an enabling repair action; the current trafficability reason (`field-desk.tsx:1296-1298`) does not distinguish them.
- Add an outlet verb with a preview, a receipt and a journal notice carrying an `enablingTool`, projected through the observation notice pipeline (`src/_elysia/app/src/sessions/observation.ts:5240-5264`).
- Add a drainage enterprise row to the recap (`season-recap.ts:804-817`) reconciling retention days against lost work window; keep the no-counterfactual rule (`795-801`).
- Replace the raw `fieldId` rendering (`field-desk.tsx:1215-1219`) with the existing entity-choice labels (`entity-choices.ts:12,74-75`).
- Privacy: field drainage and asset condition are farm data; no operator keys or model prompts on the card.

## Accessibility

- Keyboard path: Field card → Outlet radio group → mode/target → Review → Confirm, with Escape closing the dialog and focus returning to the Drainage block.
- Outlet mode is words plus icon, not colour; the retained bar carries its number and cap as text; the work-window day is labelled `estimate` in words.
- Units are consistent — mm/day for coefficient, % for retention, days for the counter — with tabular figures.
- Reduced motion: the moisture bar settles instantly and the work-window strip does not animate; existing rules suppress `fb-rise`/`fb-stamp` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for retention, coefficient and trafficability via the glossary (`src/_astro/src/game/glossary.ts:265,501-543`).
- At 360 px the drainage rows stack and wrap without horizontal overflow; the mode control and Confirm are 44 px targets.
- Axe serious/critical clean with the outlet dialog open; accessible names match visible labels and the radio group is arrow-key operable.

## Player mental model and learnability

- **Prerequisites:** fields drain through pipes and wet soil blocks machines.
- **Likely misconception:** "Blocking the outlet saves water with no cost." The retained share is capped and the field stays closed to work — the confirmation shows both sides at once.
- **First success:** blocking for two days, seeing the retained share rise, then opening and watching the field reopen.
- **Teaching order:** read the drainage block → block → retained share → closed field → open → reopen → work-window cost.
- **Safe practice:** practice mode on a low-value field with free, reversible outlet changes.

## Usability risks

- **A blocked outlet is mistaken for a broken tile** — prevention: separate rows with different icons for `blocked by you` and `asset derate`; recovery: each row links to its own action.
- **The work-window day is read as a promise** — prevention: label it `likely open (estimate)` with the moisture and drain rate one tap away; recovery: the chip updates daily and the journal records the actual reopen.
- **Trust risk: the retained share looks like a measurement** — prevention: label it a bounded model estimate with its cap and basis; recovery: the season summary shows retained water from the fields' moisture history.
- **Holding too long is punished invisibly** — prevention: warn when the share nears its cap and when queued work waits; recovery: the confirmation offers opening as the path back to work.
- **The outlet target is disabled near the cap with no reason** — prevention: the input stops at the cap and writes `holding longer adds little — share capped at 62%` beneath it while Open stays enabled; recovery: the dialog repeats the cap and offers the work-window trade.
- **A missing derived share is read as zero** — prevention: `retention not available`, never 0%; recovery: the coefficient and basis stay readable.
- **A failed-culvert derate is read as the player's block** — prevention: distinct rows and words; recovery: the tile detail links to the repair order.

## Emotional experience and pacing

- **Before:** a wet field and a closed gate — the player feels the pause in the farm's rhythm.
- **During:** a deliberate hold-or-release decision, calm and consequential, at level 1.
- **After:** the quiet satisfaction of a filled soil profile or the brisk relief of an open field.
- **Peak and ending:** the peak is the field reopening the day before the operation; the ending is the season balance of retention against lost window. Remove nagging and red alarms.

## Juice and feedback moments

- **Retained share grows** (level 1): the bar fills another segment and the days-blocked counter ticks; reduced motion: final bar; sound: none.
- **Field reopens** (level 2): the trafficability pill flips to open and the moisture bar drops to its settled value; reduced motion: instant flip; sound: soft water drain, opt-in.
- **Work order resumes** (level 2): the queued chip moves from paused to scheduled with the machine named; reduced motion: static chip; sound: one engine start, opt-in.

## Open questions

- Is the outlet better as a switch, a three-way mode, or a dial for the retained share?
- How much of the water balance must students see before the retained share is believable?
- Should the next-open day be a single estimate or a range, and how is that range derived from published moisture?
- When no cap is published by the engine, should the bar be drawn at all, or only the number with `cap not published`?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows outlet mode, blocked days, retained share, effective coefficient and trafficability together.
- [ ] Blocking changes the next day's field water and trafficability, and the player can see the change.
- [ ] The retained share is labelled a bounded model estimate with its cap shown.
- [ ] Queued field work visibly waits on trafficability with the reason and a labelled next-open estimate.
- [ ] A failed asset derate is distinguished from a player-blocked outlet.
- [ ] Where the engine does not publish the derived retention fraction, the card shows `not available` and explains the coefficient.
- [ ] The field is a picker showing acres and trafficability and the outlet mode is a labelled radio group, not a raw id or free text.
- [ ] The retained-share target is bounded by the cap, unit-labelled and defaulted to the current share.
- [ ] The confirmation shows share kept and field closed before Commit; the receipt repeats them as model values.
- [ ] At 360 px the Drainage block has no overflow, targets are 44 px, and axe is serious/critical clean with the dialog open.
- [ ] A test names the behaviour: blocking raises the share and closes the field, opening drains it, and a failed culvert is shown as a derate distinct from the block.

## Core dependencies (out of scope)

- Retention factor, the blocked-outlet derate, drainage coefficient and trafficability gain are engine calibration; the UI displays them and never recomputes them.
- The daily field weather tick and tile drainage settlement are engine authority; no outlet verb exists today, so adding one is server/engine work the UI cannot silently fake.
- Asset service derates and repair pricing are engine authority.
- Where the derived retention fraction or its cap is not published, the UI must not invent one from the coefficient.
