# Night asset effects - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/15-night-asset-effects-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a strong honesty core. The Equipment desk renders automation assets with condition, rule binding, service state, cost and a "ran / did not run · reason" line (`src/_astro/src/components/game/equipment-desk.tsx:2340-2449`), the Nightly farm log classifies notices into delivered / no-op / no power / notice (`src/_astro/src/game/automation-plan.ts:322-421`, `equipment-desk.tsx:2585-2647`), and the Day recap states plainly "Wear is charged once per night only when an asset did work; no condition history is projected" (`src/_astro/src/components/game/day-recap-dialog.tsx:134-137`). Power gating is visible farm-wide as "Automation paused by power" (`src/_astro/src/components/game/power-panel.tsx:243-260`). What is absent is the once-per-night effect/wear *receipt*: no effect count, no wear percentage, no per-night history, no per-asset power toggle, and the "asset card power badge" the prompt names is really a rated kW badge plus a farm-level seam.

## What the prompt asks for

- Asset profile, effect, power status, service state and condition visible before night.
- An unpowered asset applies no night effect.
- A lapsed asset is ineligible until serviced.
- Each night applies the asset's effect exactly once.
- Use charges wear once per night, not per call or log line.
- Cutting power or lapsing service shows "did not run", not a silent skip.
- An Asset rack with power badge, service badge, condition bar and night profile.
- Night brief entries naming the effect and wear ("watered 12 beds - wear 2%").
- A skipped entry ("Barn fan - no power - no effect, no wear") and a wear history per night.
- Service with cost and first eligible night; power as a labelled toggle with consequence.
- No raw asset id, profile key or JSON on a player surface.
- Condition as a percentage with a unit and tabular figures; keyboard rack and 360 px layout.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Asset rack with cards | yes | partial | no | `equipment-desk.tsx:2181-2449`; `automation-plan.ts:424-491` |
| Condition bar with percentage | yes | yes | no | `MetricGauge`, `equipment-desk.tsx:2379-2390` |
| Service state and cost | yes | yes | no | "Service due"/"Worn out" badge + cost button, `:2373-2377`, `:2416-2430` |
| Rule binding and plain profile | yes | yes | no | Rule badge + `ruleSummary`, `:2358-2369`; `automation-plan.ts:708-733` |
| Rated power (kW) shown | yes | yes | no | "N kW" badge, `equipment-desk.tsx:2370-2372` |
| Farm-level power state | yes | yes | no | "Automation paused by power", `power-panel.tsx:243-260` |
| Per-asset power on/off toggle | no | no | no | No per-asset toggle; only farm-wide refuel/outage verbs, `:264-280` |
| Last-run applied / reason | yes | yes | no | "ran / did not run · reason", `equipment-desk.tsx:2404-2409` |
| Night brief with effect and wear | no | no | no | "ran/did not run" only, `day-recap-dialog.tsx:110-129` |
| Once-per-night wear honesty | partial | partial | no | Explicit note, `day-recap-dialog.tsx:134-137`; no wear number |
| Wear history per night | no | no | no | "no condition history is projected", `:134-137` |
| No-op / power / delivered classification | yes | yes | no | `automation-plan.ts:336-374`, log badges `equipment-desk.tsx:2609-2623` |
| Service cost preview and eligibility | partial | partial | no | Cost shown, no "first eligible night" on the card, `:2416-2430` |
| No raw ids or codes | no | no | no | `assetId` monospace `:2352-2357`; `entry.code` `:2621-2623` |

## Gaps

