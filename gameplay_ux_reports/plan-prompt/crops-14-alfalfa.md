# Alfalfa (perennial forage) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-14-alfalfa.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - alfalfa can be planted, mowed, baled and sold through the specialist `manage_forage` tool and the forage lots list, but the stand-age calendar, cure forecast, moisture meter, hay barn and stand review that make the perennial stand legible have no dashboard surface.

## What the prompt asks for

- Establish a perennial stand and run four cuttings (May, June, August, September) across years with visible stand age and declining cut potential.
- Make cut and bale decisions from an in-game cure-window forecast rather than guesswork.
- Protect hay quality with a moisture meter and labelled bands; chase US No.1 and avoid rain damage and wet baling.
- Treat the stand as an asset: pH, P/K, trafficability and stand age on the field card, plus a lime/fertilizer plan.
- Store hay in a barn with capacity, a lot table (tonnes, moisture, grade, days stored, heat risk) and a heat check.
- Sell lots with a sale ticket that itemizes grade and moisture discounts, not just a net number.
- Replant after failure and preview the legume bonus when rotating out.
- Explain the agronomy: a legume needs no nitrogen, wet hay is a fire risk, and alfalfa gifts the next crop.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant, mow, rake, bale, sell alfalfa | partial | partial | partial | `manage_forage` is registered as a tool with `mow_forage`/`rake_forage`/`bale_forage` (`src/farmbench/tools/registry-work-order-forage.ts:38-44`) but has no action-catalog entry (`src/_astro/src/game/action-catalog.ts:1249-1265` makes it a specialist-only action); `sell_forage` is catalogued (`action-catalog.ts:880-885`). |
| Stand age, cuts, forage stage | no | no | no | Published as `standAgeYears`, `standAgeFactor`, `expectedCutsPerYear`, `standLifeYears`, `cutIndex`, `forageStage` (`src/farmbench/engine/observe-views.ts:2782-2800`) and dropped by `fieldTiles` (`src/_astro/src/game/view-model.ts:129-148`). |
| Four-cut calendar and next-cut countdown | no | no | no | Catalog harvest months `[5,6,8,9]` (`src/farmbench/catalog/data/crops/alfalfa.json:30-35`); no calendar component, and the Crop desk "Rotation & calendar" card is only field rotation rows (`src/_astro/src/components/game/crop-desk.tsx:918-1067`). |
| Cure-window forecast | no | partial | no | `forageCutWindow` renders a three-day dry-window sentence (`src/farmbench/engine/forage.ts:1208-1220`) but only through `get_operations_overview` / `manage_forage status` (`observe.ts:547`, `registry-work-order-forage.ts:271`); Guided shows today's weather only (`view-model.ts:258-290`), Manual has the seven-day card (`src/_astro/src/components/play/weather-card.tsx:71-130`). |
| Moisture meter and wet-bale confirmation | partial | partial | no | Forage lot moisture appears in the Equipment desk list (`equipment-desk.tsx:1496-1525`); wet bales are refused by `WET_BALING_COMBUSTION_RISK` (`src/farmbench/engine/forage.ts:907-930`, `markets.ts:770-780`) with no gauge and no bale-anyway choice. |
| Hay barn capacity and heat clock | partial | partial | no | Forage storage capacities exist in `storageIntakeRuleReadout` (`src/farmbench/tools/registry/storage.ts:140-260`); the lot list shows a high `RiskBadge` for `combustionRiskPct` but no nightly %, capacity bar or "check for heating" verb. |
| Grade and discount sale ticket | partial | partial | no | `SettlementTicket` renders preview details with cents keys (`src/_astro/src/components/game/action-dialog.tsx:55-100`, `src/_astro/src/game/settlement-preview.ts:148-190`); the alfalfa hay grade (`src/farmbench/engine/crop-quality.ts:598-620`) never appears on the lot row. |
| Stand review and rotation bonus | no | no | no | The +2% legume successor credit is real (`src/farmbench/engine/field-history.ts:75-93`, `crop-quality.ts:658-670`) but the history line shows only generic rotation text (`crop-desk.tsx:1039-1067`). |
| pH, P/K, trafficability | partial | partial | no | Trafficability and stage chips in `fieldStress` (`src/_astro/src/game/crop-plan.ts:71-174`); nutrient hints are generic key matches (`field-desk.tsx:80-96`); no lime plan card. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- The stand is invisible as a stand: `view-model.ts:129-148` keeps only id, crop, stage and acres, so the map tile and `selected-entity.tsx:14-30` say "alfalfa · stage · acres" while the "Year 2 of 3" badge, cuts taken and `alfalfaStandAgeFactor` decline are already published in the observation.
- The harvest sequence is a hidden specialist tool: a student sees "Manage Forage" under the tool index, not Cut → Cure → Bale; the mow/rake/bale ordering rules (`registry-work-order-forage.ts:115-170`) only surface as error codes.
- No windrow card: `ForageFieldRecord` (`forage.ts:243-255`) is never projected into `TurnContext`, so curing moisture, rain hits and quality loss are invisible until baling.
- The cut-window advice exists but is not on the cut form; the player learns "defer mowing" only by calling a status tool.
- Wet baling is prevention-by-error: the refusal code is not a red confirmation with "spontaneous combustion risk" and a dry-first option; `language.ts` has no `WET_BALING_COMBUSTION_RISK` sentence, so it is humanized from the code.
- Combustion alerts land in the generic alert list (`forageAlerts`, `forage.ts:1627-1638`) and the lot row shows only a badge; the nightly draw percentage and the recovery verbs (`manage_forage status`, `sell_forage`) are not beside it.
- The lot row has no per-lot actions (test, store, sell), no storage days and no barn capacity; the lab test cost and turnaround (`forage.ts:220-235`) are only reachable through `manage_forage action=test`.
- No stand review and no rotate-out preview, so a declining stand reads as a bad year; `suggestions.ts:282-320` proposes nothing about a cut window or a heating check.

