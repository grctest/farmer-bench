# Stock water freezing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/25-stock-water-freezing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd observation publishes the frozen fraction, drinkable share and heater state, and there are real heater and rotation-gate verbs, but no trough inventory, water card, thirst-tier display or heater-coverage preview reaches the player.

## What the prompt asks for

- A water card with the forecast low, hours below freezing, drinkable share with a frozen-share bar, and reserve cover in days, shown before the first thirsty day.
- A trough list sorted frozen-first, each row carrying paddock, heater status, drinkable share and the herd it serves.
- A rotation map with paddocks shaded by water share, a word legend, and the next planned move.
- A thirst-tier strip naming the herd's tier and the next tier down in plain words.
- Heater install and service with coverage, power cost and expected drinkable share previewed, and a visible change to the trough state.
- A freeze event card (night low, frozen share, what was heated, what it cost) and a reserve-quality panel.
- Forecast-driven warnings: freeze within two days, trough below half drinkable, herd on locked water, reserves below two days.
- Thirst tiers and freeze mortality named and attributed, never a vague "an animal died".
- Heater installs and water runs as work orders with a crew and phase, overnight checks as a queued duty.
- Keyboard path, numeric frozen share with a word, tabular units, reduced-motion fallbacks and one-line glossary explanations.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water card: forecast low, hours below freezing, drinkable share, reserve cover | partial | partial | no | `observe-views.ts:3572-3594` publishes `frozenFraction`, `drinkableWaterL`, `drinkableSharePct`, `heaterEffective`; `water-desk.tsx:892-920` shows only field frost watch and winterisation |
| Trough list sorted by frozen state | no | partial | no | `manage_water_ops` action `trough`/`heater` exists (`water-operations.ts:169-214`); no trough records are projected and `water-desk.tsx` lists water rights, sources and assets instead |
| Rotation map shaded by water share | no | no | no | `farm-board.tsx` maps fields, herds and buildings only; paddocks are absent from `TurnContext` |
| Thirst-tier strip | no | no | no | `livestock-reserves.ts:445-452` computes ok/thirsty/parched and `:557` applies it per head; no observation key or component reads it |
| Heater install with coverage and power preview | no | partial | no | `housing.ts:1311-1318` registers `heat_paddock_water`; `water-operations.ts:186-214` handles `manage_water_ops action:heater`; both open a raw generated form with no coverage map |
| Rotation blocks frozen paddock with a reason | no | partial | no | `grazing.ts:445-476` refuses a rotation when `waterFreezeFraction` >= 0.5 unless the paddock is heated |
| Freeze event card | no | no | no | `observe-alerts.ts:1659-1664` raises `water:freeze` above 50% frozen with `enablingTool: manage_water_ops`; no event card exists |
| Thirst and freeze mortality attributed | partial | partial | no | Herd water shortage feeds mortality in `livestock-reserves.ts`; `animals-desk.tsx:124` prints only "Water: N L - refill troughs" |
| Work orders and overnight duties | no | partial | no | `worker-task-wizard.tsx:15` offers a `water_round` chore; `workforce-panel.tsx` lists workers; no freeze-night coverage calendar |
| Trustworthy drinkable share | partial | partial | no | `entity-choices.ts:136-143` maps both `waterReserveL` and `drinkableWaterL` into one `waterReserveL`; `herd-plan.ts:172-179` then prints it as "Water reserve" |

Legend: yes = the requirement is fully served today; partial = some raw capability exists but not the player-facing experience; no = nothing in the dashboard serves it.

## Gaps

- No trough entity reaches the client. `TurnContext` has herds, fields, records and housings, but no trough records; `water-desk.tsx` is organised around water rights, sources, pivots and winterisation, so the herd's drinking water has no home.
- `entity-choices.ts:136-143` silently substitutes `drinkableWaterL` for `waterReserveL`. When a herd only reports the filtered share, `animals-desk.tsx:124` and `herd-plan.ts:172-179` present it as the full tank volume with no frozen-share label - exactly the trust failure the prompt warns about.
- `observe-views.ts:3572-3594` computes the drinkable share from `waterReserveL * (1 - frozen) * quality`, but the percentage is never surfaced anywhere in the dashboard.
- `thirstTierForShare` exists but no observation field carries it, so the UI cannot show a tier even though `herdReserveMeters` (`herd-plan.ts:371-420`) already estimates water days from a 30 L/head/day default (`herd-plan.ts:350`).
- The only freeze warning is `water:freeze`, and it points at `manage_water_ops`; the paddock heater is a different verb (`heat_paddock_water`), so a player following the alert may never find it.
- `water-desk.tsx:892-920` labels its card "Frost watch & winterisation" and warns about irrigation bursts; a student will read it as the herd's water card and be misled about what is at risk.
- No paddock layer exists on the farm board, so "rest this paddock because its water is locked" cannot be shown or understood.
- `heaterEffective` is a boolean with no capacity, troughs served or power draw, so a heater purchase cannot be previewed honestly.
- No season recap of freeze nights, heater nights, thirsty days, head lost or power spent exists (`season-recap.ts:295-303` covers money, score and decision counts only).

