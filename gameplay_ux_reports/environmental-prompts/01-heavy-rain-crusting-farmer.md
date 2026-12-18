# Heavy-rain crusting and the replant decision - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/01-heavy-rain-crusting-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk's Stand & replant card already shows emerged plants against the target gauge, a plain "Emerged 18,400 of 26,000 target (71%)" sentence, the crust-loss percentage and the engine's replant badge (`src/_astro/src/components/game/field-stand-card.tsx:440-542`), and the Field conditions card carries realized 24 h/48 h rain, soil temperature and trafficability with its reason when blocked (`src/_astro/src/game/crop-plan.ts:78-133`; `src/farmbench/engine/observe-views.ts:3536,3629-3630`). The engine owns most of the missing truth - the 48 h crust rain, the replant floor, feasibility and a `replantEconomics` quote (`src/farmbench/engine/phenology.ts:260-265`; `src/farmbench/engine/timing-curves.ts:484-542,891-951`; `src/farmbench/tools/registry-work-order-planting.ts:855-884`) - but the Guided card never attributes the loss to a rain day, never draws the trigger line with its reason, offers no Keep, and its Replant button opens a plant form that cannot finish a replant because the form never sends the `replant` argument the engine requires.

## What the prompt asks for

- A field-card rain block before planting: recent rain, a 7-day band, last significant rain, soil temperature and trafficability with its reason.
- A crust event after a post-planting heavy-rain day: severity, emerged stand before/after, the loss in plants and percent, and Keep versus Replant with both costs.
- A population meter against the target with the replant trigger line marked and the reason it fired or did not.
- A replant dialog that previews second seed, machine and crew hours, the new window and the expected stand, then ends on a receipt; Keep gets a receipt too.
- Harvest reconciliation: final population feeds yield and the crust-attributed loss is carried into the harvest summary.
- A season recap that says whether avoiding, keeping or replanting paid.
- Crew and queue truth for the replant work order, and an empty state for a season with no crust events.
- Brief Manual forms and AI-cockpit calls with their deltas and rejected codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rain, soil temperature, trafficability before planting | partial | partial | partial | `src/_astro/src/game/crop-plan.ts:78-90` shows 24 h/48 h rain only when 24 h > 0, no 7-day band or last significant rain; `:101-111` trafficability reason; `:123-133` soil temp. `src/_astro/src/game/season-plan.ts:136-152` a flat 10 °C gauge, `:196-223` traffic and soil-temp warnings. `src/farmbench/tools/registry/observability.ts:498,590,639` field status. The 7-day outlook is farm-level only (`src/_astro/src/components/game/farm-summary.tsx:365`; `src/_astro/src/components/game/weather-strip.tsx:172-184`). The cockpit is a run log (`src/_astro/src/components/ai/live-output.tsx:71-84`). |
| Crust loss visible after rain | partial | partial | partial | `src/_astro/src/components/game/field-stand-card.tsx:483-501` shows one percentage; `src/_astro/src/game/crop-plan.ts:92-99` a chip. `src/farmbench/engine/observe-views.ts:3832-3840` projects loss, emerged and the flag but omits `crustRain48hMm`, so no rain day, severity band, before/after or plants lost. `src/farmbench/tools/registry/observability.ts:677` reports 0 when absent. |
| Population vs target with trigger line | partial | partial | partial | Gauge with target `src/_astro/src/components/game/field-stand-card.tsx:504-523`; `MetricGauge` supports min/target markers only (`src/_astro/src/components/common/game-ui.tsx:138-207`). The floor `src/farmbench/engine/timing-curves.ts:484-542` is never projected; `src/farmbench/tools/registry/observability.ts:679-683` publishes the target only. |
| Trigger reason (fired or not) | no | partial | partial | Badge and sentence `src/_astro/src/components/game/field-stand-card.tsx:465-469,537-539`. `get_replant_advice` returns target source, crust loss and feasibility (`src/farmbench/tools/registry/observability.ts:2782-2810`) but has no curated chore (`src/_astro/src/game/action-catalog.ts:157-281` defines the crop actions; the tool only appears through the specialist fallback `:2693-2716`). The alert names the tool, not the reason (`src/farmbench/engine/observe-alerts.ts:1301`). |
| Replant cost and window preview | partial | partial | partial | Replant opens `plant` with `field_id` only (`src/_astro/src/components/game/field-stand-card.tsx:597-613`). The engine requires `replant` (`src/farmbench/tools/registry-work-order-planting.ts:841-885`) but the Guided form never offers it (`src/_astro/src/game/action-fields.ts:315-323`). The per-acre quote surfaces only as a generic ticket because `previewDetails` flattens `replant.*` (`src/_elysia/app/src/sessions/preview-details.ts:20-63`) and `settlementPreview` keeps its cents keys (`src/_astro/src/game/settlement-preview.ts:143-163`). No window date, expected stand or labour line; `seed_units` is unitless and unbounded (`src/_astro/src/game/action-fields.ts:541`). The AI can send `replant`: the `plant_field` provider schema lists it (`.tools.plant_field` in `src/farmbench/tools/input-schema-fallbacks.json`, checked with jq). |
| Keep the stand | no | no | no | No control and no decision record; `terminate_crop` is the only early stand-ending action (`src/_astro/src/game/action-catalog.ts:273-281`). |
| Harvest reconciliation | no | no | no | The lot's `harvestReport` carries crust fields (`src/farmbench/engine/crop-completion-harvest.ts:1552-1560`; copied at `src/farmbench/engine/harvest.ts:962-965`), but the bounded harvest summary omits them (`src/farmbench/engine/harvest-summary.ts:23-39`; exposed only at `src/farmbench/tools/registry/harvest-logistics.ts:111-131`). The Field performance card reads lots (`src/_astro/src/components/game/crop-desk.tsx:1383-1402`), yet the crust values sit in a nested `harvestReport` child record that is not field-linked and is truncated at 14 fields (`src/_elysia/app/src/sessions/records.ts:167,216-232,292-297`). The harvest explain names stand quality, not crust (`src/farmbench/engine/observe-views.ts:3154-3158`). |
| Season recap avoid/keep/replant lesson | no | no | no | The recap has journal category counts and weather rows only (`src/_astro/src/game/season-recap.ts:119-124,328-439`); no stand-decision data exists to compare. |
| Crew and queue for the replant | partial | partial | partial | Plant binds `machine_id` and `operator` (`src/_astro/src/game/action-catalog.ts:157-167`); operators are grouped with disabled reasons (`src/_astro/src/game/entity-options.ts:34-139`), machines are a flat list (`:183`). No crew, hours or waiting line on the stand card or in the quote. |
| Empty state | no | n/a | n/a | The stand card says "No crop stand reported yet." (`src/_astro/src/components/game/field-stand-card.tsx:445-448`), not the no-crust-event state. |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The crust event has no identity.** Only a cumulative percentage survives to the UI; the rain total, event day, loss count and prior stand stay unprojected (`src/farmbench/engine/phenology.ts:260-265`; `src/farmbench/engine/agronomy.ts:1960-1995`; `src/farmbench/engine/crop-operations.ts:265-293`; `src/farmbench/engine/observe-views.ts:3828-3907`). The previous report's "no rain day" gap still holds.
- **The trigger is a badge, not a comparison.** No threshold, target source, deadline or feasibility on the card; `replantRecommended` is written true-only and never cleared (`src/farmbench/engine/agronomy.ts:1972`), ignores current-day feasibility (`src/farmbench/engine/crop-zones.ts:1889-1898`), and an absent flag is printed as "no replant call" (`src/_astro/src/components/game/field-stand-card.tsx:537-539`). The canola-specific alert still owns the floor and deadline copy (`src/farmbench/engine/observe-alerts.ts:1514-1548`); a generic crust alert now fires for any crop at 10% (`:1305-1313`), so the previous report's "only canola" claim no longer holds for the generic notice.
- **Replant is a dead end.** The button renders on every row (`src/_astro/src/components/game/field-stand-card.tsx:597-613`); with a failed or recommended stand the commit path returns `REPLANT_REQUIRED` unless `replant: true` is sent (`src/farmbench/tools/registry-work-order-planting.ts:855-884`), and with a healthy stand it returns `FIELD_OCCUPIED` (`:848-853`). The engine test expects the explicit flag (`tests/unit/engine/finaleng-failed-stand-replant.test.ts:12-83`). The form has no such control (`src/_astro/src/game/action-fields.ts:315-323`), the traffic warning says only "wait for drier conditions" with no next dry day or plan-the-replant path (`src/_astro/src/game/season-plan.ts:210-212`), and the receipt is the generic tool receipt, not the seed/labour/fuel/window/expected-stand receipt the prompt asks for (`src/_astro/src/components/game/action-dialog.tsx:1043-1095`).
- **No Keep and no decision record.** Nothing remembers avoid, keep or replant, so the recap cannot compare and the loss is only a number that disappears at harvest (`src/_astro/src/game/action-catalog.ts:273-281`).
- **The harvest story is severed.** Generic loss attribution exists (`src/_astro/src/game/harvest-attribution.ts:239-289`), but crust cannot reach it: the values are nested, capped and not linked to the field (see the table). The previous report's H-2 holds, with one correction: the lost stand does reach yield through `cumulativeQuality` (`src/farmbench/engine/agronomy.ts:1850-1853`; `src/farmbench/engine/crop-completion-harvest.ts:676-679`), not through population, so the harvest explain names it only as stand quality.
- **UI-side agronomic thresholds.** The plant plan uses a flat 10 °C gate (`src/_astro/src/game/season-plan.ts:139,216`) while the engine gates per crop from 4 to 12 °C (`src/farmbench/engine/timing-curves.ts:39-167`); the field chip tints soil temp at 10 °C (`src/_astro/src/game/crop-plan.ts:131`); "High crust loss" is a client `> 20%` cutoff (`src/_astro/src/components/game/field-stand-card.tsx:452-453`; `src/_astro/src/game/crop-plan.ts:97`).
- **The rain evidence disappears.** The rain chip needs 24 h > 0, and the 48 h total is hidden when 24 h is 0 (`src/_astro/src/game/crop-plan.ts:78-90`; `src/_astro/tests/crop-plan.test.ts:66`) even though the 48 h crust accumulator persists.
- **Raw tool names in player copy.** The crust alert message says "call get_replant_advice" (`src/farmbench/engine/observe-alerts.ts:1310`), and the Loss explanations card renders alert messages verbatim (`src/_astro/src/components/game/crop-desk.tsx:1595-1598,2154-2188`).
- **Fields are numbers, not names.** The stand card, the field card and the action target all show the raw id (`src/_astro/src/components/game/field-stand-card.tsx:461`; `src/_astro/src/components/game/crop-desk.tsx:1834-1841`; `src/_astro/src/game/action-catalog.ts:1620-1638`); the engine field has only `id` (`src/farmbench/engine/state/field-state.ts:32`), so a named label needs a name field or a composed label.