- **No effect or wear numbers in the Night brief.** `AutomationLastNight` renders only "ran / did not run" plus a reason (`day-recap-dialog.tsx:118-129`). The prompt's "watered 12 beds - wear 2%" has no data seam: `AutomationNightExecution` carries `ruleId`, `kind`, `applied` and `reason` only (`automation-plan.ts:444-450`).
- **Wear honesty without a wear value.** The card's condition gauge (`equipment-desk.tsx:2379-2390`) is a current percentage; the recap says wear is charged once (`:134-137`) but never shows the charge for that night, so a double-charge suspicion cannot be checked by the player.
- **No condition/wear history.** The recap explicitly says none is projected (`day-recap-dialog.tsx:134-137`). The "Condition detail: wear history per night" panel the prompt asks for does not exist.
- **Power is not per asset.** `AutomationAssetCard` has `powerKw` but no on/off state (`automation-plan.ts:424-442`); power is a farm utility seam with refuel/outage actions (`power-panel.tsx:264-280`). A player cannot "cut power to the barn fan" and see the effect stop on that card.
- **"Did not run" is on the last-run line, not a badge.** The asset card uses a destructive badge only for "Service due"/"Worn out" (`equipment-desk.tsx:2373-2377`); a skipped asset still looks healthy except for small text at `:2404-2409`.
- **No first-eligible-night copy.** Service shows its cost (`equipment-desk.tsx:2427-2430`) and `serviceDueDay` appears as "Service by day N" (`:2410-2412`), but not "eligible tonight after servicing".
- **Raw codes and ids remain.** `assetId` is monospace on the card (`equipment-desk.tsx:2352-2357`) and the nightly log prints `entry.code` (`:2621-2623`); both conflict with the "plain name, ids in disclosure" rule.
- **Notice categories are mixed.** `AUTOMATION_NOTICE_CODE` includes power and generator codes alongside automation codes (`automation-plan.ts:366-367`), so a power notice can appear in the automation log with a "Notice" chip rather than a clear "No power" one (though `AUTOMATION_POWER_CODES` at `:347-352` covers several).

## Proposed UX

- **Asset card, completed.** Keep the condition gauge, rule summary and service badge (`equipment-desk.tsx:2340-2449`) and add a power badge with its own word and reason ("Powered" / "No power - grid down"), a service badge ("Service due in 2 nights"), and a distinct "Did not run" badge when `lastRunApplied === false`. Name the asset by its label; move the id into a details disclosure.
- **Per-asset power control.** Where the engine supports it, add a labelled "Power off/on" toggle on the card with the consequence "effect stops tonight - no wear" or "effect resumes tonight". Where power is farm-wide, link to the Power panel (`power-panel.tsx:130-286`) and say "farm utility - change it there" rather than pretending the asset is self-sufficient.
- **Night brief receipt line.** Extend `AutomationLastNight` (`day-recap-dialog.tsx:92-140`) to use engine-published effect and wear numbers: "Irrigation controller - powered, serviced - watered 12 beds - wear 2% - condition 74%". A skipped line reads "Barn fan - no power - no effect, no wear". These stay as text lines in the brief, not toasts.
- **Wear history.** Add a per-asset "Wear by night" disclosure with one line per night. If the engine does not publish it, keep the current honest note (`day-recap-dialog.tsx:134-137`) and say "history not published" on the card.
- **Service with consequence.** Previews its cost and the first eligible night; the receipt on the card settles cost, crew hours used and the night it first runs. The existing Service button (`equipment-desk.tsx:2416-2430`) is the entry point.
- **Mode variants.** Manual keeps the automation asset form for servicing/power; the AI cockpit shows each asset's eligibility, effect and single wear charge beside the pass log. No new desk.

## Data and server needs

- Extend `AutomationNightExecution` (`automation-plan.ts:444-450`) with bounded effect details and a wear charge from the engine's night receipt, so the brief can name an effect and a percentage without recomputing anything.
- Publish a per-asset power state (not just rated kW) on `AutomationAssetCard` (`automation-plan.ts:424-442`), or state explicitly that power is farm-wide and the card should link to the Power seam.
- Publish a bounded wear history per asset (night, charge, condition after) or keep the explicit "not published" copy.
- Translate `entry.code` and `assetId` into plain labels with a details disclosure; keep raw codes as operator diagnostics.
- Redaction: engine notice codes and profile keys belong in the disclosure; player copy uses the asset's name and plain effect words.

## Accessibility

