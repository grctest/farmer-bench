# Ventilation controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-04-ventilation-controller.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the ventilation controller is a real asset (1,800,000¢ capital, 120,000¢ annual maintenance, 4 kW, 0.75 h saved, 0.25 h kept, 40-head gate, `frost_heater` rule) and its condition, power, rule state, service and sell verbs appear on the Equipment automation card with a nightly log; but there is no barn climate widget, no frost-tonight chip tied to it, no herd-health chip beside the machine, and the only honest effect sentence is the engine's generic "held confinement health steady", which never mentions frost even though the rule summary promises frost protection.

## What the prompt asks for

- Barn climate visible in one place: temperature, humidity, heat index and the frost forecast.
- The controller's effect shown as herd-health support on frost nights, not as a mystery buff.
- Power dependence taught: 4 kW, and a grid outage without backup means no climate control.
- Upkeep taught: condition wear, 120,000¢ service, a 10% service-due alert.
- The `frost_heater` rule bound explicitly and its unbound state shown.
- Buy, bind, service, sell and status verbs; a Barn climate widget, a frost-night alert and a herd-health chip.
- A purchase dialog with capital, 4 kW against supply, the 40-head check, and what the support does and does not cover.
- A 40+ head minimum, the asset cap, and labour saved/remaining in the crew panel.
- Nightly ran / not run with the health effect and the miss reason.
- Persistent warnings: heat or frost incoming, no power, worn out, rule unbound, no barn assigned.
- An empty state naming cost and head requirement.
- Receipts for Buy and Service, and the deal visible before commitment ("capital X¢ + 4 kW of Y kW supply - supports herd health on frost nights when bound and powered").

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Controller card: condition + 10% marker, 4 kW, rule chip, target, last run | partial | partial | no | asset card `equipment-desk.tsx:2175-2272`; gauge `:2204-2215`; power badge `:2195-2197`; target id `:2219` |
| `frost_heater` rule bound/unbound in player words | partial | partial | no | raw kind badge `equipment-desk.tsx:2183-2186`; summary `automation-plan.ts:712-714`; bind `equipment-desk.tsx:2105-2130` |
| Barn climate widget (°C, humidity, heat index, frost tonight) | no | no | no | no barn climate anywhere; only weather strip `weather-strip.tsx:66-160` and herd THI `animals-desk.tsx:1657-1680` |
| Frost-tonight chip and alert | no | no | no | frost exists only for nursery `nursery-card.tsx:192-213`, perennials `perennial-desk.tsx:233,262`, field microclimate `field-desk.tsx:1289-1290` |
| Herd-health chip beside the controller | no | no | no | herd health is a row hint `animals-desk.tsx:250-254`, `:2055-2085`; no link to the asset |
| Health support shown as what it is, not a mystery buff | partial | partial | no | engine message `automation-effects.ts:394-397`; no on-screen explanation |
| 4 kW against supply | partial | partial | no | badge `equipment-desk.tsx:2195-2197`; fleet load `:2143-2153`; `power-panel.tsx:182-247` |
| Condition wear and 120,000¢ service | partial | partial | no | gauge + Service `equipment-desk.tsx:2198-2215`, `:2241-2255`; prorated fee `automation-assets.ts:533-590` |
| Nightly ran / not run with health effect and reason | partial | partial | partial | notices `automation-plan.ts:374-418`; day recap `day-recap-dialog.tsx:91-140` |
| No-op or capped herd reported honestly | no | no | no | capped herd returns no notes `automation-effects.ts:386-388`; raw reason `automation.ts:761-766` |
| Labour saved / still required in the crew panel | partial | partial | no | automation header `equipment-desk.tsx:2154-2159`; crew panel has no such line |
| 40-head gate and cap visible before buying | no | no | no | refusal data only `operations.ts:700-730`; cap `equipment-desk.tsx:2136-2141` |
| Buy verb with preview and confirmation | no | partial | no | no catalog entry; tool index over `buy_automation` `operations.ts:674-735` |
| Manual ventilation adjustment | no | no | no | no ventilation verb in `action-catalog.ts`; only the housing action `:642-648` |
| Empty state with cost and head requirement | no | no | no | generic text `equipment-desk.tsx:2009-2012` |
| AI controller setup and frost response | no | no | no | trace names tools only `decision-trace-panel.tsx:70-90,135` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- There is no barn climate surface. The weather strip shows regime, heat-dome arming and heat-spike probability (`weather-strip.tsx:66-160`), and the herd shows THI, wind chill and heat/cold danger in the Grazing panel (`animals-desk.tsx:1657-1680`), but no screen shows a barn's temperature, humidity or heat index, and no frost-tonight chip exists outside the nursery, perennials and field microclimate.
- The frost framing is not matched by the effect. The rule summary says "Turns on frost protection for the bound site when a frost is forecast" (`automation-plan.ts:712-714`), while the asset effect gives +0.5 health to any confined herd with health below 100 whenever it executes (`automation-effects.js:368-401`) and never reads frost. The UI repeats the frost promise without showing what actually ran.
- The effect message is vague: "Ventilation controller held confinement health steady" (`automation-effects.ts:396`) says nothing about which herd, what changed, or by how much.
- No herd-health chip is tied to the controller: health is a text hint in the herd row (`animals-desk.tsx:250-254`, `:2055-2085`) and a THI row in Grazing, with no meter and no link to the machine that supports it.
- A capped herd is a silent no-op: when health is already 100 the effect returns no notes (`automation-effects.ts:386-388`), `didWork` is false (`automation.ts:188-226`), and the execution still records `asset_executed:ventilation_controller` (`automation.ts:761-766`), which the day recap prints verbatim (`day-recap-dialog.tsx:127-130`).
- The rule is a raw id on the card (`equipment-desk.tsx:2183-2186`); the plain summary is only in the rule catalogue (`:2332-2334`).
- No buy entry exists in the catalog (`action-catalog.ts`), so the 40-head gate, cap and 4 kW load appear only after a refusal (`operations.ts:700-730`); nothing previews the health support.
- No manual ventilation action exists to supplement or fall back on: `action-catalog.ts` has no ventilation verb, and the housing action only builds housing (`:642-648`).
- Labour split is buried in the automation header (`equipment-desk.tsx:2154-2159`), not the crew panel.
- No empty state, tutorial beat or suggestion mentions ventilation, heat or frost protection (`tutorial.ts`, `hints.ts`, `suggestions.ts` have none).
- The 120,000¢ annual maintenance never appears on the card; only the prorated repair does (`equipment-desk.tsx:2251-2255`).
- The power card does not attribute the 4 kW to the controller (`power-panel.tsx:182-247`).