## Proposed UX

- **Extend the Stand & replant card, no second panel.** When crust loss > 0, add one event block: `After 34 mm rain on day 112` (needs the projections), a severity word from a published band - never the client `> 20%` cutoff - `Emerged 26,000 → 18,400 plants/ac · lost 7,600 (29%)`, then `Keep this stand` and `Replant…`.
- **Trigger line on the existing gauge.** Extend `MetricGauge` with a `threshold` marker (it already draws min/target, `src/_astro/src/components/common/game-ui.tsx:138-207`), fed by a projected `replantThresholdPlantsPerAcre`. Under it: `Below the 18,000/ac floor - replant window open until day 145`; over it: `Above the floor - keeping is the cheaper path`. Never a client threshold.
- **Replant as a mode of the existing plant dialog.** Opened from the stand, fix `replant: true`, prefill the crop and the original `seed_units`, and add a quote block before Review: seed units and cost, machine hours, crew hours, `Window: next dry day 118, feasible through day 145`, `Expected stand 24,000 plants/ac (estimate)`. The two paths read as sentences, never a recommended button.
- **Keep** opens a one-line confirm: `Keep 18,400 plants/ac? The crust loss is carried into yield and shown at harvest.` It records the decision, posts a journal line and ends on a short receipt naming the cost avoided.
- **Harvest line in Field performance.** For each lot with crust fields: `Crust: 29% after 34 mm on day 112 · kept` with a link back to the event, and the settled net beside it.
- **Recap `Stand decisions`.** One row per event: avoid / keep / replant, rain mm, settled outcome and net cash effect, so the lesson is comparative rather than a score.
- **Empty state** on the stand block: `No crust events this season. Heavy rain after planting is the risk to watch.` linking to the weather strip rather than duplicating a 7-day band.
- **Field label:** show `Field F-001 · 40 ac · Corn` and keep the id for records; add an engine field name when it exists.
- **Primary flow:** Crop desk → notice the crust chip and meter → read the trigger sentence → open the event block → compare Keep and Replant → confirm one → read the receipt → find the line again at harvest.

