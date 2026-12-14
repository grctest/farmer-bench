# Feedlot finishing (bought-in feeders) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/103-feedlot-finishing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - cattle can be bought, penned, fed, treated and sold through generic herd forms, and the herd page already shows average weight, feed reserve, withdrawal clocks and a sale block, but there is no Feedlot pen view, ration builder, bunk/heat readout, target-weight gauge or batch close-out.

## What the prompt asks for

- Buy feeders with class, weight, age, health and price visible before committing, and know the pen they will land in.
- House safely: capacity, bunk space, water and arrival standstill visible before the truck unloads.
- Feed for gain: build a complete ration, watch intake, heat and bunk space, and avoid a costly switch.
- Watch the pen: lame, sick, off-feed or crowded animals surface early with a reason and an action.
- Sell at weight: liveweight, grade, fees and the gate (withdrawal, movement certificate, standstill) on one ticket.
- Repeat the batch: close a pen, reconcile gain and margin, and start the next batch from what was learned.
- A Cattle card and a Feedlot screen with Pens, Feed, Health, Sell and History tabs; a pen card with head, average weight, days on feed and gain.
- Suggestion cards ("Pen 3 is ready to sell - 612 kg average"), journal lines and inbox results.
- Warnings for bunk short, heat stress, lameness, respiratory signs, withdrawal active, near capacity and target weight reached.
- Chores and automation for feeding, pen riding, health checks and weighing, with a plan queue per pen.
- Full keyboard path, non-color readiness, units, chart summaries, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cattle card and Feedlot screen with Pens, Feed, Health, Sell, History | no | no | no | `office-dialog.tsx:74-90` offers Animals and Dairy tabs only; no feedlot desk or component exists |
| Pen header: head, avg weight, days on feed, daily gain, FCR, bunk, health flags, withdrawal, target | partial | partial | no | Herd page shows `Avg weight` only (`herd-plan.ts:206-216,582-592`) plus head/health/withdrawal on the map tile (`view-model.ts:148-225`); no ADG, FCR, bunk or target |
| Pens grid with capacity bars and readiness badge; pen passport | partial | partial | no | Herd board cards (`animals-desk.tsx:930-996`) and housing gauges (`:868-889,999-1021`); herd tabs act as a passport (`:517-548`) |
| Feed: ration builder, adequacy, intake, heat index, switch penalty | no | partial | no | Only the generic `feed` chore (`action-catalog.ts:214-223`) and the Feed tab (`animals-desk.tsx:701-710`); the engine's bunk and heat models (`livestock-ration.ts:729-766,904-954`) are never surfaced |
| Health: arrivals, lame/sick lists, treatment log, withdrawal countdown, vet call | partial | partial | no | Health tab with withdrawal clocks (`animals-desk.tsx:711-721`, `herd-plan.ts:66-69,281-330`); treat and vaccinate actions (`action-catalog.ts:234-243,353-361`); no lame/sick list or vet visit |
| Sell: target gauge, live quote, grade, fees, gate checklist | partial | partial | no | Sell tab with cull quote (`animals-desk.tsx:730-744`); `saleBlock` covers withdrawal/quarantine only (`herd-plan.ts:602-651`); grade and standing in `market-depth.tsx:209-322`; no gate checklist |
| Buy feeders with weight, age, health and pen before the truck | partial | partial | no | `Buy animals` action (`action-catalog.ts:207-213`) with the hint at `hints.ts:17-19`; no purchase preview of opening weight, age or pen |
| Warnings: bunk, heat, lameness, respiratory, withdrawal, capacity, target | partial | partial | no | Herd alerts filtered by herd id (`herd-plan.ts:572-599`), herd-risk suggestion (`suggestions.ts:222-258`), heat/withdrawal tile flags (`view-model.ts:195-222`); no target-weight warning |
| Batch close-out with gain, feed cost and margin per head | no | no | no | No pen-level margin component; `season-recap.ts` is farm-level only |
| Calving anomaly surfaced, never hidden | partial | partial | no | Breed is offered on every herd (`action-catalog.ts:272-281`) and reproduction is shown (`herd-plan.ts:181-204`); no finishing guard, anomaly card or recap line |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- There is no pen entity. "Pen" is housing: `create_housing` (`action-catalog.ts:403-409`) and housing capacity gauges (`animals-desk.tsx:868-889,999-1021`). Nothing aggregates head, opening weight, days on feed and gain per pen.
- No ration builder. Feed is one generic form (`action-catalog.ts:214-223`); the engine's complete-mix rejection, bunk-space discount and heat-intake curve (`livestock-ration.ts:729-766,904-954`) never reach the player as previews or warnings.
- No days on feed, average daily gain or feed conversion: the production card carries product units, average weight and lactation day only (`herd-plan.ts:332-347`).
- A finishing herd can be bred from the Guided Farm: `action-catalog.ts:272-281` has no species or enterprise guard, even though the catalog defines a `feedlot` species (`catalog/data/animals/animals.json:60`) and the dairy desk explicitly excludes feedlot cattle as non-dairy (`dairy-plan.ts:101`). A calving event in a pen would appear only as a reproduction row (`herd-plan.ts:181-204`).
- The sale block is narrower than the engine gate. `saleBlock` reads withdrawal and quarantine (`herd-plan.ts:625-651`), while the authoritative gate also checks arrival standstill, movement certificates and control zones (`livestock-sale-gate.ts:1-6`). The UI has no per-hold checklist.
- Liveweight, dressing percentage and carcass weight are never shown as separate lines; the market depth explains grade, standing and moisture adjustments only (`market-depth.tsx:209`).
- No purchase preview: class, opening weight, age, health and destination pen are absent from the buy form.
- No close-out margin, no anomaly card, no plan queue per pen, and no target-weight readiness badge.
- `suggestions.ts` has no feedlot or target-weight branch; `hints.ts` covers buy/feed/treat/sell but not ration switching or bunk.
- `glossary.ts` has TMR and withdrawal but not FCR, bunk, step-up, grid pricing or carcass yield.