## Proposed UX

- **Alfalfa stand card** in `SelectedEntity` for a field whose crop is alfalfa: "Year 2 of 3" badge, cuts taken/expected, per-cut stage chips, pH and trafficability chips, next-cut countdown, and the verbs Cut, Bale, Test, Sell, Rotate.
- **Cut planner sheet**: predicted cut window from the catalog months, a five-day cure strip built from `WeatherView.days` with rain and humidity icons, and a two-column "cut today vs wait two days" comparison (expected t, grade risk, next-cut delay), plus machine, crew and a confirm.
- **Windrow card** with a moisture meter: four labelled bands (<14 too dry, 14-16 ideal, 15-18 safe, >18 risky, >22 hazardous), each with an icon, text and hatch pattern. Above 22% the primary button becomes "Bale anyway" behind a red confirmation naming spontaneous combustion and offering "Dry first".
- **Hay barn panel** in the Storage desk: capacity bar from `storageIntakeRuleReadout`, a lot table (lot, t, moisture, quality, grade, days stored, nightly heat risk) and a "Check for heating" action that opens the test.
- **Sale ticket** in the inbox and lot drawer: grade badge (US No.1 / No.2 / sample), tonnes, price $/t, moisture discount, freight and net.
- **Stand review** at dormancy: cuts taken, average grade, keep-or-rotate recommendation and the +2% next-crop preview on the following crop card.
- **Guide card** "Why alfalfa is different": perennial, four cuts, legume nitrogen, hay not grain, fire risk.
- Primary flow: select field → stand card → Cut → windrow appears → cure strip → Bale (meter check) → barn lot → Sell → ticket. Each step writes a journal line and can be queued in the plan tray.

## Data and server needs

- Add the stand keys to `FieldView` in `src/_elysia/app/src/protocol.ts` and project them in `sessions/observation.ts`; the engine already publishes them.
- Project a `ForageView` (windrows with moisture/rain hits/status, lots with grade and combustion %, storage capacity, budget cover days) into `TurnContext`; `ForageLotView` exists (`protocol.ts:995`, `observation.ts:785-800`) but not the windrows.
- Put `cutWindow` on the cut action or the forage desk slice rather than only in `get_operations_overview`.
- Name preview details for mow/bale: expected tonnes band, moisture band, grade risk, next-cut delay; `PreviewResult.details` is already bounded (`protocol.ts:1240-1248`).
- Keep seed redaction: the cure explanation must not expose the weather seed.

## Accessibility

- Keyboard path: field map (Enter/Space) → stand card → cut planner dialog (focus trapped, Escape returns focus to the card) → confirm; `useFocusTrap` already exists.
- Moisture bands carry label, icon and pattern, never colour alone; numbers are tabular with units (t, ac, %, $/t) and the band name is spoken with the value.
- The cure strip has a text summary ("Day +1: 8 mm rain, 82% RH") for screen readers; `prefers-reduced-motion` keeps the table and drops weather animation.
- Cut, bale and sale outcomes are announced through the journal/toast region; the wet-bale confirmation is a labelled dialog, not a colour change.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card and a lot moisture reading, knows hay is not grain, and has seen a grade on a sale ticket.
- **Likely misconception:** hay is safe once it is dry enough to bale, and a perennial stand is a one-time planting. The meter must name the hazardous band and the barn must keep the heat clock after storage; the stand card must show the age decline.
- **First success:** one guided cut cures on the windrow, the player bales inside the 15-18% safe band and stores it with no heat alert.
- **Teaching order:** four-cut calendar, curing and moisture bands, baling and storage heat, pH/P/K, then stand age and the rotate-out bonus.
- **Safe practice:** the first cut is a guided Cut → Cure → Bale → Store sequence, and "cut today vs wait two days" shows both outcomes before the blade drops.

## Usability risks

