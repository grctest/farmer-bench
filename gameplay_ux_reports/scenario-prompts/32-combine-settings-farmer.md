# Combine-settings farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/32-combine-settings-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — readiness and read-out, not tuning.** The Equipment desk already publishes machine condition, a repair quote with parts/downtime (`src/_astro/src/components/game/equipment-desk.tsx:559-562`, `761-783`), refuel and calibrate verbs with disabled reasons (`src/_astro/src/components/game/equipment-desk.tsx:1025-1051`, `1707-1742`), and a header/settings read-out via `headerLoss` (`src/_astro/src/components/game/equipment-desk.tsx:625`, `1529-1535`; `src/_astro/src/game/machine-dossier.ts:1204-1236`). Post-harvest loss is attributable by cause (`src/_astro/src/game/harvest-attribution.ts:180-214`, `239-289`). What does not exist is the player-facing *tuning* loop: there is no interactive concave/fan/rotor/sieve/ground-speed panel with bounds and a loss preview, no header picker that states crop scope and refuses incompatible headers, and no in-pass loss meter. The settings are a dossier line, not a control.

## What the prompt asks for

- An Equipment desk with machine-care wizard, Power panel and a Combine settings panel inside the harvest order.
- Readiness before booking: maturity, trafficability, condition, fuel, settings, header, operator qualification and work window.
- Machine care: service, repair, parts delay, calibration and fuel with the downtime each costs.
- Bounded settings levers (concave mm, fan rpm, rotor, sieve select, ground speed km/h) with reset-to-recommended and a loss/cracking preview.
- A header card with crop scope, power, switch time and rock-trap state; incompatible headers grouped under "Not compatible" with the reason.
- A loss meter separating header loss, rotor loss, cracked grain and dockage; a harvest report of loss-adjusted yield, grade and cracked grain.
- Repair card with quote, parts delay and the orders it pauses; a season view of settings by crop against losses.
- In-dialog harvest receipt with settings actually used and settled loss lines, plus "Harvest another field".
- Warnings: rotor loss rising, cracked grain, rock risk, grounded machine, parts delay, closing window, forecast frost.
- Pickers for machine, header and operator with context; disabled levers say why; estimates labelled, missing values "not measured".
- Keyboard stepper/slider path, non-colour states, unit-labelled tabular figures, text loss summary, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form, a flat fact or a raw dossier line; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Equipment desk / machine care | yes | yes | no | Equipment desk tabs and cards `src/_astro/src/components/game/equipment-desk.tsx:195-260`; two-step care wizard `src/_astro/src/components/game/machine-care-wizard.tsx:29-97`. |
| Condition, fuel, header, operator readiness | partial | partial | no | Dossier facts and gauges `src/_astro/src/components/game/equipment-desk.tsx:559-640`; header rows `1529-1535`. |
| Repair quote, parts delay, downtime | yes | yes | no | `repairQuote` `src/_astro/src/game/machine-dossier.ts:279-312`; rendered quote/downtime `src/_astro/src/components/game/equipment-desk.tsx:761-783`. |
| Refuel with bounded litres and disabled reason | partial | partial | no | Refuel action and title/reason `src/_astro/src/components/game/equipment-desk.tsx:1025-1051`, `1197-1210`; `refuel` catalog entry `src/_astro/src/game/action-catalog.ts:1542`. |
| Calibration state | partial | partial | no | `calibrationBoard` `src/_astro/src/game/machine-dossier.ts:783`; rows and unavailable-interval note `src/_astro/src/components/game/equipment-desk.tsx:1656-1742`. |
| Interactive settings levers with bounds | no | no | no | No `configure_machine` action in `src/_astro/src/game/action-catalog.ts`; settings only read as rows via `SETTINGS_KEY` `src/_astro/src/game/machine-dossier.ts:1037`, `1204-1236`. |
| Loss/cracking preview tied to a lever | no | no | no | Generic preview `src/_astro/src/components/game/action-dialog.tsx:753-784`; no lever-driven loss recompute. |
| Header card: crop scope, power, switch time, rock trap | partial | partial | no | Header width/loss/settings rows `src/_astro/src/game/machine-dossier.ts:1204-1236`; no crop-scope picker or refusal copy. |
| Work window / trafficability / frost | partial | partial | no | `fieldConditions` and `rollingWindow` `src/_astro/src/game/machine-dossier.ts:1238`, `1338`; field desk conditions `src/_astro/src/components/game/field-desk.tsx`. |
| Harvest report with loss by cause | partial | partial | no | `attributeLosses` groups reported losses by field and cause `src/_astro/src/game/harvest-attribution.ts:239-289`; `harvestLots` `117`. |
| Grounded machine pauses orders | partial | partial | no | Reserve pause note `src/_astro/src/components/game/equipment-desk.tsx:1069`; work-order paused/overdue badge `src/_astro/src/components/game/work-orders-desk.tsx:266-268`. |
| In-dialog harvest receipt with repeat | partial | partial | no | Shared receipt and `Do another` `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`; no harvest-specific settings block. |
| Season view: settings by crop vs losses | no | no | no | Generic season recap `src/_astro/src/components/game/season-recap.tsx`; no settings dimension. |
| AI harvest view (calls, settings, loss deltas, codes) | no | no | partial | Decision trace by domain `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / units / 360 px / reduced motion | partial | partial | n/a | Native buttons with `title`/`disabled` reasons `src/_astro/src/components/game/equipment-desk.tsx:1045-1051`; `tabular-nums`; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No settings panel.** There is no interactive lever for concave, fan, rotor, sieve or ground speed anywhere in `src/_astro/src`; the only representation is a read-only `headerLoss` row (`src/_astro/src/game/machine-dossier.ts:1204-1236`) rendered when a dossier exists (`src/_astro/src/components/game/equipment-desk.tsx:1529-1535`). The prompt's "settings are the game" fantasy cannot be played.
- **No loss preview on change.** The shared action dialog previews tool arguments and costs (`src/_astro/src/components/game/action-dialog.tsx:753-784`) but never recomputes expected loss or cracked grain as a setting changes, so "tune by meter" is impossible.
- **No `configure_machine` action.** The catalog offers `harvest_field`, `repair_machine`, `refuel` and work-order verbs (`src/_astro/src/game/action-catalog.ts:268`, `769`, `1542`, `173-218`) but no configuration call; the lever the prompt wants would need engine support.
- **Header compatibility is not represented.** `headerLoss` reports width/loss, not crop scope, power need, switch time or a rock-trap state; there is no "Not compatible" group with a written reason.
- **Loss causes are recorded post hoc.** `attributeLosses` sums reported loss percentages on linked records (`src/_astro/src/game/harvest-attribution.ts:239-289`); it does not separate header vs rotor vs cracked grain at booking time.
- **Machine ids on a player surface.** The care wizard renders machine ids in `font-mono` (`src/_astro/src/components/game/machine-care-wizard.tsx:116`).
- **No season comparison and no harvest-specific receipt.**

## Proposed UX

Reuse the Equipment desk and the existing care wizard; do not add a desk.

- **Machine header** keeps condition, fuel, header, operator, next service and any out-of-service note from the dossier (`equipment-desk.tsx:559-640`, `1468-1472`).
- **Settings panel (new surface inside the harvest order):** one bounded control per *engine-accepted* lever only — concave stepper with mm unit chip, fan rpm stepper, rotor, sieve select, ground-speed slider with km/h chip — each with min/max/step/default written underneath and a "Reset to recommended" action. A lever the engine does not accept stays visible but disabled with "Not available on this machine" below it, never a dead slider. This panel reads the engine schema; it does not invent values.
- **Header card** uses `fieldChoices`/machine pickers with crop scope, power need and switch time; an incompatible header is grouped under "Not compatible" with the reason written out, not silently removed.
- **Loss meter** sits under the levers: header loss, rotor loss, cracked grain, dockage as separate named rows with a text summary and table toggle. Before booking, the preview marks each loss figure "(estimate)"; after the pass, the report repeats them as settled with `attributeLosses`.
- **Care wizard** already sets machine and operation in two steps (`machine-care-wizard.tsx:29-97`); extend its preview with the repair quote, parts delay and the paused-order list, and replace font-mono ids with the machine's name.
- **Harvest receipt** reuses the shared receipt stage (`action-dialog.tsx:492-506`, `1129`) with settings actually used, settled loss lines, fuel/wear and lot quantity, "Harvest another field".
- **Season view** appends settings-by-crop against losses and downtime/repair cost to the existing recap.
- **Mode fit:** Guided Farm gets the panel and meter at juice 2 (report at 3 for a clean sample); Manual uses the same controls at level 1; AI cockpit stays at 0 with a trace row of tool, settings used, loss delta and rejection code.

## Data and server needs

- Publish the set of accepted settings per machine with bounds, step, default and unit; the UI must not render a lever the engine rejects.
- Project expected loss by cause and cracked grain from the harvest preview, labelled estimate, so the meter can move with a lever.
- Publish header crop scope, power need, switch time and rock-trap state, and the incompatible reason.
- Publish operator qualification and work-window/frost revalidation on the order.
- Carry settings actually used into the settled receipt and season recap. `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) keeps seeds off the wire; condition, settings and loss survive redaction.

