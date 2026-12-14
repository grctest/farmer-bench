# Hail swath - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/14-hail-swath-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine draws a seeded directional hail swath with per-field intensity, applies a field-specific damage factor, exposes `hailDamagePct`, a hail kill gate, a hail alert and a hail insurance claim cause, but the dashboard shows only an alert sentence: there is no swath map, no per-field damage card, no scouting or replant response tied to the number, and no harvest attribution.

## What the prompt asks for

- A hail threat panel before the storm: wind direction, the likely swath cone as a hatched "possible path", and the fields under it with exposure multipliers.
- A swath map overlay after the hail day: the landed stripe drawn across fields, each field labelled inside, edge or outside with its own intensity.
- Per-field damage cards: stand before and after, losses as plants and percent, intensity band, and the response verbs.
- Response verbs per field - scout, replant, file a claim - with seed, labour and deductible previewed.
- A claim dialog with the policy, deductible, attached field loss and an estimated payout until settled, then a receipt.
- A harvest summary that attributes hail loss field by field.
- A season recap that compares field placement across years.
- An empty state, crew-aware work orders for scouting and replanting, and an automation that flags struck fields but never files a claim alone.
- Accessibility: a text list equivalent for the map, intensity as icon plus word, tabular units, reduced motion, and plain copy for "swath", "intensity" and "exposure multiplier".
- Brief Manual forms and AI cockpit calls with the swath read, each field's factor and the response calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hail threat with wind direction and likely fields | no | partial | no | The swath is computed from the day's wind direction (`src/farmbench/engine/weather.ts:1550-1598`) but only the Manual `WeatherCard` shows a 7-day strip with wind speed, not direction (`src/_astro/src/components/play/weather-card.tsx:116-134`; `WeatherDayView` has no direction at `src/_elysia/app/src/protocol.ts:1152-1161`) |
| Swath map with inside/edge/outside per field | no | no | no | `hailSwathIntensity` returns 0 outside the band and a per-field value inside it (`weather.ts:1550-1598`); field `locationM` is projected (`src/farmbench/engine/observe-views.ts:3179-3185`) but no component draws geography |
| Per-field intensity and stand loss | partial | partial | partial | `hailDamagePct` is a stand observation (`src/farmbench/engine/observe.ts:1124`) and `hailReplantRecommended` is projected (`observe-views.ts:3292-3297`); no frontend file reads `hailDamagePct` |
| Hail event attributed to the storm day | partial | partial | partial | Alert `crop:hail:<field>` fires at 20% damage with the field id only (`src/farmbench/engine/observe-alerts.ts:1244-1250`); the swath geometry that caused it is never named |
| Response verbs: scout, replant, claim | partial | partial | no | Scout chore (`src/_astro/src/game/action-catalog.ts:116-123`), replant opens generic plant with `field_id` only (`src/_astro/src/components/game/field-stand-card.tsx:241-257`), claim lives in the finance desk wizard (`src/_astro/src/components/game/finance-desk.tsx:515`) with no link from the damage |
| Claim preview with deductible and estimate | partial | partial | no | Cause list includes Hail (`src/_astro/src/game/insurance-plan.ts:47-56`); the wizard shows policy and acreage but the payout is priced by the engine at submit (`src/_astro/src/components/game/insurance-claim-wizard.tsx:75-98`) |
| Harvest summary with hail attribution | partial | partial | no | Harvest lots carry stand values (`src/farmbench/engine/crop-completion-harvest.ts:1184-1188`); `FieldPerformanceCard` attributes only from record factors, not lot hail fields (`src/_astro/src/game/harvest-attribution.ts:174-311`) |
| Season recap of field placement | no | no | no | `buildSeasonRecap` has no weather section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No hail surface owns one |
| Crew-aware response orders | partial | partial | no | Work orders carry machine and operator bindings (`src/farmbench/tools/registry/field-work.ts:650-670`); no hail response reads them |
| Exposure multiplier disclosed | partial | partial | no | `hailRiskMultiplier` is part of the field microclimate profile (`src/farmbench/engine/weather.ts:700-770`) and appears as a raw scalar in the field desk's live list (`src/_astro/src/game/record-context.ts:37-63`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The swath has no visual identity.** The engine already resolves a banded footprint along the storm track with a 600 m default width (`src/farmbench/engine/weather.ts:1550-1598`), yet the player never sees a stripe, a field list or an inside/outside label; the only trace is a per-field percentage in an alert.
- **The damage number is invisible.** `hailDamagePct` reaches `context.fields` but no `src/_astro` file reads it; `FieldStandCard` renders emerged plants and crust loss only (`src/_astro/src/components/game/field-stand-card.tsx:207-236`).
- **No per-field differentiation is explained.** Exposure multipliers range roughly 0.75 to 1.45 by siting (`src/farmbench/engine/weather.ts:718-770`), which is the whole answer to "why was that field hit harder", and it is buried as one raw scalar.
- **Replant is a dead-end.** `Replant this field` opens the generic plant dialog with no seed, labour, window or expected-stand quote (`field-stand-card.tsx:241-257`).
- **The claim is disconnected.** The hail cause exists in the finance wizard but there is no path from a struck field to it, and no estimate-versus-receipt treatment.
- **No harvest reconciliation.** The loss visible in summer disappears at harvest because the attribution path does not read lot hail fields.
- **No placement lesson.** Nothing compares fields inside and outside the stripe across seasons.