## Data and server needs

- Project `crustRain48hMm`, the event day, `crustLossCount`, prior/after stand, target, threshold, `targetSource`, `replantFeasible` and the deadline into `FieldObservation` (`src/farmbench/engine/observe-views.ts:3828-3907`); the stand already holds most of it (`src/farmbench/engine/phenology.ts:260-265`; `src/farmbench/engine/crop-operations.ts:2244-2257`).
- Stop conflating absent with zero/false in `get_field_status` (`src/farmbench/tools/registry/observability.ts:677,684`).
- Expose `replant` in the Guided plant form (`src/_astro/src/game/action-fields.ts:315-323`); the provider schema already lists it. Return a named `replantQuote` - `seedUnits`, `seedCostCents`, `machineHours`, `crewHours`, `windowLastDay`, `expectedStandPerAcre`, each unit-bearing - instead of the current `replant` block (`src/farmbench/engine/timing-curves.ts:878-885`), so `settlementPreview` is not the only renderer.
- Tie the quote to the entered seed rate: today the cost is a provisional per-acre figure that ignores the form's `seed_units` (`src/farmbench/tools/registry-work-order-planting.ts:856-862`).
- Add crust fields to the harvest summary (`src/farmbench/engine/harvest-summary.ts:23-39`) or a harvest reconciliation view, and give whole-field lots a field link (`src/farmbench/engine/state/storage-state.ts:144` stamps only zoned lots).
- Keep the crust fields inside the 14-field record cap or project them explicitly (`src/_elysia/app/src/sessions/records.ts:167`).
- Add a keep/replant decision record with its outcome so the recap can compare.
- Drop `plantingDay` from `get_replant_advice`'s visible schema while it is ignored (`src/farmbench/tools/registry/observability.ts:2753-2756`), or honour it.
- Publish a field name, or a canonical label source, if the prompt's "named, not numbered" is to be met literally (`src/farmbench/engine/state/field-state.ts:32`).

