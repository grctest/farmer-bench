# Stock water freezing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/25-stock-water-freezing-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Water desk has a real "Frost watch & winterisation" card with tonight's low °C, a freeze-risk badge, a winterise-by deadline, a count of un-winterised systems, due days, a burst-repair estimate and a winterisation progress gauge (`src/_astro/src/components/game/water-desk.tsx:1158-1245`), and the Animals desk rotation board shows heated/unheated paddock water with disabled actions that carry reasons (`src/_astro/src/components/game/animals-desk.tsx:2349-2495`). The notable new finding is that the central number already exists end-to-end and is simply never shown: `frozenWaterFraction` is computed in the client module `src/_astro/src/game/herd-plan.ts:1453,1466,1472` and typed on the server at `src/_elysia/app/src/protocol.ts:3887`, yet no component renders a frozen-share bar or a drinkable share, and thirst tiers are absent. There is no trough list, heater install/service dialog, kWh-per-night deal or frozen-paddock receipt. Energy views carry kWh and ¢/kWh (`water-desk.tsx:685,959`), but they are not tied to troughs.

## What the prompt asks for

- Forecast low, trough status, drinkable share and water reserve cover on one card, before the first thirsty day.
- Frozen share shown as a number with its cause, shrinking when the player acts.
- Thirst tiers and freeze-driven mortality named and attributed, never a vague "animal died".
- Heater install showing coverage, power cost in kWh per night and which troughs it serves, changing the water state.
- Frozen paddocks not allocated, with the rotation showing why.
- Season recap showing whether heaters and reserves paid.
- Water card with frozen-share bar, trough list sorted by frozen status, rotation map shaded by water share with a word legend, thirst tier strip and freeze event card.
- Heater dialog with trough picker rows reading paddock, herd and drinkable share, a heater-type select, kWh/night with running cost, and a volume reserve draw bounded by stock and defaulted to the cover gap.
- Move/rest pickers that disable a paddock below the safe share with a written reason.
- In-dialog receipts for install, service, move and rest, with before → after drinkable share and the paddock/herd affected.
- Warnings for a freeze in two days, a trough below half drinkable, a herd on locked water and reserves below two days.
- Keyboard path, number-plus-word frozen share, tabular °C/L/kWh/days, 360 px, 44 px targets and axe-clean.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a generic gauge, rotation row or code; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Freeze forecast and risk | yes | partial | partial | `water-desk.tsx:1162-1170` `Tonight {n} °C`, freeze risk badge, forecast; `equipment-desk.tsx:1079` `role={freezeRisk ? 'alert' : 'status'}`; `play/weather-card.tsx:93-101` low. |
| Drinkable share / frozen fraction | no | no | no | `herd-plan.ts:1453,1466,1472` computes it; `protocol.ts:3887` types it; no component renders it. |
| Water reserve cover in days | partial | no | no | `water-desk.tsx:685,959` energy and water service L/h; no reserve-cover card; `entity-choices.ts:137-144` folds water into reserve L. |
| Thirst tiers and freeze mortality | no | no | no | `language.ts:214,944` frozen-trough codes; no tier strip or attributed death. |
| Trough list with heater status | no | no | no | No trough component; closest live values `water-desk.tsx:2197-2208` "No live values for this record." |
| Heater install / service with kWh | no | no | no | `language.ts:214,944`, `automation-plan.ts:711` `frost_heater`; no guided heater action; `power-panel.tsx:105-121` has kW/L and winter diesel only. |
| Frozen paddock not allocated | partial | partial | no | `animals-desk.tsx:2343` "Water frozen" label, `:2468-2470` heated/unheated, `:2375-2383` disabled with `title` reason; no safe-share gate rule shown. |
| Rotation map shaded by water share | partial | no | no | `animals-desk.tsx:2349-2495` rotation board with rest days `:2447-2450`; no water-share legend. |
| Winterisation ledger | yes | partial | partial | `water-desk.tsx:1171-1229` deadline, un-winterised count, due days, burst estimate; `:1235-1245` `Winterisation done` gauge. |
| In-dialog receipts with before → after | no | no | no | Generic `Tool receipt` (`game-ui.tsx:489-490,543-568`). |
| Warnings with numbers | partial | partial | partial | `water-desk.tsx:1165-1167` freeze risk badge; `language.ts:214,944` plain codes; no half-drinkable or reserve-below-two-days warning. |
| Empty / unavailable states | yes | partial | partial | `water-desk.tsx:1149` "status unknown", `:1184-1187,1229-1232`; `animals-desk.tsx:2368-2373,2386-2391`; `:2198-2199` "No live values". |
| Volume / unit safety | no | no | no | No reserve-draw field; no volume bounded by stock or cover-days equivalent. |
| 360 px / 44 px / reduced motion | partial | n/a | n/a | `water-desk.tsx:1235-1245` gauge, `:1172,1201,2450` tabular; `animals-desk.tsx:2366` `aria-label="Rotation board"`; buttons 24–36 px (`button.tsx:21-31`); `global.css:216-236`. |
| Season recap heaters vs reserves | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` weather rows; no water block. |

## Gaps

- **The frozen share is computed and dropped.** `herd-plan.ts:1453,1466,1472` derives `frozenWaterFraction` and the server types it (`protocol.ts:3887`), but no component reads it. The Water card shows a freeze-risk badge and a winterisation gauge (`water-desk.tsx:1165-1167,1235-1245`), not how much water is drinkable.
- **No trough entity in the view.** There is no trough list with paddock, heater status, drinkable share or herd; live values say "No live values for this record" (`water-desk.tsx:2198-2199`) and water is folded into reserve litres (`entity-choices.ts:137-144`).
- **No heater deal.** `language.ts:214,944` and `automation-plan.ts:711` mention heaters, but there is no install/service action with coverage, kWh per night, running cost or a trough picker. `power-panel.tsx:105-121` has energy figures but no trough linkage.
- **No thirst tiers or attributed deaths.** `language.ts:214,944` are plain codes; no tier strip names "thirsty" with the next tier, and no journal line names the night, trough, herd and outcome.
- **Rotation has no water-share gate.** `animals-desk.tsx:2343,2468-2470` labels water state, but no rule refuses a paddock below a safe share with a written reason; `:2375-2383` disables actions with a generic `title` only.
- **No reserve draw.** No volume field bounded by stock, no default from the cover gap, no cover-days equivalent beside the input — the prompt's specific unit-safety criterion is unmet.
- **No receipts.** The generic tool receipt (`game-ui.tsx:489-490,543-568`) cannot show drinkable share before → after or the paddock/herd protected.
- **No recap.** `season-recap.ts:393-452` has no heater/reserve comparison.
- **Accessibility.** The freeze-risk badge has no number-plus-word frozen share; chips are small; no 44 px rule on water rows.

## Proposed UX

- **Extend the Water card in the existing Animals/Water desks**, not a new desk. Add `Tonight −6 °C · 6 h below freezing · 40% frozen (engine) · 60% drinkable · reserve cover 2 days`, with a frozen-share bar using number plus word and a pattern fill. Source the share from `frozenWaterFraction` (`herd-plan.ts:1453,1466,1472`) rather than a new calculation.
- **Trough list.** One row per trough with paddock, heater status, drinkable share and the herd it serves; frozen troughs sort first. Rows read as names, never ids, and each Heat / Service / Rest control states its reason when disabled (`no power connection`, `already heated`).
- **Heater dialog with a deal.** Trough picker rows reading `North paddock · Dairy · 60% drinkable`; heater-type select; power draw as `kWh per night` with running cost, and a block before Confirm: `Coverage +2 troughs · 4.2 kWh/night · drinkable 60% → 96% (estimate)`. The receipt repeats coverage, kWh and before → after share.
- **Service and power path.** When a trough has no power connection, the refusal links to the power action; when a heater is installed but not drawing, Service is one click away (`language.ts:944`).
- **Rotation with a water gate.** Shade paddocks by water share with a word legend; a paddock below the safe share stays in the picker disabled with `below safe water share — herd cannot move here`, and the map lists open paddocks. Rest receipts name the paddock's share and the herd protected.
- **Reserve draw with units.** A volume field in L bounded by stock on hand, defaulted to the cover gap, with `2 → 5 days of cover` beside it and repeated in the preview before commit.
- **Thirst and mortality.** A thirst-tier strip with plain words and the next tier down; freeze-driven deaths get a journal line `Night 118: −7 °C, trough North frozen, no heater — 1 head lost to thirst` and a ledger row in the recap.
- **Recap `Water` block.** Nights frozen, kWh spent, troughs heated, losses attributed, reserve draw.
- **Primary flow:** Water card → trough list → heater/serve/move/rest → preview → receipt → next-morning settled status → recap.

## Data and server needs

- Expose `frozenWaterFraction` and `drinkablePct` as typed, unit-bearing members of the herd/water view instead of leaving the computed value unused (`protocol.ts:3887`; `herd-plan.ts:1453,1466,1472`).
- Project a trough view with `troughId`, `paddockName`, `herdName`, `heaterStatus`, `drinkablePct`, `powerConnection`, `updateTime`, `basis`; keep ids in technical detail only.
- Project a heater quote with `coverageTroughs`, `kWhPerNight`, `runningCostCents`, `drinkableBeforePct`, `drinkableAfterPct`, `basis`, through `previewDetails` caps (`preview-details.ts:4-8,20-64`).
- Project a reserve draw quote with `volumeL` bounded by stock and `coverDaysBefore/After`; never accept an unbounded volume.
- Project freeze alerts with cause, threshold and enabling action; reuse `explainCode` and the alerts tab (`journal-panel.tsx:39,99-109`). Today `freezeRiskTonight` is a client-side read of `desks.infrastructure.winterisation` (`water-desk.tsx:419-425`), not a dedicated Elysia field.
- Add a water decision/death record with cause and protection so the recap can attribute; keep inside the 14-field cap (`records.ts:167,216-232`) or a typed view.
- Redaction: herd/water data are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45`.

