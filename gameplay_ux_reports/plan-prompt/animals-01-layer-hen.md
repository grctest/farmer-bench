# Laying-hen flock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-01-layer-hen.md` against the current FarmBench dashboard.

## Verdict

Partially supported - a student can buy, feed, treat, collect and sell through generic livestock forms, but there is no Poultry card, flock screen, egg view or lifecycle UI anywhere in the dashboard.

## What the prompt asks for

- Buy a 60-hen starter flock at a published per-head price, with housing chosen (coop vs coop + range) and the range egg premium shown before committing.
- A Poultry card on the farmstead map plus a Flock detail screen with a header (hens, age, condition/health, eggs/hen/day, range premium, bedding age, withdrawal) and Home, Feed, Health, Eggs, Lifecycle, Sell, History tabs.
- Housing capacity bar and siting-risk badges (predation, contamination, overcrowding); bedding age with a refresh action.
- Ration and water management with an adequacy meter and a warning for the switch-ration transition penalty.
- Collect eggs into inventory with dozens, grade, range premium, price preview and a sell-lot flow.
- Treatment/vet with a withdrawal countdown that visibly blocks sales.
- Lifecycle: set incubator eggs (21 days), place chicks, force molt with a production dip, cull spent hens with an age/condition/health quote.
- Manure from the flock visible in holdings and applicable to a field.
- Warnings before harm: heat wave, stale bedding, egg withdrawal, near capacity, HPAI/control zone; a persistent depopulation card.
- Every result and rejection in the journal/inbox in plain language with the next valid action.
- Chores as assignable work orders; an egg-collector machine card that never hides manual collection.
- AI cockpit flock view with tool calls, reasoning summary, state deltas and rejected-call codes.
- Tutorial chain, full keyboard path, non-color-only status, units, chart alternatives and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy hens with species, head and housing | partial | partial | partial | `action-catalog.ts` `buy-livestock` opens the generic `ActionDialog`; `buy_livestock` schema offers species/head/housing, but no per-head price or premium preview |
| Poultry card and Flock detail screen | no | no | no | `farm-board.tsx` renders herds as generic tiles; `selected-entity.tsx` shows only `species · head` and targeted action buttons |
| Flock header: eggs/hen/day, bedding age, withdrawal, premium | no | no | no | `view-model.ts` `herdTiles` keeps only id/species/head; the rich herd observation is discarded |
| Range-vs-confinement premium before housing | no | partial | partial | Housing is an enum in the `buy_livestock` form; no premium comparison is rendered anywhere |
| Feed ration and water with adequacy/penalty | partial | partial | partial | Guided "Feed a herd" fixes `action=feed`; `schema-form.tsx` renders raw fields such as `quantityKg` with no adequacy meter |
| Collect eggs and sell egg lots | partial | partial | partial | Generic "Collect products" and "Sell product" actions; no dozens, grade, premium or price preview |
| Treat / vet with withdrawal blocking sale | partial | partial | partial | "Treat a herd" exists; withdrawal is only explained after the fact by `WITHDRAWAL_ACTIVE` in `language.ts` |
| Lifecycle: incubate, chicks, molt, cull | no | partial | partial | `manage_poultry` exists in the engine but appears only as a "specialist" row in More tools / the Manual tool list |
| Manure visible and usable | no | partial | no | No manure action in the guided catalog; only whatever specialist tool is exposed |
| Warnings and persistent disease cards | partial | partial | no | Journal Alerts/Deadlines tabs render engine alerts; no flock-linked cards or actions |
| Chores, crew coverage and egg-collector machine | partial | partial | no | `workforce-panel.tsx` lists workers but no chore coverage; automation assets are not in the context |
| AI flock view with reasoning and deltas | no | no | no | `AIScreen.tsx` streams raw log lines; `RunDetail.tsx` transcript shows tool names and error codes only |
| Tutorial for the flock loop | partial | no | no | `tutorial.ts` only has generic "Tend an animal"; no poultry objectives |

## Gaps

- `src/_astro/src/game/view-model.ts` `herdTiles` collapses every herd to `{id,label,species,head}`. `TurnContext.herds` already carries `healthPct`, `feedReserveKg`, `productUnits`, `beddingDry`, `heatDanger`, `welfare`, `breeding`, `calvingDue` and more, so the dashboard is throwing away usable data.
- `src/_astro/src/components/game/selected-entity.tsx` is the only "detail" surface for a herd: one summary line and generic buttons. There are no tabs, gauges, badges, timeline or history.
- `src/_astro/src/game/action-catalog.ts` has no poultry verbs (incubate, place chicks, molt, cull, refresh bedding, shear, etc.); `manage_poultry` is reachable only through the "specialist" bucket and is labelled with its tool name in `tool-index-dialog.tsx`.
- `src/_astro/src/components/game/shop-dialog.tsx` Animals tab is a single "Buy livestock" button with no species cards, prices or housing premium.
- `src/_astro/src/components/game/action-dialog.tsx` preview is a generic dry-run summary (code, changed sections, primitive details). It cannot show cost, expected eggs, premium and risk.
- `src/_astro/src/components/game/journal-panel.tsx` only puts informational tools in Inbox; write results live in the client-side localStorage journal (`language.ts`) with no link back to the flock.
- `src/_astro/src/game/suggestions.ts` and `tutorial.ts` are crop-first and species-blind; no "collect and sell eggs" or "bedding stale" nudge.
- `src/_astro/src/components/game/farm-board.tsx` herd tiles are letter chips ("L"), with no species, capacity or alert state.

