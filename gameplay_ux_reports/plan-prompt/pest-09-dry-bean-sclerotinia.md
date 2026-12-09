# Dry bean sclerotinia - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md` against the current FarmBench dashboard.

## Verdict

Partially supported - dry bean and sunflower fields can be scouted and sprayed through generic forms, but the damp-canopy card, 60%-efficacy honesty panel, harvest inspection card and resistance meter do not exist.

## What the prompt asks for

- Make wet, cool canopy conditions the visible driver on dry beans and sunflowers.
- Show that sclerotinia is also settled at crop completion/harvest, so the story does not end at scouting.
- Set honest expectations for 60% efficacy and a 25% maximum loss.
- Respect the spray window and PHI.
- Let resistance accumulate and stay visible.
- Keep the 380 degree-day band advisory.
- Provide a canopy risk card, pressure gauge, efficacy honesty panel, treatment compare, harvest inspection card and resistance meter.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sclerotinia chip on dry bean/sunflower cards | no | no | no | Tiles show crop/stage/acres only (`view-model.ts:72-88`); `selected-entity.tsx:13-42` is one summary line |
| Damp-canopy risk card | no | partial | no | `WeatherCard` shows humidity and a seven-day outlook (`weather-card.tsx`); no canopy density or risk sentence |
| Read pressure and band | partial | yes | no | `get_disease_risk` returns `infectionPressure`, `leafWetnessHours` and a band per field, as Inbox text |
| Scout the field | yes | yes | no | `Scout a field` chore (`action-catalog.ts:82-90`); `scout_field` in Manual |
| Spray ($32/acre) | partial | yes | no | `Spray a field` chore (`action-catalog.ts:72-81`); schema form and dry-run (`action-dialog.tsx`) |
| Efficacy honesty panel | no | no | no | Efficacy is not shown anywhere in the UI |
| Treatment compare (spray / rotate / wait) | no | no | no | Separate forms |
| Harvest inspection card | no | partial | no | Harvest creates lots; Holdings aggregates them (`holdings-card.tsx`); no completion-time inspection |
| Resistance meter | no | no | no | Scout `resistance` is at best an Inbox primitive |
| 380 degree-day advisory | no | no | no | Engine advisory (`field-work-advisory.ts`) not rendered |
| Harvest attribution and sale | partial | partial | no | Summaries (`protocol.ts:681-688`); generic `Sell product` (`action-catalog.ts:311-316`) |
| Pest encyclopedia | no | no | no | Records is a flat id directory (`records-dialog.tsx:20-30`) |
| AI cockpit completion-time attribution | no | no | no | `AIScreen.tsx` is a job console; `RunDetail.tsx` is a generic replay |

## Gaps

- No canopy risk card on either host crop.
- No efficacy honesty panel, so the 60% number and residual risk are invisible.
- No harvest inspection: the completion-time path is settled by the engine but never surfaced as a card with sclerotia found and grade deduction.
- No resistance meter, treatment compare or advisory tag.
- No pest encyclopedia entry and no empty state.
- The 25% maximum loss is never framed as a stake.

## Proposed UX

- **Canopy risk card** on dry bean and sunflower field cards: canopy density, wetness hours, temperature and a plain risk sentence.
- **Pressure gauge** with threshold notch and a hatched advisory forecast ghost.
- **Efficacy honesty panel** in the spray dialog: "About 60 of 100 pressure points are controlled - residual risk remains", with a before/after pressure sketch.
- **Treatment compare**: Spray ($32/acre, 60%, resistance +), Rotate, Wait (up to 25% loss).
- **Harvest inspection card**: stem symptoms, "sclerotia found / not found", grade deduction and settled equivalent, announced as text.
- **Resistance meter** with mode history.
- **No-overclaim copy** after treatment: "Treated - residual risk remains".
- Primary flow: damp weather → field chip → canopy card → compare → spray with residual-risk copy → harvest inspection → sell at settled grade.

## Data and server needs

- `FieldPestView` with canopy density, wetness, temperature, pressure, threshold, degree days, resistance, treatment economics and host crop.
- A `HarvestInspectionView` per lot (found flag, sclerotia count, grade deduction, attributed loss, settled grade).
- Protocol: `CanopyRiskView`, `EfficacyView`, `HarvestInspectionView`, `ResistanceView`; structured preview sections (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/canopy-risk`, `GET /api/sessions/:id/lots/:lotId/inspection`.
- Redactions: `redactSeeds` (`observation.ts:22-36`) and the Records skip list (`records.ts:15-29`) mean the inspection must be a deliberate lot projection.

## Accessibility

- Keyboard path through the canopy card, gauge and confirm.
- Status is icon + word + colour; the harvest result is announced as text.
- Units are hours, $, acres, bu and days; charts offer text summaries and reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands the 60% efficacy and 25% maximum loss.
- [ ] Damp canopy conditions visibly raise risk on both host crops.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes completion-time loss correctly.

## Core dependencies (out of scope)

- Pressure math, the harvest-time sclerotinia path and wetness thresholds.
- The 380-degree-day band (advisory-only today), threshold formula and resistance constants.
- Grade-loss settlement at each outlet.