## Accessibility

- Keyboard path: water card → trough list → heater dialog → confirm, with `useFocusTrap` (`use-focus-trap.ts:7-59`) restoring focus to the trough row. Add an unconditional Escape close (`action-dialog.tsx:262-271` handles only dirty forms).
- Frozen share is a number and a word (`60% drinkable · 40% frozen`), never only ice-blue; the bar has a text twin.
- °C, L, kWh and days use tabular figures (`water-desk.tsx:1172,1201,2450`); estimates are labelled.
- Reduced motion: the frozen-share bar snaps to its value and ice/wind effects are decorative; `global.css:216-236` disables keyframe classes.
- Plain words for drinkable share, reserve cover and thirst tier with first-use tooltips; add glossary entries (none today).
- 360 px: water card, trough list and heater dialog stack in one column with no horizontal overflow; Heat, Service and Rest controls are ≥44 px (current buttons 24–36 px, `button.tsx:21-31`).
- Axe: not run in this static pass. Check labelled trough pickers, disabled reasons in text, the bar's text equivalent and focus return.

## Player mental model and learnability

- **Prerequisites:** animals need liquid water, water freezes, and a heater or an open source solves it.
- **Likely misconception:** a trough means unlimited water. The frozen-share bar and paddock shading break it with a number and a rotation consequence.
- **First success:** installing a heater before a frost and seeing the drinkable share stay high in the morning.
- **Teaching order:** freeze forecast → frozen share → thirst tiers → heater → rotation, through one mild freeze.
- **Safe practice:** Practice mode with a starter herd; heater actions are previewed and a move can be reversed the same day.