## Proposed UX

- **Controller card**: "Ventilation controller · barn B-1 · herd H-2", a 4 kW chip against backup, a condition gauge with the 10% marker, a rule chip "Frost protection · bound" or "No rule - idle", and "Last night: ran · herd health +0.5" or "did not run - no power".
- **Barn climate widget** beside it: a compact three-row strip - barn temperature, humidity, heat index - each with a unit and an explicit "not available" when unpublished, plus a frost-tonight chip sourced from the forecast with its confidence. No invented barn sensor: if the engine only has outdoor weather, the widget says "outdoor" and never claims a barn reading.
- **Herd chip** on the herd card and the widget: "Health supported by ventilation" / "Controller idle - no rule" / "No power - protection stopped", with the actual health meter and a link to the herd.
- **Effect honesty block**: "What it does: supports health up to 100 for confined herds while the rule is bound and the controller is powered and serviced. What it does not do: treat illness or apply on frost nights only - the support runs each night the rule executes." The exact sentence waits on an engine-authored effect string.
- **Buy dialog**: capital, 4 kW against current supply, live 40-head check, cap, and the effect block. Receipt: cash settled once, the rule prompt and the next night it can run.
- **Bind picker**: barn/herd by name, "Frost protection" as the player label, one-sentence explanation, defaulted to the single asset.
- **Empty state**: "No ventilation controller. Barns get too hot or too cold without one; it costs 1,800,000¢ and needs 40+ head."
- **Warning stack** that persists: heat or frost incoming, no power, worn out, rule unbound, no barn assigned - each with a verb.

## Data and server needs

- Publish a barn climate projection (temperature, humidity, heat index) or explicitly state that only outdoor weather exists; nothing in `protocol.ts` or `observe-views.ts` currently carries a barn climate.
- Publish frost-tonight as a forecast field usable outside nursery/perennial contexts.
- Have the ventilation effect emit a structured notice with herd id, health before/after and a no-op code when capped.
- Fix or publish the last-run join (`observe-views.ts:2748-2751` vs `automation.ts:743`).
- Publish the rule's actual trigger semantics so the UI can honestly describe frost versus nightly behaviour, and reconcile the rule summary (`automation-plan.ts:712-714`) with the effect.
- Add `buy_automation` and richer `set_automation` catalog actions with `assetKind`, `assetId`, `herdId` and `ruleType` pickers, and expose the scale gate and cap as current state.
- Resolve `linkedId` to a barn/herd name (`equipment-desk.tsx:2219`).
- Surface the automation labour split where the crew panel reads labour.

## Accessibility

