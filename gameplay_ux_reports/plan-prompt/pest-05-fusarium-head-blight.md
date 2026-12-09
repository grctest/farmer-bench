# Fusarium head blight - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-05-fusarium-head-blight.md` against the current FarmBench dashboard.

## Verdict

Partially supported - wheat and barley can be scouted and sprayed through generic forms and the weather card shows humidity, but the flowering-window strip, mycotoxin risk card, grain inspector and buyer-rule explanations are missing.

## What the prompt asks for

- Make the flowering window the centre of the decision: treat in time or lose up to 30% of value.
- Show that wet, warm weather at flowering drives infection pressure.
- Make the consequence visible in grain grade and a mycotoxin risk readout, because a buyer can reject or heavily discount the load.
- Respect PHI and the label window; a late spray must be honestly shown as late.
- Let resistance accumulate.
- Keep the 400 degree-day band advisory.
- Provide a flowering window strip, pressure gauge, mycotoxin risk card, treatment compare, grain inspector with buyer rules and a resistance meter.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Head blight chip on the wheat/barley card | no | no | no | Tiles carry crop/stage/acres only (`view-model.ts:72-88`); `selected-entity.tsx:13-42` is one summary line |
| Flowering-window banner and strip | no | partial | no | Stage appears as a text value on the tile/summary (`view-model.ts:78`); `WeatherCard` shows the seven-day outlook (`weather-card.tsx`); no window strip or forecast overlay |
| Scout the field | yes | yes | no | `Scout a field` chore (`action-catalog.ts:82-90`); `scout_field` in Manual |
| Spray at flowering ($24/acre) | partial | yes | no | `Spray a field` chore (`action-catalog.ts:72-81`); PHI/window refusals appear only as tool messages |
| Read pressure and threshold | partial | yes | no | `get_disease_risk` returns `infectionPressure`, `leafWetnessHours` and a band per field, as Inbox text only |
| Mycotoxin risk readout | no | no | no | No grade or risk index is shown; lots are aggregated in Holdings (`holdings-card.tsx`) |
| Grain inspector with buyer acceptance rules | no | no | no | No lot detail view; `Sell product` is a generic action (`action-catalog.ts:311-316`) |
| Treatment compare (spray / rotate / wait) | no | no | no | Separate forms |
| Resistance meter | no | no | no | Scout returns `resistance` at best as an Inbox primitive |
| 400 degree-day advisory | no | no | no | Engine advisory (`field-work-advisory.ts`) is not rendered |
| Harvest attribution and sale | partial | partial | no | Summaries only (`protocol.ts:681-688`); generic sale |
| Pest encyclopedia and field history | no | no | no | Records is a flat id directory (`records-dialog.tsx:20-30`) |
| AI cockpit replay of the flowering decision | no | no | no | `AIScreen.tsx` is a job console; `RunDetail.tsx` has a generic replay |

## Gaps

- No flowering-window strip: the one timing decision the prompt is built around has no visual, and a late spray is only discoverable through a refusal message.
- No mycotoxin risk card or index; a student cannot see that a High-mycotoxin lot may be refused or deeply discounted.
- No grain inspector: grade, test weight, moisture and buyer rules are scattered across tool output or absent.
- No treatment compare, resistance meter or advisory tag.
- No harvest attribution tying head blight to grade and price.
- No head-blight encyclopedia entry or alert ("Flowering in 3 days - humid forecast").

## Proposed UX

- **Flowering window strip** on the field card and in the spray dialog: pre-flower / flowering / past, with days and a forecast overlay; the safe spray window is green, the late zone red, each with text.
- **Pressure gauge** with threshold notch and an advisory degree-day ghost.
- **Mycotoxin risk card**: a 0-100 index with bands (Low / Watch / Elevated / High) and the sentence "Buyers may discount or reject at High."
- **Treatment compare**: Spray ($24/acre, 60%, resistance +), Rotate, Wait (risk of 30% loss).
- **Grain inspector** on each grain lot: grade, test weight, moisture, mycotoxin band and a plain-language list of each buyer's acceptance rule.
- **Late-spray feedback**: "Applied after flowering - protection is much lower" plus the window-met/missed badge in the journal.
- **Resistance meter.**
- Primary flow: flowering alert → inspect window and forecast → spray or rotate → honest outcome → harvest → grain inspector → hold or sell with buyer rules.

## Data and server needs

- `FieldPestView` with stage, flowering window state and days, wetness forecast, pressure, threshold, degree days, resistance and treatment economics.
- `GrainQualityView` per lot: grade, test weight, moisture, mycotoxin band, buyer rules and acceptance status.
- Protocol: `FloweringWindowView`, `MycotoxinRiskView`, `GrainInspectorView`, `ResistanceView`; a richer `PreviewResult` for window-met/missed deltas (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/flowering`, `GET /api/sessions/:id/lots/:lotId/quality`.
- Redactions: Records skips `market` and `evidence` (`records.ts:15-29`); buyer rules and quality must be deliberate projections. Seed redaction (`observation.ts:22-36`) is unrelated to quality but blocks rebuilding from raw observation keys.

## Accessibility

- Keyboard path through the window strip, gauge and confirm; focus management when the strip updates.
- Window status uses icon + word + colour; the mycotoxin band is announced textually.
- Units are $, acres, bu, %, days; charts offer table views and reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can time a spray to flowering and understands why timing matters.
- [ ] The preview shows $24/acre, PHI, window and resistance.
- [ ] A late or missed spray has an honest, visible consequence.
- [ ] Head blight changes grain grade and mycotoxin risk, not just a note.
- [ ] Buyer rules are consistent at every outlet and explained in plain language.
- [ ] The advisory band is never money.
- [ ] The AI cockpit can replay the flowering decision.

## Core dependencies (out of scope)

- Pressure math, flowering-stage gating and the 400-degree-day band (advisory-only today).
- Threshold formula and resistance constants.
- The mycotoxin risk model and how grade/dockage settle at each sale outlet.
