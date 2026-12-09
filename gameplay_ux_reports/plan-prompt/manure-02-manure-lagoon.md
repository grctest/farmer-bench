# Manure lagoon - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-02-manure-lagoon.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `manage_manure` registers and reports a lagoon, pumps/hauls and applies compost, and `apply_manure` spreads to fields, but there is no lagoon card, level gauge, spill forecast, construction-review notice or compliance panel.

## What the prompt asks for

- The lagoon large but not infinite: capacity, inflow, level and a spill forecast.
- Its overflow fine as the largest of any storage - a headline event, not a rounding error.
- The pump-and-haul rhythm and the land needed to take the volume.
- Construction review as a real gate at 1,000 animal units, with a notice mapped to a filing action.
- Setbacks and the winter ban before every spread.
- Compliance visible: MMP status, fees, deadlines, next action.
- Guided Farm Lagoon card, pump suggestion, level inbox card, construction-review notice.
- Manual Manure tools and Barn/Compliance records.
- AI trace of pump/spread/file decisions with level and cash consequences.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Register lagoon and view level | partial | partial | no | `manage_manure` register/status via specialist tool (`action-catalog.ts:624-640`) or tool list (`PlayScreen.tsx:667-792`); output is text |
| Level gauge and spill forecast | no | no | no | No storage entity on map or in Holdings (`farm-board.tsx`, `holdings-card.tsx`) |
| Pump / haul | partial | partial | no | `manage_manure` action `haul`; generic schema form (`schema-form.tsx`) |
| Spread with gates | partial | partial | no | `apply_manure` specialist tool with setback args (`src/farmbench/tools/registry/manure.ts:762-768`); no gate preview |
| Construction review notice and filing | no | no | no | No notice surface; the inbox shows tool text only (`journal-panel.tsx:198-241`) |
| MMP / fee / deadline | partial | partial | no | `get_mmp_status`, `file_report` tools (`compliance.ts:480,775`); generic deadline list (`evidence-lists.tsx:272-356`) |
| Overflow fine visible | no | no | no | No storage state in the UI |
| AI decisions trace | no | no | partial | AIScreen launches jobs and shows logs (`AIScreen.tsx:572-674`); the run transcript is post-hoc (`RunDetail.tsx:591-607`) |

## Gaps

- No lagoon card, red-band gauge, days-to-full or spill forecast strip.
- The "largest manure fine in the game" consequence is never stated in the UI.
- Construction-review threshold is invisible; there is no notice card or "Prepare report" action.
- The spread dialog cannot show setback pass/fail, winter status, rate cap or nutrient preview.
- Pumping has no mass reconciliation between lagoon level and field nutrients.
- Compliance is a bare deadline row with no AU count, fee or filing action.

## Proposed UX

- **Lagoon card** in the Manure hub: wide level gauge with a red band, capacity, percent full, days to full, overflow fine, condition, and Pump / Spread buttons.
- **Spill forecast strip**: a seven-day projection ("at this inflow you spill in 9 days") with the pump action beside it and a text table alternative.
- **Spread dialog**: field picker, gate list (water/well/house distances, winter ban), agronomic rate cap, nutrient preview and cost; Confirm disabled with the failing reason.
- **Construction review card**: "1,000 animal units reached - construction review required", deadline and Prepare report.
- **Compliance card**: MMP required/exempt, filing status, annual fee, next deadline, File / Pay.
- **Empty state**: "No manure storage yet. A lagoon suits a large herd that can pump and has land for the volume."
- Primary flow: level notice -> pump/spread -> gates and cost -> level drops, field rises -> compliance calendar.

## Data and server needs

- Add `ManureStorageView` with kind-specific bands (lagoon spill forecast, construction-review threshold) to `TurnContext`; storage state lives in `state.extendedSystems.manureStorage` but is not projected in `observation.ts`.
- Protocol: `LagoonView`, `SpillForecastView`, `ConstructionReviewView` in `protocol.ts`; routes `GET /api/sessions/:id/manure/storage/:id`.
- Gate results and nutrient credit need to be in `PreviewResult.details` (`protocol.ts:690-698`).
- `records.ts` skips `events` and `evidence` (`records.ts:15-29`); storage and permit data need explicit projection rather than Records scraping.
- `redactSeeds` (`observation.ts:22-36`) is not relevant here.

## Accessibility

- The gauge carries a number and a word, never color alone.
- The spill forecast has a text sentence and a table.
- Setback results are a labelled list as well as a map.
- Units are kg, tonnes and gallons-equivalent on hover.
- Reduced motion stops the liquid animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Level, days to full and overflow fine are visible before a spill.
- [ ] The construction-review threshold produces a notice with a filing action.
- [ ] Setbacks and the winter gate are shown before every spread.
- [ ] A spill posts one fine, stays visible in the journal, and a refused action changes nothing.

## Core dependencies (out of scope)

- Capacity, per-kg cost, overflow fine, inflow and compost shares are engine constants.
- Construction-review thresholds, MMP fees and penalty rules are server-side compliance.
- Setback distances, winter dates and nutrient effects are engine rules.
- A field-scout facility read is not exposed today; the UI shows the barn card until it is.