## Proposed UX

- **Feedlot entry:** the Cattle card on the farmstead map opens a Feedlot screen; the pen list is the first tab, not a shop.
- **Pens tab:** a grid of pen cards, each with head, average weight with sample size, days on feed, daily gain, FCR, a bunk score meter, a heat chip, health flags, a withdrawal chip and a readiness badge with icon and word. Capacity is a bar against the housing cap.
- **Pen passport:** opening weight and date, purchase cost per head, treatments, gain history, ration phases, occupants under withdrawal and a target-weight gauge with current and target net.
- **Feed tab:** a ration builder with the four components, an adequacy line per component, intake estimate, heat index and a switch dialog that states transition days and the expected gain dip in kg/day and dollars.
- **Health tab:** arrivals, lame and sick lists with the sign, the reason and a next action (treat, vet, quarantine), the treatment log and a withdrawal countdown per animal.
- **Sell tab:** a gate checklist - withdrawal, movement certificate, standstill, quarantine - each with a state and a link to the enabling action; the live quote; grade and fees; liveweight, dressing percentage and carcass weight as separate lines; the current-versus-target net comparison.
- **Close-out:** on the last head sold, a pen recap with head in/out, kg gained, feed cost, other costs, margin per head and the one lesson of the batch, then "Start the next batch" pre-filled from it.
- **Anomaly card:** if a calving or breeding event is recorded in a finishing pen, a calm card names the pen, animal id and engine reason; the recap counts it.

Primary flow: map -> Cattle -> Pens -> open pen -> Feed (build ration, review switch) -> weigh -> Health (treat, see withdrawal) -> Sell (read gate, compare net) -> confirm -> close-out.