- Power and service are icon plus text, never colour alone; condition is a bar plus a percentage with tabular figures and units ("2%").
- The rack is a list of cards: Tab moves between them, Enter opens a card, Service and Power are reachable in order, Escape closes and returns focus to the same card.
- Reduced motion: condition updates instantly; no spinning machinery. Sound is opt-in: a soft hum when an asset runs and a quiet clunk when it is skipped.
- At 360 px the condition bar, badges and last-night line stack under the asset name with no horizontal overflow, and the power toggle and Service button meet 44 px targets. Axe must be clean with a card open.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need power and maintenance.
- **Likely misconception:** "Bought automation runs forever for free." The service badge, condition gauge and "did not run" line correct it; today "did not run" is small text rather than a badge.
- **First success:** a powered, serviced asset doing its job and showing one wear line. The wear line is currently missing, so the loop cannot close.
- **Teaching order:** asset card -> power -> service -> night effect -> wear -> skip states.
- **Safe practice:** Practice mode; power can be toggled and service is receipted.

## Usability risks

- **An unpowered asset still runs** - prevention: the power gate is enforced and the brief says "did not run"; recovery: the power badge and toggle/link. The current log's `AUTOMATION_POWER_CODES` classification (`:347-352`) is a partial guard.
- **Wear is charged twice** - prevention: one charge per night and one log line; recovery: the condition history sums to one line per night. Today there is no history to check.
- **A lapsed asset looks fine** - prevention: the service badge counts down; recovery: service is one click away via the existing button.
- **Trust risk - the card's condition disagrees with the log** - prevention: both come from the engine's asset state; recovery: "Report a mismatch" keeps the night and asset id.
- **An asset is disabled with no visible reason** - prevention: "no power" and "service due" are separate badges with their own words and fixes on the card; recovery: the badge links to the utility or Service.
- **A missing condition reads as 100%** - prevention: "not available", not a full bar; recovery: the history lists known nights. `AutomationAssetCard` requires `conditionPct` to render at all (`automation-plan.ts:514-520`), so a missing condition drops the card entirely.

## Emotional experience and pacing

- **Before:** stewardship - the farm's helpers need care.
- **During:** simple maintenance decisions with clear costs; the Service button already shows cost.
- **After:** quiet satisfaction when every asset ran and none was overcharged. Currently the player must trust the "charged once" sentence without seeing the charge.
- **Peak and ending:** the peak is the first full night of automation; the ending is a healthy rack. Remove the feeling that automation is a black box or a trap.
- The explicit once-per-night note is a good trust artifact; pairing it with a number would make it a satisfying receipt.

## Juice and feedback moments

- **Asset runs** (level 2): the effect line lands in the Night brief and the condition bar drops one notch; reduced motion: static line and bar; sound: a soft mechanical hum, opt-in.
- **Service restored** (level 2): the service badge resets and the asset glows once; reduced motion: static badge; sound: a short wrench-and-chime, opt-in.
- **All assets healthy** (level 3): the rack settles with every badge green and the night summary closes; reduced motion: static rack; sound: a warm maintenance motif, opt-in.
- Skips and no-power states get no celebration; outcome lines are level 1.

## Open questions

- Should wear be visible per night or only as total condition? The engine currently publishes no history (`day-recap-dialog.tsx:134-137`).
- Is power a farm-wide switch or per asset, and how should the player learn the difference? The UI currently treats it as farm-wide.
- Should a skipped night auto-notify, or is the Night brief enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unpowered asset applies no night effect and the brief says "did not run".
- [ ] An unserviced asset is ineligible until serviced.
- [ ] Each asset applies its effect exactly once per night, with a number when published.
- [ ] Wear is charged exactly once per night and the history shows one line per night when published.
- [ ] Power status, service state and the single wear charge are inspectable each night.
- [ ] No raw asset id, profile key, notice code or JSON appears on a player surface; ids live in a disclosure.
- [ ] Condition is a percentage with a unit and text value; power and service each have their own word and reason.
- [ ] Service previews cost and first eligible night, and the Night brief line is the receipt for effect and wear.
- [ ] A test names the once-per-night rule: one night produces one effect and one wear line, and a repeated log read does not charge again.
- [ ] At 360 px the rack has no horizontal overflow and controls meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns asset profiles, the power and service gates, and the once-per-night effect and wear (`src/farmbench/engine` automation modules); the UI displays them.
- Farm utilities determine power availability (`power-panel.tsx:130-286`); the asset card reflects the utility state.
- Crew hours for service come from the labour systems; the receipt reports the settlement.
- Effect magnitudes, wear charges and per-night history are not currently in `AutomationNightExecution` (`automation-plan.ts:444-450`); publishing them is a server/engine seam, not a client invention.
