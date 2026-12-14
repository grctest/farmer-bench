# Neighbour Orchard (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-02-npc-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work: Orchard's NAV row and an unofficial standings caption already render, but basis is never attributed to a neighbour, broker capacity does not exist, and the one model that lets NPC supply move basis is computed only inside `get_competitors` tool output.

## What the prompt asks for

- Make Orchard's influence legible: acreage and demand that shift the market basis and broker capacity, shown as attributed regional supply.
- Keep the NPC scripted and seeded: it never reads the live farm, and its published band is a range, not a leak of its private ledger.
- Show relative NAV beside the farm as an unofficial comparison, never mixed into the official board.
- Give the player responses: sell earlier or later, another broker or channel, store grain, or take the basis.
- Make determinism visible: the same seed and replay produce the same neighbour behaviour.
- Guided Farm: a Neighbours card on the market screen and a basis-change note in the sale.
- Manual: Market → Neighbours and Basis panels, broker detail with capacity, a More Tools competitor view, and the sale screen's basis line.
- AI cockpit: competitor rows in observation, the model's sell/store choice, and the resulting basis and NAV lines.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught, attributed or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orchard row with description, size band and enterprises | partial | partial | no | `competitorRows` keeps only NAV, standing and band (`competitor-plan.ts:50-69`); the Band column prints `not reported` (`neighbours-desk.tsx:450-452`) and array enterprises are dropped by the 14-scalar record cap (`records.ts:143-169`) |
| Relative NAV strip labelled unofficial | yes | yes | no | Every row carries the unofficial note (`competitor-plan.ts:71-116`) and the panel repeats the caption (`neighbours-desk.tsx:398-410`) |
| Basis detail with history and supply markers | no | no | no | `basisPanel` reads records of kind `/basis/` (`competitor-plan.ts:186-203`), but no basis entity is persisted, so the panel shows `No basis quotes reported` (`neighbours-desk.tsx:557-593`) |
| Basis attributed to Orchard in plain language | no | no | no | Basis is derived per buyer from standing and channel premium (`logistics.ts:354-400`); aggregate NPC supply moves a local basis only inside `clearSharedMarket` (`runner/competitors.ts:178-207`) |
| Broker capacity with NPC share | no | no | no | No broker-capacity model exists; `ElevatorView` carries elevator capacity only (`protocol.ts:744-757`) and brokerage is a fee (`markets.ts:158`) |
| Sale preview with base, basis and final price | partial | partial | no | The guided estimate lumps everything into `Grade / standing haircut` (`sale-estimate.ts:13-43`, `grain-sale-wizard.tsx:71-87`); the review ticket can itemize `basisCents` when the engine returns it (`settlement-preview.ts:54-70,148-190`) |
| Sell-versus-store decision support | yes | yes | no | `StoreOrSellCard` shows curve shape, implied carry and an advisory (`market-desk.tsx:337-433`, `market-teach.ts:158-257`) |
| Warning when basis moves between preview and confirmation | no | no | no | No quote version or stale check exists in the sale wizard or the market desk |
| Absent arena shown honestly | yes | yes | no | `No neighbours in this run.` (`neighbours-desk.tsx:402-404`) |
| Determinism visible | no | no | no | The arena is deterministic by design (`competitor-arena.ts:1-7`), but no screen shows the seed or a replay note |
| AI competitor rows, sell/store choice and NAV lines | no | no | partial | The cockpit is a log/timeline stream (`AIScreen.tsx:170-208`); the decision trace exists only on the evidence page (`RunDetail.tsx:553`) |

## Gaps

- Basis is a sale term, not a market line: it is derived per offer from buyer standing and channel premium (`logistics.ts:354-400`) and never persisted, so `Basis panel` is structurally empty and no basis history or supply marker can exist.
- The only model where NPC acreage moves basis is `clearSharedMarket` (`runner/competitors.ts:178-207`); it is invoked inside `get_competitors`/`get_shared_market` (`advanced-systems.ts:2817-2857`) and its `localBasisCents`, `totalNpcSupplyBu` and `farmSharePct` are never projected to the dashboard.
- Broker capacity has no backing model; the shared elevator arena is the only contested capacity, and the player's own reservation is dropped from the typed elevator slot (`protocol.ts:733-742` versus `observe-views.ts:1509-1519`).
- Orchard exists twice in the same Neighbours desk with different facts: a neighbour record (45 ac, pumpkin, `neighbours.json:17-28`) and a competitor record (180 ac, pumpkin/corn_early, `competitors.json:18-30`), and the relative table shows neither acreage nor enterprise.
- The relative NAV table includes the arena container as a pseudo-competitor (`sharedMarketId` is accepted as an id by `records.ts:96-110`) and repeats the same unofficial note on every row instead of adding information.
- No stale-basis protection: the guided preview is a frontend estimate and the engine re-quotes at settlement, with no version stamp or confirmation step (`sale-estimate.ts:12-43`).
- No fairness or determinism copy anywhere, though both are design-critical for a benchmark.

