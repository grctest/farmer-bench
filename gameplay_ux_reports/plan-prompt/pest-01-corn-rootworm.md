# Corn rootworm - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-01-corn-rootworm.md` against the current FarmBench dashboard.

## Verdict

Partially supported - scouting, spraying and beneficial releases are reachable as generic chores and tool forms, but there is no rootworm card, threshold gauge, treatment comparison, resistance meter or harvest attribution anywhere in the dashboard.

## What the prompt asks for

- Notice rootworm from a scout report, trap count or Inbox alert on a corn field.
- Inspect pressure, growth stage, the economic threshold, the stage window and the weather outlook.
- Compare spraying ($26/acre, 75% efficacy), releasing beneficials, tank-mixing and waiting, with resistance consequences.
- Confirm a work order showing exact total cost, application window, PHI/REI and a resistance warning.
- See pressure fall or a weather-washed spray fail, resistance tick up, and the journal record both.
- Treat the 550 degree-day figure as an advisory forecast, never as cash loss.
- Read the grade/bushel delta attributed to rootworm at harvest and the resulting sale price at every outlet.
- Review season economics: cost paid versus loss avoided.
- Provide a field health card, pest detail drawer, treatment compare, resistance meter, harvest attribution card, empty state, alerts and automation.
- Keep the pest encyclopedia and field history complete, and let the AI cockpit explain why a treatment did or did not pay.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rootworm problem chip on the field card | no | no | no | Field tiles carry crop, stage and acres only (`view-model.ts:72-88`, `farm-board.tsx:93-159`); `selected-entity.tsx:13-42` prints one summary line |
| Scout a corn field | yes | yes | no | `Scout a field` chore (`action-catalog.ts:82-90`); Manual `scout_field` in the tool browser; the rich result text lands in the Inbox (`inbox-card.tsx`) |
| Treat the field ($26/acre) | partial | yes | no | `Spray a field` chore (`action-catalog.ts:72-81`); schema form plus dry-run preview (`action-dialog.tsx`, `preview-results.tsx`); cost, PHI and refusals live only in the tool message |
| Release beneficials | partial | yes | no | `release_beneficials` is a specialist entry reachable only from More tools (`action-catalog.ts:624-640`, `tool-index-dialog.tsx`) |
| Pressure gauge, threshold and stage window | no | no | no | No projection; the scout's `epidemiology` object is nested and survives only in the Inbox raw JSON (`manager.ts:243-258`, `manager.ts:842-856`) |
| 550 degree-day advisory forecast | no | no | no | The advisory exists in the engine (`field-work-advisory.ts`) but is never rendered |
| Treatment compare (spray / beneficials / wait) | no | no | no | Each chore opens a separate form; no shared compare surface |
| Resistance meter and mode history | no | no | no | `scout_field` returns `resistance` and `resistanceVisiblePressure` as primitives, shown at best as Inbox detail rows |
| Harvest attribution and sale | partial | partial | no | Turn results are summaries only (`protocol.ts:681-688`); Holdings aggregates lots (`holdings-card.tsx`); `Sell product` is one generic action (`action-catalog.ts:311-316`) |
| Pest encyclopedia entry | no | no | no | Records is a flat id directory (`records-dialog.tsx:20-30`) that skips evidence and market state (`records.ts:15-29`); pest profiles are not farm entities |
| Alert subscription | no | no | no | Engine alerts appear read-only in the journal and alert list (`journal-panel.tsx`, `evidence-lists.tsx`); no bell or threshold-alert creation |
| Journal replay of pest events | partial | partial | no | Journal is local browser storage (`language.ts:78-153`); Manual history lists turns (`PlayScreen.tsx:1022-1039`) |
| AI decision trace | no | no | no | The AI screen is job configuration and logs (`AIScreen.tsx`); `RunDetail.tsx` offers replay, diff, timeline and transcript, not pest telemetry |

## Gaps

- No pest chip, pressure bar or threshold marker on the farm map or its selected-entity card; a student cannot see a rootworm problem without scouting and reading the Inbox.
- `scout_field` already returns `expectedLossPct`, `resistance`, `beneficialReleases`, `epidemiology` (pressure, threshold, degree days, forecast) and `advice`, but `primitiveDetails` drops every nested object, so the student gets one prose line and an 8 kB raw JSON blob.
- No treatment compare, so $26/acre, 75% efficacy, 25% maximum loss and the resistance delta are never shown beside the beneficial or wait options.
- No resistance meter or history; the tank-mix +0.05 warning has no visible consequence.
- No harvest attribution: lot grade and sale price exist, but nothing links a rootworm outbreak to the settled number.
- No pest encyclopedia or field history; Records cannot stand in because pest profiles are catalog constants, not farm state.
- No alert subscription and no automation entry ("alert when any corn field crosses threshold") in the plan queue.
- No empty state ("No corn fields scouted yet") and no advisory styling that separates degree-day forecasts from cash.