## Proposed UX

- **Water card (Animals desk, first card when `tonightMinC <= 0`):** header "Freeze tonight -4 °C · 7 h below freezing". One row per herd: "Dairy herd · 60% frozen · 1,200 L drinkable of 2,000 L · heater on". A frozen-share bar with a numeric label and a word, then two verbs, "Heat trough" and "Move stock".
- **Trough list (Water desk tab):** rows sorted frozen-first - trough id, paddock, heater badge (on / off / faulty), drinkable share bar, herd served. A faulty heater shows "Service" inline; a row with no power shows "No power" and links to the power action.
- **Heater dialog:** trough picker, heater type, coverage ("serves 1 trough, 2,400 L"), power cost per night and per month, expected drinkable share after install, then a confirm that returns focus to the trough row.
- **Rotation map (Pasture tab or board overlay):** paddock tiles shaded by water share with a text legend Open / Low / Frozen; a frozen tile reads "rested - water frozen" and is not selectable; the next planned move is drawn as a single arrow.
- **Thirst strip:** "Dairy herd - thirsty (share 0.6) - next tier: parched below 0.5" with an icon and the tier word, never color alone.
- **Freeze event card:** "Night of day 34: -6 °C. Trough 2 was 80% frozen; the heater ran 6 h at 4 kWh. No head lost." If a head died, the card names the trough and the missing action.
- **Reserve panel:** source, quality band, days of cover and any curtailment, reusing the reserve-meter pattern from `animals-desk.tsx:315-353`.
- **Season recap addition:** freeze nights, heater nights, thirsty days, head lost and power spent, one row each.
- **Empty state:** "No freeze pressure yet. Frozen troughs appear here on the first hard frost."

Primary flow: forecast freeze -> water card -> the frozen trough row -> Heat trough -> preview coverage, power and expected share -> confirm -> next morning the settled share and the thirst tier. Secondary flow: rotation map -> frozen paddock -> why it is blocked -> move stock to an open paddock.

## Data and server needs

- Add a typed `water` block per herd to `TurnContext.herds`: `frozenFraction`, `drinkableSharePct`, `drinkableWaterL`, `heaterEffective`, `thirstTier`, `waterDaysRemaining`, and the drought multiplier when active (the engine already computes the first four at `observe-views.ts:3572-3594` and the tier helper at `livestock-reserves.ts:445`).
- Add trough state to the observation (paddock id, heater installed/working, power draw, litres served) and project a `troughs` list in `DeskViews` (`protocol.ts:931-962`).
- Project paddock identity, rest days and water share into `TurnContext` so the rotation map can exist; today only fields are projected.
- Extend `heat_paddock_water` and `manage_water_ops action:heater` preview details (`PreviewResult`, `protocol.ts:1221-1228`) with coverage, power cost and expected drinkable share.
- Align the `water:freeze` alert's enabling tool with the heater verb, or name both in the message (`observe-alerts.ts:1663`).
- Stop collapsing `waterReserveL` and `drinkableWaterL` in `entity-choices.ts:136-143`; keep both fields so labels stay honest.
- Add a season-recap block for freeze/heater/thirst totals (see `season-recap.ts:295-303`).

## Accessibility

- Keyboard path: water card -> trough list -> heater dialog -> confirm; focus returns to the trough row, and Escape closes the dialog.
- Frozen share is a number plus a word ("60% frozen"), never only ice-blue fill; the bar carries an `aria-label` with both.
- °C, L, kWh and days use tabular figures and explicit units; every estimate is labeled "Estimate" as in `animals-desk.tsx:339-341`.
- Reduced motion: the frozen-share bar snaps to its value and the row re-sorts without transition; ice crackle and wind are decorative and default off.
- Plain words: "drinkable share", "reserve cover" and "thirst tier" each get one glossary line on first use via `glossary-dialog.tsx`.