## Proposed UX

- **Market → Basis card** for the selected commodity: a headline basis with a direction arrow and day stamp, a compact sparkline of recent closes with labelled supply markers, and one sentence: "What this means for you: Orchard Ridge's acreage added supply, so the basis fell 12¢/bu." A "Show table" toggle exposes the same points as a table.
- **Fairness popover** on the card: "Neighbours are seeded actors. They never see your farm, their band is a published range, and the same seed reproduces the same behaviour." Show the run seed when `session.seedVisible` is true (`protocol.ts:585-586`).
- **Sale preview** in `GrainSaleWizard`: quantity × base price, the basis component with its reason, the buyer premium and the final net as separate rows; a `quote` badge on every pre-commit number and a `settled` badge after. If the basis changed since the preview, a dialog shows old versus new price and requires an explicit "Sell at the new basis" or "Cancel".
- **Broker/elevator capacity drawer**: a stacked bar of You / Hansen / Orchard / Prairie / Willow / unbooked with labelled segments, a table beside it, and the player's remaining share in units ("You booked 1,200 bu; 300 bu left").
- **Neighbours card on the market screen** (Guided): one row per neighbour with a one-line description, a size band, enterprise chips and relative NAV; Orchard's row links to the basis card.
- **Sell/store strip**: reuse `StoreOrSellCard` beside the basis card and add "Take the basis" (sell now at the quoted basis) and "Store" verbs, keeping the carry caveat already written (`market-teach.ts:232-257`).
- Primary flow: open the market → read the basis card and its supply note → tap the note to open Orchard's row → open a sale → compare sell-now versus store → confirm; the settlement ticket itemizes the basis actually received.

## Data and server needs

- `TurnContext.desks.market.basis[]`: `commodityId`, `day`, `basisCents`, `sourceNeighbourId?`, `supplyNote`, `direction`. Basis is not persisted today; the projection must publish the derived per-offer basis and a bounded history.
- `TurnContext.desks.market.sharedClearing`: `localBasisCents`, `totalNpcSupplyBu`, `farmSharePct` and `priceCents` from `clearSharedMarket` (`runner/competitors.ts:165-208`), with a `source: 'npc_arena' | 'seeded_regional_market'` label.
- `ElevatorSlotView`: add `ownerId` and `farmBookedUnits`, which the engine observation already publishes (`observe-views.ts:1509-1519`) but `ELEVATOR_SLOT_KEYS` drops (`observation.ts:249-256`).
- A competitor row projection with `name`, `description`, `acresBand`, `cropIds`, `standing`, `navCents` and `contractorCapacityPct`; the state holds these, but the record cap hides array fields (`records.ts:143-169`).
- Sale offer fields: `basePriceCents`, `basisCents`, `premiumCents`, `finalPriceCents`, and `quoteDay` or `quoteVersion` for stale detection.
- Redaction: publish bands and relative NAV only; never the NPC's hidden ledger, cash or exact private NAV beyond the public row.

## Accessibility

- The basis sparkline has a data-table twin and a one-line text summary of the latest move; markers are text-labelled, never colour-only.
- Bands are written as ranges ("180-220 ac") and relative NAV carries a text description ("+$120k · 1.3× your NAV").
- Prices are right-aligned tabular figures with units (¢/bu, $/bu); the quote/settled distinction is a word badge, not a colour.
- Tables are keyboard sortable with visible focus; capacity bar segments are focusable and expose owner, units and share as text.
- `prefers-reduced-motion` removes chart and count-up transitions while keeping the marker and final numbers (`juice.ts:8-22`).

## Player mental model and learnability

- **Prerequisites:** the student has sold a commodity once and has met the Basis glossary term (`glossary.ts:281-286`) or can learn it from the sale preview.
- **Likely misconception:** "basis is a random market factor", or "Orchard's band is its bank account". The basis card attributes the move in plain language and the fairness popover says the band is published, not private.
- **First success:** open a sale, read the basis line, follow the supply note to Orchard's row, and choose sell now or store with the reason visible.
- **Teaching order:** what basis is → who moves it locally → how much capacity is left → when to sell versus store.
- **Safe practice:** the sale preview and the sell/store card are read-only until confirmed, so a student can compare both paths without spending.