## Proposed UX

- **Poultry card (farm board):** a species-styled tile with hen count, age in days, health band, eggs today, bedding-age chip and an alert icon. Clicking selects the herd and opens the Flock screen.
- **Flock screen:** a two-column layout. The header keeps the always-visible facts (hens, age, condition, eggs/hen/day, range premium badge, bedding chip, withdrawal chip). A tablist runs Home, Feed, Health, Eggs, Lifecycle, Sell, History; each tab shows a one-line "what this does" hint.
- **Home:** housing option cards. "Coop" and "Coop + range" each show capacity, egg price and the premium delta; a confirm dialog previews cost and capacity. Siting badges show predation, contamination and overcrowding risk. Bedding row shows "9 days since change" with a Refresh button and its cost/labour preview.
- **Eggs:** today's eggs, dozens, grade, premium and price. Primary "Collect" and "Sell lots"; the sell dialog shows quantity, price and net before confirming.
- **Feed:** current ration card, adequacy meter, water demand, seasonality note. "Switch ration" opens a dialog that states the transition penalty before it can be applied.
- **Health:** condition/health gauges, disease cards, treatment log, withdrawal countdown and a primary "Call vet". While withdrawal is active the Sell tab and Sell buttons are disabled with "5 days remaining".
- **Lifecycle:** horizontal stage timeline (incubator -> chick -> pullet -> laying -> molt -> spent) with the current stage highlighted and a countdown per stage; buttons to set incubator eggs, place chicks and force molt.
- **Sell:** cull-recommendation card ("405 days, condition 2, health 68 - quote 150¢/head"), quote table and a confirm dialog.
- **Flow after any action:** the dialog closes into a result strip (cash/inventory deltas), a journal line and an inbox entry; the flock card updates. "Add to plan" remains available for multi-step chores.

## Data and server needs

- `TurnContext.herds` already contains most flock state. Add a typed `HerdDetail` projection (or `flocks` block) exposing egg production, range premium, bedding age, withdrawal clocks, lifecycle stage, capacity and cull quote so the client does not have to guess key names.
- Add `automationAssets` (kind, condition, rule, target, power) and a `power` block to `TurnContext` for the collector card.
- Extend `PreviewResult.details` for livestock previews with cost, expected eggs, premium, risk and withdrawal; keep `changedSections`.
- Make write results appear in `InboxEntryView` (or add a `results` list to `SessionDetail`), not only in the local journal.
- Add a `GET /api/sessions/:sessionId/herds/:herdId` route (or embed `herdDetail` in `SessionDetail`) so the flock screen can deep-link and refresh.
- Keep `redactSeeds` as is; ensure health/withdrawal fields survive redaction.

## Accessibility

- Keyboard path: farm map -> Poultry card -> tablist (arrow keys, Home/End) -> action -> dialog. `useFocusTrap` already traps `ActionDialog`; restore focus to the invoking button on close.
- Never color-only: premium, withdrawal and bedding each carry an icon plus text ("Withdrawal: 5 days").
- Units everywhere with tabular figures: "51 eggs / 4.25 dozen / 320¢ per dozen".
- Charts (lay curve, history) need a text summary and a data-table toggle.
- Respect `prefers-reduced-motion` for the egg-count and `fb-rise` animations; day advance must never be a long animation.
- Plain 8th-grade copy; jargon (HPAI, molt, withdrawal) in tooltips.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Range premium and the confinement alternative are shown before housing is chosen.
- [ ] Stale bedding is visible with days elapsed and an enabling action before health falls.
- [ ] Treatment withdrawal blocks Sell and states the days remaining.
- [ ] A heat warning appears before mortality rises, with an action the player can take.
- [ ] The lifecycle timeline shows current stage, next stage and days remaining.
- [ ] Manure is visible in holdings and can be applied or sold.

## Core dependencies (out of scope)

- Lay, mortality and molt curves, heat-stress coefficients and the egg-premium math are engine calibration; the UI only needs stable numbers.
- Natural HPAI draws and control-zone enforcement are engine rules; the UX assumes the engine reports them as events with indemnity and a blocked-sale state.
- Egg/spent-hen market prices and outlet grading rules are catalog/engine truth.
- Predation modelling and pasture state come from the environmental systems.
