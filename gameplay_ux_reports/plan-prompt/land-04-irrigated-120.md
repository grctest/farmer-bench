# Irrigated 120 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-04-irrigated-120.md` against the current FarmBench dashboard.

## Verdict

Partially supported - water-right, pivot, irrigation scheduling and winterisation tools all exist, but there is no parcel card, water-right card, stage schedule, freeze countdown or burst-pipe repair flow in the dashboard.

## What the prompt asks for

- Present the premium irrigated parcel: A+ soil, pivot feature, high price and high rent.
- Make water the central resource: water rights secured, irrigation scheduled by stage, pivot maintained.
- Show the seasonal deadline: winterisation before the freeze, with a visible countdown.
- Let a burst pipe be a costly, repairable event, not a silent loss.
- Keep the economics honest: the premium price is paid for a reason, and the reason must be visible.
- Guided Farm: irrigated parcel card with `A+ soil` and `Pivot` chips, `Irrigation` card in the field drawer, `Winterize pivot` alert with a countdown, burst-pipe event in the Inbox, water-right status card.
- Manual: `More tools` -> `Water` -> `Irrigate` / `Winterize` / `Inspect pivot`, a water-right form and field drawer tabs.
- AI cockpit: an irrigation view with stage weights, pivot runtime, water use and scheduling decisions.
- Water-right card, irrigation card, stage schedule, pivot panel, freeze countdown, history and zones, auction row and quotes, warnings and specific failures.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| View A+ parcel with pivot and premium price | partial | partial | partial | Parcel data exists in the observation, but no parcel card is rendered; `farm-map.tsx` shows fields only |
| Secure and inspect the water right | partial | partial | partial | `buy_water_right` and `get_water_status` (`water.ts`) are specialist tools; the status is inbox text, with no water-right card |
| Irrigate by growth stage and depth | partial | partial | partial | `irrigate_field` is a Guided chore; `schedule_irrigation` and `set_variable_irrigation` exist as specialist tools; no stage schedule or moisture display |
| Inspect and service the pivot | partial | partial | partial | `inspect_pivot` (`field-work.ts`) and `manage_water_ops` action `service_pivot` exist; condition and pressure appear only as inbox text |
| Winterise before the freeze with a countdown | partial | partial | partial | `winterise_irrigation` and `get_winterisation_status` exist; no countdown, deadline banner or freeze date is rendered |
| Repair a burst pipe | partial | partial | partial | `resolve_night_emergency` (`labor.ts`) handles `burst_pipe`; no Inbox event card or repair action is linked in the UI |
| Zone map and history | no | partial | no | `get_management_zones` and `get_zone_detail` are read tools with no view; the field observation carries zones |
| Auction, purchase and sale quotes | partial | partial | partial | `get_land_auctions`, `bid_on_land_auction`, `buy_land`, `sell_land` exist; `assetSales.parcels` has quotes but no panel is rendered |

## Gaps

- `src/_astro/src/game/view-model.ts` drops the field's irrigation state (`pivotUniformityPct`, winterisation, soil water, stage), so the premium ground has no identity.
- `src/_astro/src/game/action-catalog.ts` has `irrigate` but no `Winterize`, `Inspect pivot` or `Secure water right` chore; the deadlines that matter most on this parcel are buried.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show expected water use, stage need, rain forecast or the wind window before irrigation.
- `src/_astro/src/components/play/evidence-lists.tsx` renders deadlines as text rows; no freeze countdown or red-after-deadline state exists.
- Burst-pipe events surface as journal text at best; there is no repair card with acres and cost.
- The water-right status is not persisted anywhere visible in the UI; `get_water_status` must be re-run.
- No zone map, no stage strip and no irrigation history.
- The AI cockpit has no irrigation view.

## Proposed UX

- **Parcel card:** acres, `A+ soil`, `Irrigation pivot` chips, market value, rent, mortgage and tenure, plus a `why premium` line (`A+ soil, pivot and a water right`).
- **Water-right card:** right id, status (`Active`, `Pending`, `Needs renewal`), fields covered and the next step with a primary button (`Secure water right` / `Renew`).
- **Irrigation card (field drawer, Water tab):** stage name, recommended depth, days since last irrigation, soil moisture, pivot runtime and water used this season.
- **Stage schedule:** a strip of growth stages with suggested depth per stage and a `Today` marker.
- **Pivot panel:** condition bar, last service, pressure, coverage map and a `Winterize` button before the freeze.
- **Freeze countdown:** `First freeze expected Day 290 - winterize by Day 280`, turning to a red text state after the deadline with `Emergency winterise ($X)`.
- **Burst-pipe card:** `Pivot pipe burst on 20 acres - repair $X` with `Repair` and a stress warning if ignored.
- **Irrigation preview:** expected water use, stage need, rain forecast and wind window before confirming.
- **History and zones:** last four seasons and up to six zones with yield potential, as a table equivalent.
- **Auction row and quotes:** reserve per acre, A+ rent multiplier in words, bids, close day, and purchase/sale dialogs with costs.
- **Warnings:** `Water right pending - irrigation unavailable`, `Winterize within 5 days`, `Working the field may damage the pivot`.
- **Failure copy:** `No active water right - irrigation unavailable` offers to secure it; `The pivot is damaged` shows acres, cost and `Repair`; `Winterisation deadline missed - the pivot may burst` offers emergency winterise with cost; `This field is not planted - nothing needs water` offers another field.
- **AI cockpit:** an irrigation view with stage weights, pivot runtime, water use and each scheduling decision.

## Data and server needs

- Project parcel, auction and asset-sale data into `TurnContext` (`protocol.ts`); the observation already carries parcel resale quotes and land auction entries, while lease records are in the Records directory.
- Field detail: pivot condition and uniformity, winterisation status and deadline, soil moisture, crop stage, water used, plus irrigation window advice. `FieldObservation` already carries the winterisation deadline and irrigation window advice, and `manage_water_ops status` reports pivot uniformity, but no typed projection reaches the client.
- Water-right state (id, status, fields covered, renewal day) in the session context.
- Extend `PreviewResult.details` for irrigation, winterise and buy-water-right calls: water use, cost, stage need, days until freeze.
- Burst-pipe events should reach the Inbox with acres, cost and an enabling tool.
- Zone summaries and a history source for the past four seasons.
- `suggestions.ts` rules: water right pending, freeze countdown, pivot pressure low.

## Accessibility

- Water use shows litres, mm or acre-feet per the setting, with the unit.
- Stage and moisture states carry words as well as colour.
- The freeze countdown is text plus a date, not just a red bar.
- The coverage map has a table equivalent with acres and depth.
- Reduced motion keeps the pivot map static.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why A+ irrigated ground costs more than dry-land parcels.
- [ ] The water right, its status and the next step are visible before irrigation.
- [ ] Irrigation choices are tied to growth stage, moisture and weather, with water use shown.
- [ ] The winterisation deadline is visible and missing it has a real consequence.
- [ ] A burst pipe is an actionable repair, not a silent loss.
- [ ] Purchase, sale and water costs settle exactly once.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- Parcel catalog values, water-right rules, irrigation physics, soil moisture, stage weights, pivot failure and frost dates are engine-owned.
- Whether a pivot controller exists as an automation asset is a separate automation feature.
- A+ rent multipliers, auction bids and NAV are engine scoring.
- The setback and water permit rules around the pivot are engine and community rules.