## Usability risks

- **Selling on a basis that moved since the preview** - prevention: the preview stamps its quote day and labels the basis component as a quote; recovery: the confirmation re-reads the basis and requires an explicit accept of the new price or a cancel.
- **Treating Orchard's band as a leaked ledger** - prevention: acreage is always a labelled range and never an exact figure; recovery: the popover explains that the band is published and private state is not exposed.
- **Reading relative NAV as a rank** - prevention: the strip is marked unofficial and excluded from the result card; recovery: the official leaderboard is a separate screen with no neighbour rows.
- **Assuming a neighbour caused the basis when the arena is inactive** - prevention: the supply note says "no neighbours this run" and falls back to generic market text; recovery: the basis card still explains the buyer-standing component.

## Emotional experience and pacing

- **Before:** curiosity - "why did my price move?"
- **During:** focus at the sell-or-store decision, with basis direction and remaining capacity in view.
- **After:** confidence when the settled price matches the preview, with the basis component itemized.
- **Peak and ending:** the moment a supply marker lines up with a basis move is the peak; the settlement ticket is the ending. Remove the feeling that prices are arbitrary.

## Juice and feedback moments

- **Basis marker** (level 1): the marker scales in once with its label; reduced motion: it appears static; sound: none.
- **Sale confirmed** (Guided Farm 2 / Manual 1 / AI cockpit 0): the realised price counts up to the exact settled value with the basis component visible and skippable; reduced motion: final values with a highlight; sound: register chime, opt-in.
- **Capacity shortage** (level 1): the remaining-share number is emphasized and an alternative broker or week is offered; reduced motion: same; sound: none.

## Open questions

- Do students learn basis faster from the sparkline or from the "what this means for you" sentence?
- Should the supply attribution name Orchard by default, or only when the player expands the marker?
- What is the smallest basis swing students notice, and does the preview need a direction arrow before that threshold?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see that a neighbour's supply affects the basis and broker capacity.
- [ ] Basis changes are attributed in plain language with a history view.
- [ ] The sale preview and confirmation show the basis actually received.
- [ ] Relative NAV is labelled unofficial and excluded from the score.
- [ ] Capacity shortages name an alternative.
- [ ] No hidden neighbour state is leaked and the arena is deterministic per seed.
- [ ] An absent arena is shown honestly.

## Core dependencies (out of scope)

- Basis formation, NPC seeded economics and arena advancement are core/runner-owned (`runner/competitors.ts`, `engine/competitor-arena.ts`); the UI reads what the arena publishes.
- A broker-capacity model does not exist; adding one is a core market design change, not a dashboard fix.
- Official-board versus neighbour reporting is a scoring-server concern; the UI cannot opt a neighbour into the board.

## Progress (2026-12-13)


- **Ledger:** Needs core work · core-deferred (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - Basis is a sale term, not a market line: it is derived per offer from buyer standing and channel premium (`logistics.ts:354-400`) and never persisted, so `Basis panel` is structurally empty and no basis history or supply marker can exist. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - The only model where NPC acreage moves basis is `clearSharedMarket` (`runner/competitors.ts:178-207`); it is invoked inside `get_competitors`/`get_shared_market` (`advanced-systems.ts:2817-2857`) and its `localBasisCents`, `totalNpcSupplyBu` and `farmSharePct` are never projected to the dashboard. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - Broker capacity has no backing model; the shared elevator arena is the only contested capacity, and the player's own reservation is dropped from the typed elevator slot (`protocol.ts:733-742` versus `observe-views.ts:1509-1519`). - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - Orchard exists twice in the same Neighbours desk with different facts: a neighbour record (45 ac, pumpkin, `neighbours.json:17-28`) and a competitor record (180 ac, pumpkin/corn_early, `competitors.json:18-30`), and the relative table shows neither acreage nor enterprise. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - The relative NAV table includes the arena container as a pseudo-competitor (`sharedMarketId` is accepted as an id by `records.ts:96-110`) and repeats the same unofficial note on every row instead of adding information. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - No stale-basis protection: the guided preview is a frontend estimate and the engine re-quotes at settlement, with no version stamp or confirmation step (`sale-estimate.ts:12-43`). - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - No fairness or determinism copy anywhere, though both are design-critical for a benchmark. - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
- **Human decision:** the report's own Verdict is Needs core work and the ledger agrees (core-deferred); NPC market design is parked. Re-run only after the market-design decision.