## Proposed UX

- **Hail strip in the shared Weather strip** during a hail watch: a small wind arrow with `from SW, 18 mph`, the swath cone as a hatched `possible path` polygon, and a field list `North 40 - high exposure (x1.45)`, `Elm field - sheltered (x0.75)`, each with a text band. The cone is labelled `estimate`.
- **Swath overlay on the farm board** after the storm: the stripe drawn across the board's field tiles along the storm bearing, each tile shaded by its intensity and labelled `Elm field - heavy`, `North 40 - none`. A `List view` toggle gives the same rows as text for keyboard and screen-reader players.
- **Per-field damage card** in the journal and the Field desk: `Stand before 118,000 -> after 96,000 plants/ac`, `Loss 22,000 plants (19%)`, `Intensity: heavy`, then three verbs - `Scout (2 crew-hours)`, `Replant...`, `File a claim...` - with the numbers, not just the buttons.
- **Replant dialog** reuses the plant action, pre-fills field, crop and seed rate, and adds a three-line quote: seed units and cost, machine hours, crew hours, plus `Window: feasible` and `Expected stand after replant`. A `Keep the stand` button records the opposite decision.
- **Claim dialog** carries the policy, deductible, attached field loss, and `Estimated payout $X - until the insurer settles`; the receipt replaces the estimate with the settled number.
- **Harvest summary line** in `FieldPerformanceCard`: `Hail: 19% stand loss on Elm field (day 154) - about 14 bu/ac` with a link back to the event.
- **Recap section** `Where your fields stood`: one row per struck field with placement, multiplier and the settled outcome.
- **Empty state:** `No hail this season so far. The swath map shows where the next storm would track.`
- **Primary flow:** read the threat cone -> move what can be moved -> see the stripe land -> read each field's number -> scout the worst number -> replant or claim -> harvest and check the attributed line.

## Data and server needs