## Accessibility

- Keyboard path: Crop desk → stand card → `Replant…` → dialog → Review → Confirm. The focus trap restores focus to the opener (`src/_astro/src/hooks/use-focus-trap.ts:53-57`), but Escape only opens a discard prompt when the form is dirty; a pristine dialog has no Escape close (`src/_astro/src/components/game/action-dialog.tsx:262-271`).
- Units and figures: emerged carries `plants/ac` and `tabular-nums`; crust loss is a bare `%` with no "of emergence" and no lost-plant count (`src/_astro/src/components/game/field-stand-card.tsx:471-502`). Add both.
- The gauge has `aria-label` and `aria-valuetext` (`src/_astro/src/components/common/game-ui.tsx:190-198`), but the trigger is neither visible nor announced; adding the threshold must extend `aria-valuetext` to `emerged 18,400 of 26,000 plants, replant floor 18,000`.
- Colour never only: crust chip and badge carry words, but `Replant recommended` is a red badge with no number (`src/_astro/src/components/game/field-stand-card.tsx:465-469`); the severity band must be icon + word.
- Reduced motion: the loss number has no animation today; when the event block animates, snap to the final value.
- 360 px and targets: the stand card wraps, but the Replant button is `size="xs"` (24 px) and the dialog footer is `size="sm"` (28 px), both below 44 px (`src/_astro/src/components/ui/button.tsx:21-31`; `src/_astro/src/components/common/game-flows.tsx:298-321`).
- Axe was not run in this static pass; the progress element, the raw-id names and the new event block are the things to scan.
- Plain copy: the glossary defines Stand and Emergence (`src/_astro/src/game/glossary.ts:29-42`) but has no Crust or Replant term; add both.

## Player mental model and learnability

- **Prerequisites:** seeds need soil contact, warmth and a soft surface; the player has already learned that rain is good.
- **Likely misconception:** rain is always good. The event block breaks it with one attributed number, `this rain cost 29% of the stand`, not a vague notice.
- **First success:** reading the meter and the trigger sentence and understanding why the trigger did or did not fire in one glance.
- **Teaching order:** rain → crust → emergence loss → population vs target → trigger → replant cost → harvest reconciliation.
- **Safe practice:** Practice mode; the first crust event is small, Keep is always available, and the replant is previewed and cancelable.

## Usability risks

