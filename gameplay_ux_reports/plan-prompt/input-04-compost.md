# Compost - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-04-compost.md` against the current FarmBench dashboard.

## Verdict

Partially supported - compost can be applied through the Guided `Apply soil amendment` chore and its active effects can be read via `get_amendment_status`, but there is no amendment card, active-effect list, stacking meter or expiry notice.

## What the prompt asks for

- Present compost as a soil amendment with a clear profile: what it gives, how long it lasts and what it costs.
- Let the player buy it, apply it, and then see it as an active effect on the field, not a one-off receipt.
- Show the slow-release nature: benefits accrue over the season rather than on application day.
- Keep stacking honest: how many amendments are active and how much headroom remains.
- Connect the amendment to the harvest and to the field's long-term quality.
- Guided Farm: `Amendments` section in the field drawer, `Compost` card in Shop > Inputs, `Build organic matter` suggestion, active-amendment chip on the field card.
- Manual: `More tools` -> `Nutrients` -> `Apply soil amendment`, amendment picker with profile and duration, field amendment list.
- AI cockpit: a soil-amendment timeline with product, cost, effect and remaining days.
- Amendment card with effect rows, duration and price per acre; active list with duration bar; stacking meter; comparison drawer; history; empty state.
- Before/during/expiry/harvest feedback, tutorials, work-order handling, accessibility.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare compost with other amendments | partial | partial | no | `apply_soil_amendment` (`soil-amendments.ts`) takes a fixed `amendmentId`; the Guided dialog renders it as a generic select with no profile, duration or price |
| Apply compost to a field | partial | partial | partial | Guided chore `Apply soil amendment` -> `apply_soil_amendment`; the engine buys and applies in one call and charges the fertilizer account |
| View active amendments and remaining days | partial | partial | no | `get_amendment_status` returns `records`, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa`; the output is inbox text in `inbox-card.tsx` |
| Stacking meter (slots and uptake cap) | no | no | no | No UI reads the cap; `amendmentCount` exists in `FieldObservation` (`observe.ts`) but is dropped by `view-model.ts` |
| Duration bar and expiry warning | no | no | no | No duration UI; expiry is engine state, not surfaced anywhere |
| Effect visible on the field card | no | no | no | `selected-entity.tsx` shows only crop/stage/acres; field water-holding and N credit are in the observation but not projected |
| Harvest comparison with field history | no | no | no | No season report in Guided Farm; `RunDetail.tsx` shows the final score only |
| AI amendment timeline | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/game/view-model.ts` drops `amendmentCount`, water-holding and nitrogen-credit effects; the field card cannot show that compost is active.
- `src/_astro/src/components/game/action-dialog.tsx` presents the amendment as a bare select. Because the engine tool both buys and applies, the single confirm moves cash and soil at once with only a generic dry-run preview.
- `src/_astro/src/components/game/shop-dialog.tsx` has no amendment shelf or profile cards; compost is not visually distinguished from seed or feed.
- `src/_astro/src/game/suggestions.ts` has no organic-matter suggestion, and `tutorial.ts` has no amendment objective.
- There is no stacking meter, no expiry notice, no history and no comparison drawer.
- `get_amendment_status` is a read tool: its output is informative but inert in the inbox, with no link to renew or compare.
- The AI cockpit has no amendment view.

## Proposed UX

- **Amendments section (field drawer, Soil tab):** a list of active amendments, each with a duration bar (`Day 20 of 365`), an effect summary (`Nutrient uptake +6% · Water holding +8% · Slow N 12 kg/ha`), and an `Expires before next planting` warning chip.
- **Amendment card (Shop > Inputs > Amendments):** name, source line, three effect rows, `Lasts 365 days`, `$42/acre`, and an `Apply` button that opens a preview with acres, total cost, slots after and cap status.
- **Stacking meter:** `3 of 6 amendment slots used - uptake factor 1.06 of 1.20` with a bar and a caption (`More amendments stop helping past the cap`).
- **Comparison drawer:** compost vs biochar vs biologicals on price, duration and effect, as a real table with keyboard navigation.
- **Application flow:** choose field -> choose amendment -> preview cost, effect, duration and slots -> confirm -> a journal line and an active chip appear on the field card.
- **Expiry handling:** an Inbox note `Compost on Field 2 expires in 14 days` with `Renew` (prefilled application) and `Let it lapse`.
- **During the season:** the duration bar shrinks and the effect appears in the field's water-holding and nutrient readings.
- **At harvest:** a comparison card against the field's own history, not a scripted ideal.
- **Empty state:** `No amendments on this field yet` with a `Compare amendments` button.
- **Manual:** an `Amendments` group with `Apply`, `View active`, `Compare` and `History`, reusing the same panel.
- **AI cockpit:** a soil-amendment timeline with product, cost, effect and remaining days.

## Data and server needs

- Project amendment records with start day, expiry, effect values and slots used from the field observation into a typed `TurnContext` block (`protocol.ts`).
- Add amendment profiles (name, duration, effects, price per acre) to the product/amendment projection; today `apply_soil_amendment` exposes only an id.
- Extend `PreviewResult.details` for `apply_soil_amendment`: cost, effect, duration, slots after and cap status.
- Inventory or amendment-stock projection if amendments are stocked rather than bought on application.
- A history source for past amendments and harvest results (run report or new projection).
- Player-facing expiry notices: engine alerts can feed the inbox, or the UI can derive them from expiry days.
- `suggestions.ts` and `tutorial.ts` rules for `Build organic matter`.

## Accessibility

- Effect rows are text summaries, not icons alone.
- Duration is shown in days and as a bar; the bar has an accessible name and value.
- Prices show per acre and total, with units.
- The comparison drawer is a real table with headers and keyboard navigation.
- Reduced motion keeps duration bars static per tick.
- Chips for `active`, `expiring` and `expired` are colour-blind-safe and carry text.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what compost does, how long it lasts and what it costs.
- [ ] An applied amendment appears on the field with a running duration and can be found again later.
- [ ] The stacking meter shows slots and the uptake cap before the player commits.
- [ ] Expiry produces an actionable notice, not a silent disappearance.
- [ ] The harvest report compares the treated field with its own history.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- Amendment profiles, effect sizes, duration, stacking caps and nutrient-credit maths are engine-owned.
- Whether compost is a catalog SKU or an engine profile is a catalog decision; the UI must not promise a purchasable item that does not exist.
- The 365-day duration and its persistence across the year boundary are engine state.
- Harvest-to-amendment attribution depends on engine result data.