- Publish a `hailSwath` read on the field or weather view: per field `intensity`, `inside | edge | outside`, `hailRiskMultiplier` and the storm bearing; the engine values already exist in `hailSwathIntensity` / `hailDamageForField` (`src/farmbench/engine/weather.ts:1550-1611`).
- Project `hailDamagePct`, `hailReplantRecommended` and the event day into `WeatherView` or `CropDeskView` (`src/_elysia/app/src/protocol.ts:964-966`) so the card does not re-derive them.
- Carry `hailDamagePct` and the swath intensity from the harvest lot into the bounded crop desk projection; the record walk caps fields (`src/_elysia/app/src/sessions/records.ts:126-165`) so the generic record cannot be relied on.
- Add `windDirectionDeg` to `WeatherDayView` (`src/_elysia/app/src/protocol.ts:1152-1161`); today's weather already carries it (`src/farmbench/engine/observe-views.ts:1797`).
- Attach the estimated indemnity to the claim preview in `PreviewResult.details` so the estimate line is engine-priced, not client-guessed.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69`): the swath is a weather draw, not a seed, but the geometry should read as an engine value.

## Accessibility

- Keyboard path: Weather strip -> hail panel -> swath list -> damage card -> response verb; focus trapped in the response dialog and restored on close.
- The swath map has a text-list equivalent; intensity is icon plus word (`Heavy`), never colour alone.
- Losses use plants, percent and bushels with tabular figures and units; estimates are styled differently from settled values.
- Reduced motion: the swath draw appears complete and the damage numbers snap; no sweeping stripe.
- Plain copy for "swath", "intensity" and "exposure multiplier", each explained on first use; add them to the glossary (`src/_astro/src/game/glossary.ts` currently has neither).

## Player mental model and learnability

- **Prerequisites:** the student knows hail damages crops and that storms move with the wind.
- **Likely misconception:** that a storm over the region damages every field the same. The map exists to show that position inside the stripe is what matters, and that outside fields are genuinely at zero.
- **First success:** seeing two neighbouring fields with different damage and understanding why from the multiplier label.
- **Teaching order:** threat and wind -> swath drawn -> per-field intensity -> damage -> scout -> replant or claim -> settlement.
- **Safe practice:** practice mode with a drawn swath over a spare field, and a claim preview that can be cancelled before submission.

## Usability risks

- **A field is assumed damaged because the storm was nearby** - prevention: the card says `inside`, `edge` or `outside` explicitly; recovery: scouting confirms with a measured figure.
- **The claim payout is read as certain** - prevention: label it an estimate with the deductible; recovery: the settlement receipt replaces it.
- **Replant is chosen on the worst-looking field rather than the worst number** - prevention: the damage list sorts by loss; recovery: the replant preview shows the break-even.
- **Fields outside the swath are suspected of hidden damage** - prevention: show zero with the reason `outside the swath` and allow a scout to confirm; recovery: the scout report posts the measured stand.
- **Trust risk: the multiplier looks arbitrary** - prevention: the field card names the siting multiplier and its source band; recovery: the recap shows placement outcomes.

## Emotional experience and pacing

- **Before:** watchful - a storm is coming and the map says where it might go.
- **During:** a sharp, local hit as one field turns heavy while the next stays clear, then focused triage.
- **After:** control - each field got a decision and the total is explained.
- **Peak and ending:** the peak is the swath landing with its field-by-field reveal; the ending is the settlement. Remove helplessness: there is always a scout, a replant comparison or a claim.

## Juice and feedback moments

- **Swath lands on the map** (level 2): the stripe settles once across the field tiles and each tile takes its intensity; reduced motion: final tiles only; sound: one muffled hail burst, opt-in.
- **Per-field damage posts** (level 2): each card's loss number settles in loss order; reduced motion: all at once; sound: none.
- **Claim settles** (level 3, milestone): the payout ticket counts to the net and the deductible line dims; reduced motion: final ticket; sound: one quiet stamp, opt-in.
- **Scout confirms** (level 1): the measured figure replaces the estimate with a small text swap.

## Open questions

- Is the stripe map legible to a student who has never read a weather radar, or does the field list need to lead?
- Should the swath edge be a hard line or a gradient, given intensity is resolved per field?
- How much of the exposure multiplier should be visible at the start?
- Is a claim worth simulating in year one, or is it a year-two verb?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A hail day draws a directional swath from the wind, with each field marked inside, edge or outside.
- [ ] Each struck field shows its own intensity and stand loss, and fields outside the swath show none with the reason.
- [ ] The response verbs are available per field and the severity drives the recommendation.
- [ ] Claim payout is labelled an estimate until the settlement receipt appears.
- [ ] The harvest summary attributes hail loss field by field.

## Core dependencies (out of scope)

- Swath geometry, per-field intensity and the hail damage factor are engine computation; the UI displays them and never recomputes them.
- Whether field-specific hail is applied to stands and carried to harvest is engine behaviour; the UI reports the settled result.
- Insurance pricing and claim settlement are engine authority; the UI shows the estimate and then the receipt.
- Field locations and exposure multipliers are engine data; the UI may ask for them but cannot invent them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The swath has no visual identity.** The engine already resolves a banded footprint along the storm track with a 600 m default width (`src/farmbench/engine/weather.ts:1550-1598`), yet the player never sees a stripe, a field list or an inside/outside label; the only trace is a per-field percentage in an alert.
  - **The damage number is invisible.** `hailDamagePct` reaches `context.fields` but no `src/_astro` file reads it; `FieldStandCard` renders emerged plants and crust loss only (`src/_astro/src/components/game/field-stand-card.tsx:207-236`).
  - **No per-field differentiation is explained.** Exposure multipliers range roughly 0.75 to 1.45 by siting (`src/farmbench/engine/weather.ts:718-770`), which is the whole answer to "why was that field hit harder", and it is buried as one raw scalar.
  - **Replant is a dead-end.** `Replant this field` opens the generic plant dialog with no seed, labour, window or expected-stand quote (`field-stand-card.tsx:241-257`).
  - **The claim is disconnected.** The hail cause exists in the finance wizard but there is no path from a struck field to it, and no estimate-versus-receipt treatment.
  - **No harvest reconciliation.** The loss visible in summer disappears at harvest because the attribution path does not read lot hail fields.
  - **No placement lesson.** Nothing compares fields inside and outside the stripe across seasons.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