- **Baling wet hay** - prevention: the meter names the band and a red confirmation says "spontaneous combustion risk"; recovery: it offers to dry first or bale anyway with the risk recorded on the lot.
- **Cutting into a rain window** - prevention: the five-day cure forecast sits on the cut planner; recovery: rain on the windrow shows a grade downgrade and a turn-or-dry option.
- **Mistaking stand-age decline for a bad year** - prevention: the "Year 2 of 3" badge and per-season cut potential stay visible; recovery: the stand review explains the rotate-out bonus.
- **Reading an estimate as settled** - prevention: expected tonnes are labelled with a range and look different from settled bale weights; recovery: the barn lot and sale ticket show settled tonnes, grade and units.

## Emotional experience and pacing

- **Before:** quiet anticipation - reading the sky before the first cut.
- **During:** attentive curing, with the moisture meter as the main instrument.
- **After:** satisfaction at a clean US No.1 lot, or an honest cost when rain got there first.
- **Peak and ending:** the bale coming in at the right moisture is the peak; the stand review's keep-or-rotate call is the ending. Remove the feeling that a perennial stand is a spreadsheet.

## Juice and feedback moments

- **Windrow cures** (Guided Farm level 2, Manual level 1): the moisture gauge eases from risky to ideal with the band name and number always visible; reduced motion: numeric band update only; sound: none.
- **Bale formed** (Guided Farm level 2, level 3 for the first US No.1 bale): the windrow compresses into a bale card carrying its moisture and grade record; reduced motion: the card appears with final values; sound: opt-in baler thump.
- **Wet-bale confirmation** (level 1): the confirmation holds the risky number, the band name and the dry-first option; reduced motion: identical; sound: none.
- **Rain hits the windrow** (Guided Farm level 2): a weather beat confined to the windrow card plus a text grade-risk line; reduced motion: static text; sound: opt-in soft rain, never a klaxon.

## Open questions

- Is the 14-16% ideal band narrow enough to teach judgement without feeling like a trick?
- How loud should the barn-fire consequence be before it becomes punishment rather than a lesson?
- Do players understand stand age as an asset, or only as a countdown to replant?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can cut, bale, store and sell a hay lot without reading JSON or a tool name.
- [ ] The cut planner shows a cure forecast and a cut-now-versus-wait comparison before commitment.
- [ ] Wet baling shows the combustion risk and requires an explicit confirmation.
- [ ] Every cut produces a visible windrow and lot plus a journal/inbox entry that can be inspected.
- [ ] Stand age and its effect on next season's cuts are visible on the field card.
- [ ] Grade discounts appear on the sale ticket, not only in the ledger.
- [ ] The rotation bonus is previewed when planning the following crop.
- [ ] The full loop is completable with a keyboard only.

## Core dependencies (out of scope)

- Per-cut GDD windows and stand-age decay must be exposed in field status for the calendar strip to be honest (`alfalfaStandAgeFactor`, `alfalfaForageStageForGdd`).
- Hay moisture, heating/combustion and rain-damage grading are engine mechanics (`forage.ts:907-1080`) the UI can only display.
- The rotation quality bonus must be readable at plan time from the field-history reasons.
- If the forage cutter is not a distinct machine scope, the cut action cannot be trusted to reject a combine - that is a core guarantee, not a UI choice.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - The stand is invisible as a stand: `view-model.ts:129-148` keeps only id, crop, stage and acres, so the map tile and `selected-entity.tsx:14-30` say "alfalfa · stage · acres" while the "Year 2 of 3" badge, cuts taken and `alfalfaStandAgeFactor` decline are already published in the observation. - still open
  - The harvest sequence is a hidden specialist tool: a student sees "Manage Forage" under the tool index, not Cut → Cure → Bale; the mow/rake/bale ordering rules (`registry-work-order-forage.ts:115-170`) only surface as error codes. - still open
  - No windrow card: `ForageFieldRecord` (`forage.ts:243-255`) is never projected into `TurnContext`, so curing moisture, rain hits and quality loss are invisible until baling. - still open
  - The cut-window advice exists but is not on the cut form; the player learns "defer mowing" only by calling a status tool. - still open
  - Wet baling is prevention-by-error: the refusal code is not a red confirmation with "spontaneous combustion risk" and a dry-first option; `language.ts` has no `WET_BALING_COMBUSTION_RISK` sentence, so it is humanized from the code. - still open
  - Combustion alerts land in the generic alert list (`forageAlerts`, `forage.ts:1627-1638`) and the lot row shows only a badge; the nightly draw percentage and the recovery verbs (`manage_forage status`, `sell_forage`) are not beside it. - still open
  - The lot row has no per-lot actions (test, store, sell), no storage days and no barn capacity; the lab test cost and turnaround (`forage.ts:220-235`) are only reachable through `manage_forage action=test`. - still open
  - No stand review and no rotate-out preview, so a declining stand reads as a bad year; `suggestions.ts:282-320` proposes nothing about a cut window or a heating check. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
