# River surface right - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-02-river-surface-right.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The river right can be bought and a field can be irrigated through the Guided chore, but there is no river gauge, source comparison, drought cutoff state, right card or acreage explanation anywhere in the dashboard.

## What the prompt asks for

- Present the river right as bigger but less reliable than the well: high flow and annual limit, lower reliability, cheaper energy.
- Make the drought cutoff tangible with a gauge, a drought band and a plain "the river is low" state before committing.
- Teach the acreage gate: a right covers acres and a larger field is refused.
- Show surface-water setbacks and the penalty for over-application near the bank.
- Keep the `WR-<field>` right's expiry, remaining volume and energy tariff in view.
- Carry the cold-season duties: winterisation and burst repair.
- Offer source comparison in the irrigation dialog and a `River` row on the Water card.
- Suggest "the river is running high - irrigate the north field cheaply" and explain a refused pass.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| River header: flow, limit, reliability, tariff, condition, status | no | partial | no | `get_water_status` returns source rows with `reliabilityPct`, `availabilityFactor`, `reliableFlowLpm`, `costCentsPerMl` (`src/farmbench/tools/registry/water.ts:112`); no header renders it |
| River gauge and drought band | no | no | no | `droughtSeverityForState` is used in the observation (`src/farmbench/engine/observe-alerts.ts:2960-3015`), but no gauge or band is projected to the client |
| Right card `WR-<field>` with expiry and remaining ML | no | partial | no | Right is a record id only (`src/_elysia/app/src/sessions/records.ts:45-62`); `buy_water_right` can renew (`water.ts:256`) |
| Source comparison (river vs well) | no | partial | no | `irrigate_field` has no `source` input; the engine resolves rights (`src/farmbench/engine/crop-operations.ts` irrigation path); the observation's `sources` list is not rendered |
| Acreage gate with a clear refusal | no | partial | no | `buy_water_right` validates `acres > field.acres` (`water.ts:337-344`); the reason appears only in a tool result line |
| Drought cutoff explanation | no | partial | no | `waterSourceDroughtAvailability` returns 0 above the cutoff (`src/farmbench/catalog/water.ts:60-90`); surfaced only as an alert or inbox text |
| Setback map | no | partial | no | `set_field_setbacks` (`water.ts:531`); no map or distance readout |
| Winterisation / burst state | no | partial | no | `get_winterisation_status` (`src/farmbench/tools/registry/infrastructure.ts:540`), `repair_burst_pipe` (`600`); alerts only |
| Energy cost before a pass | no | partial | no | Energy tariff is catalog data; the generic dialog preview cannot price `water`-domain calls (`src/farmbench/tools/registry.ts:218-230`) |
| Journal/inbox receipt naming the source | partial | partial | partial | Local journal lines (`src/_astro/src/game/language.ts:132-153`); inbox only takes informational results (`src/_elysia/app/src/sessions/manager.ts:830-880`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No river entity in Guided Farm.** `FarmBoard` has field, herd and building tiles only (`src/_astro/src/components/game/farm-board.tsx:44-216`); there is no River row, gauge or drought chip.
- **The drought cutoff is invisible until it bites.** The catalog returns zero availability above the cutoff (`src/farmbench/catalog/water.ts:60-90`), but the player cannot see the band or the remaining deliverable water before opening a tool.
- **No source choice in the pass.** `Irrigate a field` (`src/_astro/src/game/action-catalog.ts:92-100`) derives only `mm`, `machine_id` and `operator`; there is no well-vs-river selector, so the "clever source switch" the prompt wants cannot be expressed.
- **Acreage refusal is a code, not a lesson.** `buy_water_right` rejects over-acreage (`water.ts:337-344`), but the refusal arrives as a one-line tool envelope in the journal with no acreage comparison or fix button.
- **The right is invisible in Records.** The generic record list shows the id, not acres, expiry or remaining volume (`records-dialog.tsx:76-105`).
- **No 7-day water outlook.** The weather card shows temperature and rain only (`src/_astro/src/components/play/weather-card.tsx`), so "the river is running high today" has no forecast context.
- **Burst and winterisation are tool names.** Both are reachable only through More tools in Guided Farm.

## Proposed UX

- **River row on the Water card:** `River right · 420 LPM · 80 ML/yr · 75% reliable · 11¢/kWh`, a status pill (`Flowing`, `Drought-limited`, `Unavailable`, `Winterised`, `Burst`) and a compact gauge: a horizontal scale with a marker plus a text band (`normal`, `low`, `critically low`) and `Today's available share: 62%`.
- **River detail dialog:** header, gauge card with one plain sentence ("Dry spell: the river is at 62% of normal flow and will be cut off if the drought deepens"), right card, and the same `Irrigate`, `Winterise`, `Repairs`, `Setbacks` tabs as the well.
- **Source comparison in the irrigation dialog:** two columns, `River` and `Well`, each with reliability in words ("usually delivers about three years in four"), tariff, deliverable mm today and estimated cents. The cheaper column is labelled `Cheaper today` in words, not just colour. A footer line names the binding limit (`annual limit`, `daily capacity`, `drought cutoff`, `burst`).
- **Acreage mismatch drawer:** on refusal, show `This right covers 40 acres - Field 5 is 55 acres` with `Increase the right` (slider capped at field size) and `Choose another field`.
- **Setback panel:** a simple field diagram with river, ditch and field outline and the minimum distance in metres; an application-rate warning appears when the rate exceeds the bank limit.
- **Primary flow:** (1) the Water card shows the river band and `12.6 ML left`; (2) the player opens it and chooses `Irrigate`; (3) the dialog compares sources and previews mm, litres, kWh, cents and the annual limit after; (4) confirm; (5) the gauge and right card update and the journal names the source; (6) the next dry week the suggestion card offers the cheaper source.

## Data and server needs

- Add the typed `water` projection described for the well card: per-source catalog values, drought band/severity, rights with `acres`, `expiryYearIndex`, `remainingLitres`, per-field `waterBudget` and `sources`.
- Include the river gauge inputs (`availabilityFactor`, `deliverableLpm`, cutoff) so the UI can explain the cutoff rather than showing a bare number.
- Add a `source` argument to `irrigate_field` (or expose the engine's source resolution result) so the comparison is honest; if the engine cannot choose per pass, say so in the UI.
- Return typed refusal data for `buy_water_right` (`fieldAcres`, `rightAcres`, `requiredCents`, `cashCents`) and render it as a fixable checklist row.
- Post write-action receipts to the inbox, not only informational tool results.

## Accessibility

- Keyboard path map -> Water card -> river -> dialog -> source column -> confirm, with focus trapped and returned.
- Drought bands and source recommendation use text plus icon; the gauge has a numeric label.
- Reliability is written in words as well as `%`; every number has a unit and tabular figures.
- The comparison has a text summary above the two columns for screen readers.
- Reduced motion: the gauge does not animate.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy a river right and irrigate a field without reading JSON or a tool name.
- [ ] The river's size and reliability advantage over the well are shown before purchase.
- [ ] The drought state and its effect on today's water are visible before confirming.
- [ ] A field larger than the right's acres is refused with the acreage and the fix.
- [ ] Energy cost in cents is shown before every pass.
- [ ] The cheaper source is identified for the current day with a reason.
- [ ] A burst pipe blocks and can be repaired from the banner.
- [ ] A rejected pass changes nothing.

## Core dependencies (out of scope)

- River flow, reliability, drought cutoff and tariff are catalog and weather-engine values (`src/farmbench/catalog/data/water/water.json`, `src/farmbench/catalog/water.ts`).
- Source-selection ordering (cost, reliability, id) is engine logic; the UI only explains the outcome.
- Setback distances and burst events are engine rules.
- Crop water-stress response is engine calibration.