- Keyboard path: Office -> Equipment -> Automation -> card -> Bind/Service/Sell; the dialog traps focus and restores it (`action-dialog.tsx:217-230`).
- Temperature, humidity and status use text + icon, not colour alone; THI already carries a tone plus a number (`animals-desk.tsx:1657-1662`).
- °C, %, kW and h/day need tabular figures with units; the card mixes `money()` with bare kW and h/day (`equipment-desk.tsx:2253`, `:2196`, `:2223`).
- The frost chip must be in the widget's accessible name and not rely on an emoji alone.
- Reduced motion: no fan animation; values settle instantly.
- At 360 px the climate rows stack in one column; the card already wraps (`:2180`, `:2240`), the rule row does not (`:2374-2400`).
- Axe: a disabled 4 kW purchase must carry its reason; the climate widget's "not available" must be announced, not skipped.

## Player mental model and learnability

- **Prerequisites:** barns get hot and cold, animals suffer from both, fans need power.
- **Likely misconception:** the controller is a magic comfort buff. It only helps while the rule is bound, the asset is powered and serviced, and the herd is confined - the card must show all four states.
- **First success:** bind the rule, survive a frost night and watch the herd health hold.
- **Teaching order:** read the climate widget -> buy and bind -> the nightly effect -> power, condition and service.
- **Safe practice:** it unlocks after a heat or frost event, with manual care still available.

## Usability risks

- **Believing the herd is protected while the controller is idle** - prevention: the rule chip and power state sit beside the health effect; recovery: the nightly log says exactly why it missed.
- **Ignoring an incoming frost** - prevention: the frost-tonight chip and alert; recovery: manual care plus a bind or service fix.
- **Overlooking service** - prevention: the 10% marker and service alert; recovery: one-click service.
- **Misreading the health change as a promise** - prevention: "+0.5 support, up to 100" as an estimate; recovery: the herd chip shows the actual meter.
- **A disabled Buy with no visible reason** - prevention: "Needs 40 head - you have 26" in the dialog; recovery: the reason links to the barn or asset list.
- **A missing health reading dressed as a gain** - prevention: "health not available", never +0.5; recovery: the chip links to the live meter.
- **A rule dialog that traps the player** - prevention: Escape closes with a discard guard and focus returns (`action-dialog.tsx:217-230`); recovery: Bind rule reopens with the barn preselected.

## Emotional experience and pacing

- **Before:** worry - a cold snap is coming and the barn is exposed.
- **During:** reassurance as the widget and controller stay green through the night.
- **After:** relief that the herd came through, or a clear explanation if it did not.
- **Peak and ending:** the frost-night survival line is the peak; the morning herd-health check is the ending. Remove anxiety about invisible work.

## Juice and feedback moments

- **Frost-night run** (level 2): the climate widget settles and the herd meter ticks with a "health supported" line; reduced motion: instant values; sound: none.
- **Rule binding** (level 1): the rule chip locks onto the card; reduced motion: instant; sound: none.
- **Heat or frost alert** (level 1): the alert appears with the forecast and a next action; reduced motion: same; sound: none.

## Open questions

- Does the climate widget teach humidity and heat index, or is one number enough?
- Do students understand "health support" as different from treatment?
- Should a missed frost night ever cost an animal, or only health points?

## Acceptance criteria

- [ ] A student can buy, bind and service the controller without reading JSON or a tool name.
- [ ] Purchase and service show a preview and a confirmation.
- [ ] Frost-night outcomes appear in the log and the inbox.
- [ ] The rule-bound state is visible, and an unbound controller is shown as doing nothing.
- [ ] Power loss stops it and names the next action.
- [ ] Condition decay and the service alert are visible.
- [ ] The 40-head minimum and cap are visible before the buy attempt.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The card shows the bound barn and herd, the rule in player words, the 4 kW load and the condition with the 10% marker.
- [ ] Buy and Service preview the cash line, the power change and the exact effect before confirmation, and the receipt settles each once.
- [ ] An unbound, unpowered or worn controller reads as idle with the reason, and the log never claims a health gain that was not applied.
- [ ] The climate widget reads temperature, humidity and heat index with units, and a missing reading says "not available", not 0.
- [ ] At 360 px the widget and dialogs do not overflow horizontally, and axe is clean with the rule picker open.

## Core dependencies (out of scope)

- The +0.5 health effect, condition decay and power gating are engine rules.
- Barn temperature, humidity and frost come from the weather system.
- Herd health and welfare are livestock engine state.
- Power and generator behaviour come from the power system.
- Whether `frost_heater` is frost-triggered at all is an engine question the UI copy must not pre-empt.
