# White mould - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-04-white-mould.md` against the current FarmBench dashboard.

## Verdict

Partially supported - soybean scouting and fungicide passes are possible through generic forms and `get_disease_risk` exposes leaf-wetness pressure, but the canopy risk card, 55%-efficacy honesty panel, harvest inspection card and resistance meter are missing.

## What the prompt asks for

- Make cool, wet canopy conditions the visible driver of white mould risk.
- Set honest expectations for a 55%-efficacy, $28/acre treatment: it helps, it does not guarantee.
- Show that disease is also settled at harvest/completion, so scouting alone is not the whole story.
- Let the player see the 22% maximum loss on grade and yield.
- Make resistance from repeated same-mode sprays visible.
- Keep the 380 degree-day band advisory, not a promise.
- Provide a canopy risk card, pressure gauge, efficacy honesty panel, treatment compare, harvest inspection card, resistance meter and a no-overclaim voice.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| White mould chip on the soybean card | no | no | no | Tiles show crop/stage/acres only (`view-model.ts:72-88`); `selected-entity.tsx:13-42` is a single summary line |
| Canopy-closure and humidity banner | no | partial | no | `WeatherCard` shows humidity and the seven-day outlook (`weather-card.tsx`); no canopy state or risk sentence |
| Read leaf-wetness pressure | partial | yes | no | `get_disease_risk` returns `infectionPressure`, `leafWetnessHours` and a treatment band per field, but as Inbox text |
| Scout soybeans | yes | yes | no | `Scout a field` chore (`action-catalog.ts:82-90`); `scout_field` in Manual |
| Spray ($28/acre) | partial | yes | no | `Spray a field` chore (`action-catalog.ts:72-81`); schema form and dry-run (`action-dialog.tsx`) |
| Efficacy honesty panel | no | no | no | Efficacy is not surfaced anywhere; only the tool description mentions treatment effects |
| Treatment compare (spray / rotate / wait) | no | no | no | Separate forms, no comparison |
| Harvest inspection card | no | partial | no | Harvest creates lots; Holdings shows aggregated inventory (`holdings-card.tsx`), with no inspection step or found/not-found result |
| Resistance meter | no | no | no | Scout returns `resistance` at best as an Inbox primitive |
| 380 degree-day advisory | no | no | no | Engine advisory exists (`field-work-advisory.ts`) but is not rendered |
| Harvest attribution and sale | partial | partial | no | Summaries only (`protocol.ts:681-688`); generic `Sell product` (`action-catalog.ts:311-316`) |
| Pest encyclopedia | no | no | no | Records is a flat id directory (`records-dialog.tsx:20-30`) |
| AI cockpit attribution at harvest | no | no | no | `AIScreen.tsx` is a job console; `RunDetail.tsx` replays state |

## Gaps

- No canopy risk card: canopy density, wetness hours and the temperature band are never rendered together with a plain risk sentence.
- No efficacy honesty panel, so a student can easily read a $28/acre spray as "solved"; there is no "treated - residual risk remains" voice anywhere.
- No harvest inspection: the harvest-time sclerotinia outcome is settled by the engine but never shown as a found/not-found card with grade deduction.
- No resistance meter or mode history.
- No treatment compare, no advisory tag for the degree-day band, no alert subscription.
- The 22% maximum loss is invisible; nothing frames it as a stake rather than a guarantee.
- No pest encyclopedia entry and no empty state.

## Proposed UX

- **Canopy risk card** on the soybean field card: canopy density, wetness hours, temperature band, and the sentence "Cool, wet canopy - white mould risk is rising".
- **Pressure gauge** with threshold notch and a hatched advisory forecast ghost.
- **Efficacy honesty panel** in the spray dialog: "A spray controls about 55 of 100 pressure points - expect some loss even after treatment", with a before/after pressure sketch.
- **Treatment compare**: Spray ($28/acre, 55%, resistance +), Rotate mode, Wait (up to 22% loss).
- **Harvest inspection card** at harvest: stem symptoms, "found / not found", grade deduction and the settled bu-equivalent, announced as text.
- **Resistance meter** and mode history.
- **No-overclaim copy** after treatment: "Treated - residual risk remains", never "treated, so safe".
- Primary flow: cool wet spell → field chip → canopy card → compare → spray with residual-risk copy → harvest inspection → sell at settled grade.

## Data and server needs

- `FieldPestView` with canopy density, wetness hours, temperature band, pressure, threshold, degree days, resistance and treatment economics.
- A `HarvestInspectionView` per lot: disease found flag, stem symptoms, grade deduction, attributed loss and settled grade. The engine already books the harvest-time path; the projection must expose it.
- Protocol: `CanopyRiskView`, `EfficacyView`, `HarvestInspectionView`, `ResistanceView`; `PreviewResult` needs structured sections, not primitive-only `details` (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/canopy-risk`, `GET /api/sessions/:id/lots/:lotId/inspection`.
- Redactions: `redactSeeds` (`observation.ts:22-36`) and the Records skip list (`records.ts:15-29`) mean the inspection must come from a deliberate lot projection, not from Records.

## Accessibility

- Keyboard path canopy card → gauge → confirm; focus returns to the field card.
- Wetness and pressure carry text values; status is icon + word; the harvest inspection result is announced as text, not colour.
- Units are hours, $, acres, bu and days; charts have text summaries and reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands that a $28/acre spray is only 55% effective.
- [ ] Cool wet canopy conditions visibly raise risk.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease is visible and reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes loss to white mould at harvest.

## Core dependencies (out of scope)

- Pressure math, the separate harvest-time sclerotinia path and wetness thresholds.
- The 380-degree-day band (advisory-only today), threshold formula and resistance constants.
- How grade loss and mycotoxin-style quality settle at each outlet.