- **A missing assessment reads as a clean bill** - prevention: say `assessment pending - no count yet`, never 0 or "no replant call"; the card already says "not reported" for numbers, but prints a verdict for an absent flag (`src/_astro/src/components/game/field-stand-card.tsx:537-539`) and `get_field_status` reports crust 0 (`src/farmbench/tools/registry/observability.ts:677`); recovery: name the next assessment day.
- **Replant is a button that cannot finish** - prevention: keep the button but state the reason and the next dry day, send `replant: true`, and offer "plan the replant for the next window"; recovery: the quote and the receipt. Today it dead-ends at `REPLANT_REQUIRED` or `FIELD_OCCUPIED` (`src/farmbench/tools/registry-work-order-planting.ts:848-884`).
- **The replant bill is underestimated** - prevention: seed, machine and crew lines with units, plus the window and expected stand; today only per-acre cents appear in a generic money ticket (`src/_astro/src/game/settlement-preview.ts:120-127,143-163`) and `seed_units` has no unit or maximum (`src/_astro/src/game/action-fields.ts:541`); recovery: the work-order receipt reconciles actuals.
- **The trigger is read as an order** - prevention: always show the comparison and Keep beside Replant; a red badge with no threshold reads as "you must replant" (`src/_astro/src/components/game/field-stand-card.tsx:465-469`); recovery: Keep records the choice and the season shows what it cost.
- **The rain is read as certain** - prevention: keep the `estimate` label on the forecast band (`src/_astro/src/components/game/field-stand-card.tsx:286-295`) and show the realized rain day; recovery: the settled day's realized weather replaces the estimate, and the farm 7-day outlook already labels its own uncertainty (`src/_astro/src/components/game/weather-strip.tsx:181-184`).
- **The crust loss looks like a random yield drop later** - prevention: attribute it at the event and again at harvest; today the harvest explain names stand quality (`src/farmbench/engine/observe-views.ts:3154-3158`); recovery: the field history names the event.

## Emotional experience and pacing

- **Before:** optimism - the field is planted and the plant plan shows the window and a warm-enough seedbed.
- **During:** a sting when the rain lands, then focus while reading the meter and the two costs. Today the sting is one chip and an alert sentence; nothing marks the day.
- **After:** resolve - `I replanted and it paid` or `I kept it and I know why`. Today there is no Keep receipt and no harvest line, so the loop ends unresolved.
- **Peak and ending:** the replant decision is the peak; the harvest reconciliation is the ending. Remove panic: no red flashing, no automatic choice, and no bare red badge standing in for a number.

## Juice and feedback moments

- **Rain lands on the field** (level 2): the field tile gains a soft wet watermark and the crust badge appears; reduced motion: badge only; sound: a quiet rain bed, opt-in.
- **Population meter settles** (level 2): the bar eases to the new stand with the trigger line fixed; reduced motion: final value; sound: none.
- **Replant pass completes** (level 3, milestone only): the meter refills and the field thumbnail greens; reduced motion: final meter; sound: one engine pass, opt-in.
- **Keep confirmed** (level 1): a quiet receipt line and the journal entry; reduced motion: unchanged; sound: none.

## Open questions

- Should the crust event appear on the rain day or only after the emergence assessment settles?
- Is the trigger clearest as a meter line, a card sentence, or both?
- Should the replant quote show per-acre economics (what the engine returns) or whole-field money, and which does a student actually compare?
- Does the yield effect need to be visible before harvest for the lesson to land, or is the harvest line enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows recent rain, soil temperature and trafficability with its reason before planting; the soil-temperature gate uses the crop's own minimum, not a flat 10 °C.
- [ ] A heavy-rain day after planting visibly reduces the emerged stand, names the rain day and shows the loss in plants and percent.
- [ ] The replant trigger is visible on the meter with its reason when it fires and when it does not, and a missing assessment is never shown as 0 or "no replant call".
- [ ] Replanting previews second seed, labour, fuel, the new window and the expected stand, Keep is equally available, and both paths end on a receipt.
- [ ] Replant can be completed from the stand card without terminating the crop first.
- [ ] The crust loss is reconciled in the harvest summary, not silently dropped.
- [ ] No raw tool name, JSON or field id appears on the crust card or the replant dialog; the field carries a readable label.
- [ ] The replant seed rate is bounded (seeds/ac, min-max-step) and defaulted from the original planting; every cost line carries its unit.
- [ ] A disabled Replant states its reason in text; Escape closes the dialog and focus returns to the crust card.
- [ ] A test names the behaviour: a heavy-rain day lowers the emerged stand, and the harvest summary still reconciles the crust loss.

## Core dependencies (out of scope)

- Crusting emergence loss, stand factors and the replant floor are engine calibration (`src/farmbench/engine/timing-curves.ts:437-542`); the UI displays them.
- Daily weather generation and soil physics decide the rain and the crust (`src/farmbench/engine/crop-zones.ts:1848-1958`); the UI attributes the event.
- Replant economics and settlement remain engine authority (`src/farmbench/engine/timing-curves.ts:878-951`).
- Harvest yield settlement, the population factor path and the explain block remain engine authority; the UI attributes, it does not calculate.
