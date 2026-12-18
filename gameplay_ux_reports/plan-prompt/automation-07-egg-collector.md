# Egg collector - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-07-egg-collector.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine publishes the collector profile (3,200,000¢ capital, 200,000¢/yr service, 2 kW, 200-head gate, 1.25 h/day saved with 0.5 h still required, `overnight_work_continuation`) (`src/farmbench/engine/automation-profiles.ts:129-139`), and the nightly notice "Automatic collector gathered N eggs" with a contamination warning for floor eggs (`src/farmbench/engine/automation-effects.ts:334-341`). The Animal-care wizard and layer desk already know eggs and flock tasks (`src/_astro/src/components/game/animal-care-wizard.tsx`, `src/_astro/src/game/herd-plan.ts`), and the generic automation card/log show condition, rule, target, labour and last run (`src/_astro/src/components/game/equipment-desk.tsx:2310-2452`, `:2585-2647`). But the player-facing loop is absent: there is no morning egg card in the inbox with dozens, grade and price, no buyer picker with the withdrawal gate and days remaining, no dozen conversion from the engine's egg count, no 200-hen preview, and no receipt. The generic `overnight_work_continuation` summary never mentions eggs (`src/_astro/src/game/automation-plan.ts:717-718`), so a bound collector reads as a generic night job.

## What the prompt asks for

- Output shown as a real egg lot: ~0.08 dozen per hen, valued at the market egg price.
- Flock-size gate: 200+ hens before it pays.
- Daily loop: collect overnight, grade in the morning, sell when price and withdrawal allow.
- Upkeep: 2 kW, condition wear, 200,000¢ service.
- Withdrawal gate intact: eggs from a treated flock remain unsellable even if collected.
- Collector card, morning egg inbox card, flock link, power card, empty state.
- Buy/bind/service/sell-eggs/sell-asset actions with previews and receipts; buyer picker by name.
- Warnings: scale not met, no flock bound, no power, worn out, withdrawal active, storage full.
- AI cockpit: lots created and whether the model sold or held them.
- Accessibility: condition/withdrawal/power as text+icon, tabular dozens/prices/dates, Escape with discard guard, 360 px stacking, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Collector card (condition/10%/2 kW/rule/flock/last run) | partial | partial | no | `equipment-desk.tsx:2310-2452`; gauge `:2379-2390`; kW `:2370-2372` |
| Nightly egg tally notice | partial | partial | no | engine "gathered N eggs" `automation-effects.ts:334-335`; log `automation-plan.ts:381-421` |
| Morning egg inbox card (dozens, grade, price) | no | no | no | inbox cards exist (`components/play/inbox-card.tsx`) but no egg lot view |
| Dozens conversion / 0.08 per hen | no | no | no | engine publishes eggs, not dozens (`automation-effects.ts:335`) |
| Buyer picker with market price per dozen | no | no | no | no egg sale surface; buyer cards exist for grain (`buyer-card.tsx`) |
| Withdrawal gate with days remaining on Sell | partial | partial | no | generic sale gates exist (`sale-gate-banner.tsx`); no egg-specific button state |
| Flock link / bound flock by name | partial | partial | no | `targetId` only `equipment-desk.tsx:2394`; flock picker `entity-options.ts` |
| 200-hen gate and cap preview | no | partial | no | profile `automation-profiles.ts:136-139`; gate on refusal only |
| Service 200,000¢ / power 2 kW | partial | partial | no | Service button `equipment-desk.tsx:2416-2431`; kW `:2370-2372` |
| Labour 1.25 h saved / 0.5 h kept | partial | partial | no | header `equipment-desk.tsx:2331-2335`; asset `:2396-2403` |
| Egg-specific rule summary | no | no | no | `overnight_work_continuation` generic `automation-plan.ts:717-718` |
| Empty state with cost and 200-hen gate | no | no | no | generic `equipment-desk.tsx:2184-2187` |
| AI lots created / sold vs held | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |
| Contamination / floor-egg warning | partial | partial | no | engine notice `automation-effects.ts:341`; no UI enabling action |