## Data and server needs

- A typed `FeedlotDeskView` in `protocol.ts` with pen rows: `penId`, `head`, `openingWeightKg`, `openingDay`, `avgWeightKg`, `weighedHead`, `daysOnFeed`, `adgKg`, `fcr`, `bunkScore`, `heatIndex`, `healthFlags[]`, `withdrawalHolds[]`, `targetWeightKg`, `targetNetCents`, `currentNetCents`, `rationPhase`, `housingCapHead`.
- Ration adequacy per component and the switch penalty from the engine's ration evaluation, exposed as preview fields rather than recomputed in the client.
- Sale-gate holds from the authoritative gate (`livestock-sale-gate.ts`): withdrawal per animal, movement certificate, arrival standstill, quarantine, control zone - each with a reason and enabling tool.
- Carcass lines (liveweight, dressing percentage, carcass weight, grade, fees) from the settlement ticket details, labelled settled versus estimate.
- Pen close-out figures only where the engine publishes them; otherwise the row reads `unavailable` instead of a UI estimate.
- A breeding/calving anomaly event for finishing pens, or an explicit engine reason that none can occur.
- Pen entity options for pickers (`entity-options.ts`), and `PreviewResult.details` for buy/feed/treat/sell that carry pen, kg, cost and gate state.

## Accessibility

- The existing herd tab set is already keyboard-operable with roving tabindex (`animals-desk.tsx:608-626`); reuse that pattern for the Feedlot tabs and add arrow-key navigation on the pen grid.
- Readiness, health and gate states carry icon plus word, never color alone.
- Units everywhere in tabular figures: "480 head", "612 kg", "kg/day", "FCR 6.2", "$/cwt".
- The weight curve and gain history need text summaries and a table toggle, not only sparklines.
- Reduced motion removes the scale count-up; the settled weight appears at once.
- 8th-grade copy with FCR, bunk, step-up, grid and carcass yield explained on first use.

## Player mental model and learnability

- **Prerequisites:** cattle gain weight from feed; a ration needs more than one ingredient; a sick or stressed animal gains less; sale weight and price decide the margin.
- **Likely misconception:** more feed always means more profit, and a feeder is a cow that can calve. The feed tab shows the gain response flattening, and the pen card states "finishing enterprise - no breeding" with no breeding verb.
- **First success:** receiving a pen, feeding a complete ration and watching the average weight climb.
- **Teaching order:** buy -> receive -> ration -> feed -> weigh -> health -> sell -> close the batch.
- **Safe practice:** practice mode with a forgiving pen; a sale can be previewed and cancelled; a ration switch is warned before it is confirmed.

## Usability risks

- **A ration switch is made without seeing the cost** - prevention: the switch dialog shows transition days and the expected gain dip; recovery: pen history marks the switch and the recovery.
- **Liveweight is read as sale weight** - prevention: the sell card separates liveweight, dressing percentage and carcass weight; recovery: the ticket itemizes them.
- **A pen is sold while one animal is under withdrawal** - prevention: the gate lists every animal with a hold and blocks the whole pen; recovery: the list links to the treated animals and the days remaining.
- **Trust risk: the average weight looks precise with few animals weighed** - prevention: the pen card shows the sample size and labels the average an estimate until the pen is weighed; recovery: weigh the pen.
- **A calving event in a finishing pen is silently absorbed** - prevention: the pen card and recap surface it with its cause; recovery: a support link and the batch ledger line.

## Emotional experience and pacing

- **Before:** the optimism of a truck full of feeders and a full bunk.
- **During:** steady attention - heat, lameness, the feed bill - with a spike when a pen hits target.
- **After:** satisfaction at a clean close-out; a knot when a pen loses money.
- **Peak and ending:** the first pen sold at target is the peak; the batch close-out is the ending, showing gain, feed cost and margin per head. Remove the feeling of grinding - each batch should teach one new thing.