## Proposed UX

- **Field health card** (`selected-entity.tsx`): under the summary, a chip row of active problems ("Rootworm · 62 · Treat", icon + word + colour). A chip opens the pest drawer; a clean field shows "No pest problems - scout to check".
- **Pest detail drawer** (new `PestDrawer` dialog): header with field, crop and stage; a 0-100 pressure bar with a threshold notch and status word (Low / Watch / Treat / Outbreak); a stage-window strip ("vulnerable now" / "closing in N days" / "too late"); a weather risk line; and an **Advisory forecast** panel with degree days to date, the 550 target and a text summary, explicitly "not a loss estimate".
- **Treatment compare** inside the drawer: three cards - Spray ($26/acre, 75%, resistance +), Beneficial release (cost, suppression, resistance-safe), Wait (no cost, up to 25% loss). Each shows the projected pressure bar and resistance segments; the chosen card expands into the existing `ActionDialog` with a pest header.
- **Resistance meter**: four labelled segments (Fresh / Watch / Reduced / Resistant) plus a sentence such as "Two same-mode sprays tripled your resistance factor." Shown before the next spray.
- **Harvest attribution** on the lot row in Holdings and in the sale panel: "Rootworm cost this lot about X bu - estimate" beside the settled grade, with the basis in a tooltip.
- **Pest encyclopedia** at Records → Pests: host crops, stage window, threshold explanation, control cost, maximum loss, and links that open the drawer.
- **Alert bell** in the drawer toggles a threshold or stage alert; the resulting Inbox letter carries Scout and Open pest buttons.
- Primary flow: map tile → field card chip → drawer → compare → Treat → confirm with cost/window/PHI/resistance → journal sentence → harvest attribution → sale.

## Data and server needs

- `TurnContext.fields` carries raw engine records; add a typed `FieldPestView` projection per field: active and provisional problems, profile id/name/kind, pressure, threshold, stage and stage window, degree days and band, resistance and limit, beneficial suppression, last scout, and treatment economics (cost/acre, efficacy, max loss, PHI/REI).
- Add a `PestProfileView` list from the server's pest profiles for the drawer and encyclopedia; do not expose internal formulas.
- Add `LossAttributionView` per inventory lot: attributed loss in cents/bushels, counterfactual basis and settled grade.
- Protocol: `PestPressureView`, `TreatmentOptionView`, `ResistanceView`, `LossAttributionView`; extend `PreviewResult` or add a `sections` payload so a preview can return nested pest deltas instead of primitives only (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/pests/profiles`, `GET /api/sessions/:id/fields/:fieldId/pests`, `GET /api/sessions/:id/lots/:lotId/attribution`; previews stay on `POST /api/sessions/:id/preview`.
- Redactions: `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`); Records skips `market`, `climate` and `evidence` (`records.ts:15-29`), so scouting history and attribution must be projected deliberately rather than rebuilt from Records.

## Accessibility

- Keyboard path map → field chip → drawer → compare → Treat → confirm, with focus trapped in the drawer and returned to the chip on close.
- The pressure gauge is a `meter` with `aria-valuetext="Pressure 42 of 100, economic threshold 55"`; the resistance meter exposes each segment as text.
- Status uses icon + word + colour, never colour alone; the degree-day chart has a text table summary and honours reduced motion.
- Units are always labelled ($/acre, total $, bu, days); numbers use grouped thousands and a consistent cents format.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout a corn field, read pressure against the threshold and choose a treatment without opening the raw payload.
- [ ] The preview shows $26 × acres, the application window, PHI and resistance risk before confirmation.
- [ ] The degree-day forecast is visibly advisory and never shown as money lost.
- [ ] A beneficial release visibly suppresses the same pressure and does not raise resistance.
- [ ] Repeated same-mode sprays raise a visible resistance penalty.
- [ ] An untreated outbreak lowers grade or bushels, and the lot's sale price reflects it at every outlet.
- [ ] Every rejection is specific, non-destructive and suggests the next valid action.
- [ ] The AI cockpit can explain why a treatment was or was not worth it.

## Core dependencies (out of scope)

- Rootworm pressure math, degree-day accumulation and the 550-degree-day band (advisory-only today).
- The economic-threshold formula and how it feeds vertebrate pressure floors.
- Resistance constants and beneficial/wildlife suppression values.
- Whether the loss reaches lot grade and every sale outlet; the frontend must show the settled number, not assume it.
- Season scoring and the price simulation behind the final sale.