## Player mental model and learnability

- **Prerequisites:** animals need liquid water, water freezes, and a heater or an open source solves it.
- **Likely misconception:** that a trough means unlimited water. Students will not think about ice reducing the drinkable share or a frozen paddock locking a rotation; the frozen-share bar and paddock shading exist to break that assumption.
- **First success:** installing a heater on the herd's trough before a frost and seeing the drinkable share stay high the next morning.
- **Teaching order:** freeze forecast -> frozen share -> thirst tier -> heater -> rotation, learned through one mild freeze.
- **Safe practice:** practice mode with a starter herd; heater actions are previewed and a same-day move can be reversed.

## Usability risks

- **A frozen paddock is allocated anyway** - prevention: the rotation refuses below the safe share and states why (`grazing.ts:470-476`); recovery: the map lists open paddocks and offers a move.
- **The freeze warning arrives after the loss** - prevention: raise the alert on the forecast and only mark it met while an action exists; recovery: the card keeps the enabling action and the journal shows the timeline.
- **Heater coverage is overestimated** - prevention: show coverage per trough on the row; recovery: the service action and the coverage map reveal gaps.
- **The drinkable share is trusted as exact** - prevention: label it as the engine's figure for the current trough state with its update time; recovery: the trough detail lists the inputs (`waterReserveL`, frozen fraction, quality).

## Emotional experience and pacing

- **Before:** preparedness - a cold night is coming and there is time to act.
- **During:** urgency with a clear next step as the ice forms.
- **After:** relief when the herd drinks, and an honest sting when a heater failed.
- **Peak and ending:** the peak is the first hard freeze survived with water open; the ending is the winter recap. Remove helplessness: a loss always names the missing action.

## Juice and feedback moments

- **Frozen-share bar rises** (level 1): the bar steps up with the share in words and the trough row re-sorts; reduced motion: value changes in place; sound: none.
- **Heater comes on** (level 2): the trough badge turns from "frozen" to "open" and the share settles to its final value; reduced motion: badge and final share; sound: a soft hum, opt-in.
- **Herd drinks after a freeze** (level 3): the thirst tier eases and the herd tile settles once; reduced motion: static tier; sound: a gentle water sound, opt-in.

## Open questions

- Should the player see a thaw-time estimate, and how uncertain should it be?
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

## Core dependencies (out of scope)

- The freeze fraction, drinkable share, reserve quality, thirst tiers, heater effects and freeze mortality are engine calibration (`livestock-reserves.ts`, `water-operations.ts`); the UI only displays them.
- The nightly herd pass owns water consumption, thirst and deaths; the UI previews and reports.
- Weather generation decides the freezing nights; the UI attributes them.
- Trough persistence and heater inventory for paddocks are engine/state work; the UI needs a stable trough list before it can render one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No trough entity reaches the client. `TurnContext` has herds, fields, records and housings, but no trough records; `water-desk.tsx` is organised around water rights, sources, pivots and winterisation, so the herd's drinking water has no home.
  - `entity-choices.ts:136-143` silently substitutes `drinkableWaterL` for `waterReserveL`. When a herd only reports the filtered share, `animals-desk.tsx:124` and `herd-plan.ts:172-179` present it as the full tank volume with no frozen-share label - exactly the trust failure the prompt warns about.
  - `observe-views.ts:3572-3594` computes the drinkable share from `waterReserveL * (1 - frozen) * quality`, but the percentage is never surfaced anywhere in the dashboard.
  - `thirstTierForShare` exists but no observation field carries it, so the UI cannot show a tier even though `herdReserveMeters` (`herd-plan.ts:371-420`) already estimates water days from a 30 L/head/day default (`herd-plan.ts:350`).
  - The only freeze warning is `water:freeze`, and it points at `manage_water_ops`; the paddock heater is a different verb (`heat_paddock_water`), so a player following the alert may never find it.
  - `water-desk.tsx:892-920` labels its card "Frost watch & winterisation" and warns about irrigation bursts; a student will read it as the herd's water card and be misled about what is at risk.
  - No paddock layer exists on the farm board, so "rest this paddock because its water is locked" cannot be shown or understood.
  - `heaterEffective` is a boolean with no capacity, troughs served or power draw, so a heater purchase cannot be previewed honestly.
  - No season recap of freeze nights, heater nights, thirsty days, head lost or power spent exists (`season-recap.ts:295-303` covers money, score and decision counts only).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