## Juice and feedback moments

- **Truck arrival** (level 2): the pen card fills with head and average weight; reduced motion: final numbers; sound: a low truck rumble, opt-in.
- **Weigh day** (level 2): the scale settles on the average and the gain chip updates; reduced motion: final weight; sound: a soft scale tick, opt-in.
- **Pen sold** (level 3, milestone): the ticket and the close-out recap appear together; reduced motion: static recap; sound: a short auction gavel, opt-in.
- **Health flag** (level 2): a calm amber card with the animal, the sign and the action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player sell pens or individual animals first, and which better teaches the weight-price tradeoff?
- How much of grid pricing belongs in the first season?
- Is the finishing enterprise interesting without breeding, or does it need a second pen type or a custom-feeding contract to stay varied?
- How should a finishing herd behave if the engine allows a breeding action - block it, warn it, or let it happen and teach from the consequence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A purchased feeder shows its age, opening weight and pen before the truck arrives.
- [ ] An incomplete ration is rejected with the missing component named.
- [ ] A ration switch shows transition days and the expected gain dip before confirmation.
- [ ] The sale gate checks withdrawal, movement certificate and standstill, and names each hold.
- [ ] Liveweight, dressing percentage and carcass weight are separate on the ticket.
- [ ] A calving event in a finishing pen is surfaced as an anomaly, never hidden.
- [ ] A second batch can be started and its invariants and NAV hold.

## Core dependencies (out of scope)

- Feed conversion at weight, the daily-gain ceiling, purchase weight and ration evaluation are engine models (`livestock-growth.ts`, `livestock-ration.ts`); the UI displays their outputs.
- Feeder, fed-cattle and carcass prices and grid rules are catalog/engine truth.
- The sale gate, movement certificates and standstills are engine rules (`livestock-sale-gate.ts`); the UI surfaces the reason and the next valid action.
- If the engine cannot produce a pen-level margin, the close-out shows an honest unavailable line instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no pen entity. "Pen" is housing: `create_housing` (`action-catalog.ts:403-409`) and housing capacity gauges (`animals-desk.tsx:868-889,999-1021`). Nothing aggregates head, opening weight, days on feed and gain per pen.
  - No ration builder. Feed is one generic form (`action-catalog.ts:214-223`); the engine's complete-mix rejection, bunk-space discount and heat-intake curve (`livestock-ration.ts:729-766,904-954`) never reach the player as previews or warnings.
  - No days on feed, average daily gain or feed conversion: the production card carries product units, average weight and lactation day only (`herd-plan.ts:332-347`).
  - A finishing herd can be bred from the Guided Farm: `action-catalog.ts:272-281` has no species or enterprise guard, even though the catalog defines a `feedlot` species (`catalog/data/animals/animals.json:60`) and the dairy desk explicitly excludes feedlot cattle as non-dairy (`dairy-plan.ts:101`). A calving event in a pen would appear only as a reproduction row (`herd-plan.ts:181-204`).
  - The sale block is narrower than the engine gate. `saleBlock` reads withdrawal and quarantine (`herd-plan.ts:625-651`), while the authoritative gate also checks arrival standstill, movement certificates and control zones (`livestock-sale-gate.ts:1-6`). The UI has no per-hold checklist. - likely addressed - verify
  - Liveweight, dressing percentage and carcass weight are never shown as separate lines; the market depth explains grade, standing and moisture adjustments only (`market-depth.tsx:209`).
  - No purchase preview: class, opening weight, age, health and destination pen are absent from the buy form.
  - No close-out margin, no anomaly card, no plan queue per pen, and no target-weight readiness badge.
  - `suggestions.ts` has no feedlot or target-weight branch; `hints.ts` covers buy/feed/treat/sell but not ration switching or bunk.
  - `glossary.ts` has TMR and withdrawal but not FCR, bunk, step-up, grid pricing or carcass yield.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