## Accessibility

Keyboard path: map → Equipment desk → machine → settings → confirm, focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:166`). Tab moves lever by lever in field order, arrow keys change a bounded value, Enter books, Escape closes and returns focus to the field card. Every state (loss, cracked grain, grounded, paused) carries an icon and a word. Units mm, rpm, km/h, %, bu/ac, $ with tabular figures; the loss breakdown has a text summary and table toggle. Reduced motion removes gauge/bar animation; final values remain (`src/_astro/src/styles/global.css:216`; `src/_astro/src/game/juice.ts:11-34`). At 360 px levers and meter stack in one column with no overflow, every control is a 44 px target, and each lever's accessible name matches its label and unit ("Concave, millimetres"). Axe-clean on the panel and report.

## Player mental model and learnability

- **Prerequisites:** a combine separates grain from straw; settings trade loss against damage; a header is crop-specific; machines wear and break.
- **Likely misconception:** "More speed means more done." The panel must show the trade-off in loss and cracked grain as speed rises.
- **First success:** harvesting a field and reading a loss report that names where the bushels went.
- **Teaching order:** readiness → settings → header → timing → repair and recovery.
- **Safe practice:** practice mode; settings previewed before booking; repair quote shown before confirm.

## Usability risks

- **A setting looks adjustable but changes nothing** - prevention: only engine-accepted levers enabled, others say why; recovery: report shows what actually changed.
- **Loss blamed on the wrong cause** - prevention: report separates header, rotor, cracked and moisture loss; recovery: breakdown and settings used.
- **Header mismatch discovered at the field** - prevention: card states crop scope before booking; recovery: refusal names the right header.
- **Trust risk: the loss preview read as the settled result** - prevention: "(estimate)" label on every preview number; recovery: report repeats settled causes.
- **Missing loss value read as zero** - prevention: unpublished cause shows "not measured" and totals say what is excluded; recovery: text summary lists measured causes.
- **Disabled lever with no visible reason** - prevention: "not available on this machine" written under it; recovery: link to the machine care action that would allow it.

## Emotional experience and pacing

- **Before:** focused readiness — the machine and the window.
- **During:** the concentration of tuning by feel and by meter.
- **After:** pride in a clean sample; frustration when a rock wins — both honest.
- **Peak and ending:** the first tuned harvest report is the peak; the season comparison is the ending. Remove the feeling that settings are decorative.

## Juice and feedback moments

- **Settings applied** (level 1): loss preview moves with each lever; reduced motion: static preview; sound: none.
- **Harvest report** (level 2): loss bars settle one by one; reduced motion: final numbers; sound: combine wind-down, opt-in.
- **Breakdown** (level 2): machine tile shows down badge and blocking order; reduced motion: static badge; sound: one low note, opt-in.
- **Season comparison** (level 3): two cycles settle side by side; reduced motion: final table; sound: warm chime, opt-in.

## Open questions

- How many settings can a student tune before the panel becomes a spreadsheet, given there is currently no configuration action at all?
- Should the loss meter be live during the pass or only in the report, when loss is currently attributed after the fact?
- Is a header mismatch best taught as a refusal or as a priced, previewable mistake?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] Every lever is adjustable with a visible effect or explicitly unavailable with a reason.
- [ ] Header card states crop scope, power and switch time before booking.
- [ ] Harvest report separates header, rotor, cracked-grain and moisture losses.
- [ ] A rock strike costs repair time/money and appears in the ledger.
- [ ] A grounded machine pauses and then resumes its work orders.
- [ ] Work window is revalidated when a queued order runs; operator skill is shown.
- [ ] No raw tool name, engine id or JSON on the panel, card or report; machines and headers are named.
- [ ] Levers are bounded, unit-labelled, defaulted; out-of-band entry is explained at the lever.
- [ ] Current machine state sits beside each choice; estimates are distinct from settled report.
- [ ] Harvest ends in an in-dialog receipt; a test names it: changing ground speed changes previewed rotor loss and cracked grain before booking.

## Core dependencies (out of scope)

- Settings loss, rotor loss, cracked grain, header mismatch and rock outcomes are engine models.
- Machine wear, breakdown, repair quotes, parts delay and downtime are engine authority.
- Work windows, trafficability, dry-down and shatter are engine models.
- The settings schema is engine-owned; the UI must not expose a lever the engine rejects.