## Usability risks

- **A frozen paddock allocated anyway** - prevention: refuse a paddock below the safe share with a written reason and list open paddocks; recovery: the herd can be moved from the map.
- **The freeze warning arrives after the loss** - prevention: alerts are raised on the forecast while an enabling action exists (`language.ts:214,944` are codes, not an alert card); recovery: the card keeps the action and the journal records the timeline.
- **Heater coverage overestimated** - prevention: coverage is per trough and shown on the row; recovery: Service and the coverage map reveal gaps.
- **Trust risk — a computed number never shown** - prevention: render the existing `frozenWaterFraction` with its update time and basis (`herd-plan.ts:1453,1466,1472`); recovery: the trough detail shows the inputs.
- **A trough action disabled with no visible reason** - prevention: greyed Heat/Service states its cause on the row; recovery: the row links to power or service.
- **Reserve litres read as days** - prevention: the field is in L with the cover-days equivalent beside it and restated in the preview; recovery: the receipt repeats both.

## Emotional experience and pacing

- **Before:** preparedness — a cold night is coming and there is time.
- **During:** urgency with a clear next step as ice forms.
- **After:** relief when the herd drinks, and an honest sting when a heater failed.
- **Peak and ending:** the first hard freeze survived with water open is the peak; the winter recap is the ending. Remove helplessness — a loss always names the missing action.

## Juice and feedback moments

- **Frozen-share bar rises** (level 1): the bar steps up with the share in words and the trough row re-sorts; reduced motion: value changes in place; sound: none.
- **Heater comes on** (level 2): the trough badge turns from `frozen` to `open` and the share settles; reduced motion: badge and final share; sound: soft hum, opt-in.
- **Herd drinks after a freeze** (level 3, earned): the thirst tier eases and the herd tile settles once; reduced motion: static tier; sound: gentle water sound, opt-in.
- **Frozen paddock refused** (level 1): the picker row nudges once and the reason expands; reduced motion: reason auto-expands and takes focus; sound: none.

## Open questions

- Should the player see a thaw-time estimate, and how uncertain is it?
- Is heater power cost best shown per night, per month, or both?
- Is a percent share clearer than litres available for a partly frozen trough?
- Can the already-computed frozen fraction be surfaced without changing engine scoring or benchmark parity?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name, an enabling tool string or a trough id.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The water card shows freeze forecast, drinkable share and reserve cover before the first thirsty day.
- [ ] A heater action shows coverage and kWh per night, previews drinkable share before → after and visibly changes the trough state.
- [ ] A paddock below the safe water share cannot be allocated without a stated reason.
- [ ] Thirst tiers and any freeze-driven death are named and attributed in the journal.
- [ ] Freeze warnings are raised on the forecast while an enabling action still exists.
- [ ] Trough, paddock and herd are pickers; no id is a label and no volume is entered without a unit and a maximum.
- [ ] The heater dialog repeats coverage, kWh/night and before → after share before it installs, and the receipt repeats them.
- [ ] A disabled trough action states its reason and links to the enabling action.
- [ ] At 360 px the water card and trough list have no horizontal overflow, controls are 44 px, and axe reports no serious/critical violations with the heater dialog open.
- [ ] A test names the behaviour: the rendered drinkable share matches the computed frozen fraction and a frozen paddock is refused with a reason.

## Core dependencies (out of scope)

- The freeze fraction, drinkable share, reserve quality, thirst tiers, heater effects and freeze mortality are engine calibration; the UI displays them (`src/_elysia/app/src/protocol.ts:3887`).
- The nightly herd pass owns water consumption, thirst and deaths; the UI previews and reports.
- Weather generation decides the freezing nights; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