## Gaps

- No morning egg card and no dozens. The engine says "gathered N eggs" (`automation-effects.ts:335`); the inbox has no egg lot projection with dozens, grade or market price per dozen. No 0.08-per-hen readout exists anywhere.
- No sale surface for eggs. The prompt's buyer picker, "48 dozen × price = net" preview and withdrawal-disabled Sell with days remaining have no counterpart; generic sale gates (`sale-gate-banner.tsx`) are not wired to an egg lot.
- No catalog-authoritative price reading. Other desks label prices and staleness (e.g. the fish-pond prompt's concern and `market-depth.tsx`); the egg lot has no price card, so "price not available" cannot be said distinctly from 0.
- Withdrawal not joined to the collector. `herd-plan.ts` knows flock withdrawal, but the automation card shows only rule/power/condition (`equipment-desk.tsx:2358-2413`); the morning card that should carry the chip does not exist.
- The generic rule summary hides the effect. `overnight_work_continuation` reads "Keeps a bound work order running through the Night" (`automation-plan.ts:717-718`) — no mention of eggs, grading or sale.
- Bound flock is an id. The card prints `Target: <id>` (`equipment-desk.tsx:2394`); the prompt wants the layer flock by name.
- No 200-hen preview, no empty state with cost, and no AI view beyond tool names (`decision-trace-panel.tsx:86-103`).
- Contamination notice has an enabling action in engine copy (`automation-effects.ts:341`) but no UI button to dispose the lot.

## Proposed UX

- **Poultry barn machine slot / Automation card** (reuse `equipment-desk.tsx:2339-2449`): "Automated egg collector · North layer flock", condition + 10% marker, 2 kW chip, rule chip with an egg-specific summary, "Last night: gathered N eggs (~M dozen)", "1.25 h/day saved · 0.5 h still needed", and a flock link that opens the layer flock screen.
- **Morning egg inbox card**: dozens, grade, market price per dozen with the unit, withdrawal chip, and a "Sell" action that is disabled under withdrawal with the reason on the button ("Sell blocked — withdrawal, 6 days left"). A missing price says "price not available," never 0.
- **Sell-eggs dialog**: buyer picker by name, dozens × price per dozen, the withdrawal state, cash before → after, and a receipt kept on the morning card until dismissed ("48 dozen × 2.10¢ = 100.80¢ — buyer: Elevator").
- **Buy/Bind/Service/Sell-asset dialogs**: capital 32,000.00, 200,000¢ service, 2 kW, 200-hen check (current hens vs 200), flock picker by name, cash before → after, receipts; sale unbinds the rule.
- **Warnings**: scale not met, no flock bound, no power, worn out, withdrawal active, storage full — each with a next-action button, and the floor-egg contamination notice gains a "Dispose lot" action.
- **Empty state**: "No egg collector. Hens lay every day; it costs 32,000.00 and needs 200+ hens."
- **AI cockpit**: job card with lots created and whether the model sold or held them, at level 0-1.

## Data and server needs

- Publish a morning egg lot projection with dozens, grade, market price per dozen, source of the price and withdrawal state; the engine currently publishes only egg counts (`automation-effects.ts:335`).
- Publish a dozen conversion or an explicit ~0.08 dozen/hen figure; do not let the UI invent the number.
- Publish an egg-sale chore with a buyer picker by name and a withdrawal-disabled state with days remaining; generic sale gates exist but are not joined.
- Publish the bound flock's display name on the asset row, not only `targetId` (`equipment-desk.tsx:2394`).
- Add an egg-specific plain-language rule summary to `RULE_SUMMARIES` (`automation-plan.ts:708-721`) distinct from the generic `overnight_work_continuation` text.
- Publish the 200-hen gate to the buy form from `automation-profiles.ts:129-139`, not only on refusal.
- Publish a disposal/relief action for the floor-egg contamination notice (`automation-effects.ts:341`).
- Redaction: flock ids are hover titles; labels are "North layer flock · 240 hens."

## Accessibility

- Keyboard path: Office → Equipment → collector card → buy/service/sell dialog; Escape with discard guard and focus return to the card or morning egg card (`action-dialog.tsx:264`, `:312-314`).
- Condition, withdrawal and power use text + icon; the withdrawal chip must say "withdrawal — 6 days left" in its accessible name.
- Dozens, prices and dates use `tabular-nums` with units; `MetricGauge` announces condition with its 10% target (`components/common/game-ui.tsx:138-202`, `:192`).
- Reduced motion disables any conveyor animation; at 360 px the card stacks and the buyer picker/Sell buttons keep 44 px targets; axe clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** hens lay eggs daily, eggs are gathered and graded, and eggs can be sold.
- **Likely misconception:** collected eggs are automatically sellable. A treatment withdrawal still blocks sale, so the morning card must carry the chip next to Sell (today there is no card).
- **First success:** collect overnight, find the morning egg lot with grade and price, sell it.
- **Teaching order:** morning gather → grading and market price → withdrawal gate → 200+ hens → power and service.
- **Safe practice:** appears when the flock passes 200 hens or the player first sells eggs; manual collection remains available through the layer flock chore.

## Usability risks

- **Selling eggs under withdrawal** - prevention: chip disables Sell with days remaining; recovery: "View withdrawal" opens the flock card.
- **Assuming a fixed egg price** - prevention: price shown is catalog/market and updates with it; recovery: lot card names the source.
- **Missing a stalled collector** - prevention: condition, power and rule on the card; recovery: each failure names the next action.
- **Unbound flock** - prevention: card shows bound flock or "none"; recovery: "Bind flock" from the error.
- **Trust risk — price missing read as zero** - prevention: "price not available" and Sell waits; recovery: lot card names the source when it returns.
- **A disabled Sell with no visible reason** - prevention: button reads "Sell blocked — withdrawal, 6 days left"; recovery: "View withdrawal."

## Emotional experience and pacing

- **Before:** hopeful — mornings could be easier.
- **During:** a pleasant routine as the tray fills and the price is read.
- **After:** a small daily win when the lot sells.
- **Peak and ending:** the first full morning egg card is the peak; the weekly egg revenue line is the ending. Remove grind — gathering should stop being a chore.

## Juice and feedback moments

- **Morning collection** (level 2): the egg tray fills and the dozen count posts on the inbox card; reduced motion: count update; sound: soft cluck, opt-in.
- **Egg sale** (level 1): the lot card posts dozens × price with the withdrawal chip cleared; reduced motion: final numbers; sound: none.
- **Collector stalled** (level 1): the card shows the reason with a fix button; reduced motion: same; sound: none.

## Open questions

- Is 0.08 dozen per hen intuitive, or should the UI show eggs per hen?
- Do students connect flock health to egg output before the first bad week?
- Should grading be automatic, or is it the interesting morning decision?

## Acceptance criteria

- [ ] A student can buy, bind and sell collected eggs without reading JSON or a tool name.
- [ ] Purchase and service show a preview and confirmation.
- [ ] Collected lots and sales appear in the journal/inbox and are inspectable.
- [ ] The egg price shown matches the catalog/market value; an unavailable price says so.
- [ ] Withdrawal blocks egg sale with days remaining; power loss or worn collector stops collection with a next action.
- [ ] The 200-head minimum and cap are enforced; labour saved/kept appear in the crew panel.
- [ ] Resale updates cash and NAV once; the sale receipt states dozens, price and buyer.
- [ ] The collector card shows the bound flock by name, 2 kW, rule state and condition with a text state.
- [ ] At 360 px the card and dialogs do not overflow and axe is clean with the sale dialog open.
- [ ] A test would fail if the withdrawal gate disappeared from Sell or a missing price read as zero.

## Core dependencies (out of scope)

- The 0.08 dozen/head yield, condition decay, power gating and egg grading are engine/catalog rules (`automation-effects.ts:334-341`, `automation-profiles.ts:129-139`).
- Flock production, health and withdrawal come from the livestock system; prices are catalog truth.
- Power comes from the power system; the UI reads the published seam (`power-panel.tsx:130-285`).
