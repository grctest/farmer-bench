# Swine herd - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-06-swine.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a swine herd has a card, a tabbed Herd page and generic feed, breed, treat and sell forms, but the four-part ration, sow calendar, litter cards, standstill banner and ventilation readout - the features that make swine a management puzzle - are missing.

## What the prompt asks for

- The four-part ration taught as a recipe: grain, soy protein, roots and mineral, with "you grew corn but forgot soy" a visible, costly mistake.
- Sows and litters as the heartbeat: breeding, 114-day gestation, farrowing, 10-piglet litters, weaning at 7 kg and a 160-day interval.
- Biosecurity made concrete: a reportable disease triggers a movement standstill and a trace-back lock with a countdown.
- Ventilation, water and stocking density as heat defenses in a confinement barn.
- A clear finish cycle: 120 days to 140 kg at FCR 3.0, then graded pork and piglet sales.
- A Herd detail screen with header (head, sows of 8, average kg, days on feed, ration 4/4 chip, heat, welfare) and Home, Feed, Breeding, Nursery, Health, Sell, History tabs.
- Home: facility card with capacity, ventilation setting, temperature, water level and density bar.
- Feed: a four-slot recipe card, each slot showing stock and a red missing state with a Shop shortcut; the silage substitute accepted for one slot only with a protein/mineral warning.
- Breeding: sow rows, farrowing countdown, expected litter, 160-day interval calendar.
- Nursery: piglet lots by weight with a 7 kg wean-ready chip and a 140 kg market target.
- Health: ASF/PRRS cards, standstill banner with radius and days left, trace-back lock countdown, withdrawal list, DON refusal warning.
- Sell: pork grade quote and piglet price with the market-weight target and the FCR cost of holding.
- Persistent biosecurity banners on every swine screen, not toasts; previews, warnings, chores, automation coverage, AI reasoning, accessibility and a guided chain.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy swine at per-head price and facility | partial | partial | partial | `shop-dialog.tsx:114-123`; `action-catalog.ts:207-213`; `livestock.ts:115-160` |
| Herd header: sows, kg, days on feed, ration 4/4, heat, welfare | partial | partial | no | Header `animals-desk.tsx:630-644`; condition gauge `355-382`; no sow count, ration chip or days on feed |
| Facility capacity, ventilation, temperature, water, density | partial | partial | partial | Housing gauges `animals-desk.tsx:999-1034`; reserve meters `herd-plan.ts:371-420`; no ventilation or temperature |
| Four-slot ration with missing state | partial | partial | partial | Generic feed form `action-catalog.ts:214-223` with `components` documented `livestock.ts:92`; no slots |
| Breed sow with gate, 114-day gestation, litter | partial | partial | partial | `action-catalog.ts:272-281`; reproduction rows `herd-plan.ts:181-204`; no sow rows |
| Nursery: wean at 7 kg, 140 kg target | partial | partial | partial | `wean_piglets` is not a guided action; growth curve constants `livestock-growth.ts:75-82` unseen |
| Standstill and trace-back banner | partial | partial | no | `standstill` observed (`observe.ts:1346-1349`; `observe-alerts.ts:3675-3680`); ASF/PRRS radius in `livestock-reportable.ts:104-280`; not surfaced |
| Quarantine and treat with withdrawal | partial | partial | partial | `action-catalog.ts:263-271,234-243`; sale block `herd-plan.ts:625-651` |
| Sell pork and piglets with grades | partial | partial | partial | Generic sell `action-catalog.ts:282-291`; pork grade `livestock-processing.ts:347-381`; `get_cull_quote` `quotes.ts:427` |
| DON refusal warning | partial | partial | partial | `manage_feed_safety` documented `livestock.ts:92`; no warning surface |
| Manure visible and usable | partial | partial | no | `manure-desk.tsx:187-469` |
| Chores and automation coverage | partial | partial | no | `workforce-panel.tsx:36-147`; no automation assets in `TurnContext` |
| AI ration/breeding/biosecurity reasoning | no | partial | partial | Domain buckets `decision-trace.ts:25-41`; transcript tool names `protocol.ts:270-277` |
| Tutorial: house -> ration -> wean -> sell | partial | no | no | `tutorial.ts:70-107` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- No four-slot ration card: the feed form is the schema-driven dialog (`action-dialog.tsx:187-198`) over `manage_livestock` fields (`livestock.ts:92`), so component completeness is invisible until the engine rejects or penalizes it.
- No sow calendar or litter view: reproduction is one aggregate timeline (`herd-plan.ts:241-273`); the engine has sow intervals (`livestock-cohorts.ts:1566-1568`) and per-dam litter births (`livestock-cohorts.ts:1327-1370`) but the observation carries only `breeding`/`calvingDue`.
- No standstill banner: `standstill` is on `HerdObservation` (`observe.ts:1346-1349`) and projected (`observe-alerts.ts:3675-3680`), with an ASF/PRRS trace-back radius in `livestock-reportable.ts:104-280`, but the Herd page never reads it and alerts live only in the journal (`journal-panel.tsx:55-60`).
- No ventilation or barn temperature row: housing shows capacity only (`animals-desk.tsx:999-1034`); heat is an alert word on the map (`farm-board.tsx:101-116`).
- No nursery lots or wean-ready chip: `wean_piglets` is not in `action-catalog.ts` and piglet weights are not in `HerdChoice` (`entity-choices.ts:83-95`).
- No 4/4 chip, sow count or market-weight target in the herd strip (`animals-desk.tsx:937-994`).
- Pork and piglet sales are one generic form; the state-derived pork grade (`livestock-processing.ts:347-381`) is not previewed.
- No DON refusal card even though feed safety actions are documented (`livestock.ts:92`).
- No automation coverage for the ventilation controller or feeder; the crew panel lists workers only (`workforce-panel.tsx:36-147`).

## Proposed UX

- **Swine barn card (herd board):** glyph `PIG`, head, sows of 8, average kg, a ration chip "4/4" or "3/4 - soy missing", heat badge with text and a standstill lock icon.
- **Herd header:** head, sows, average kg, days on feed, ration chip, heat band, welfare band; a persistent standstill banner directly below with radius and days left.
- **Tabs:** Home, Feed, Breeding, Nursery, Health, Sell, History.
- **Home:** facility card (capacity, ventilation setting, barn temperature, water level, density bar) with one-click fan adjustment and an explanation of the mortality risk when airflow is low in heat.
- **Feed:** a four-slot recipe card - Grain, Soy protein, Roots, Mineral - each with stock on hand and a red "Missing" state with a Shop shortcut; the silage substitute is accepted in one slot only, with a protein/mineral warning; the 4/4 chip completes as slots fill.
- **Breeding:** sow rows (id, age, BCS, last farrow, days open), a farrowing countdown, expected litter, and the 160-day interval calendar.
- **Nursery:** piglet lots by weight with a 7 kg wean-ready chip and the 140 kg market target; Wean is the primary action.
- **Health:** disease cards (ASF, PRRS) with plain-language cause, a standstill banner with radius and countdown, a trace-back lock card, the withdrawal list and a DON refusal warning.
- **Sell:** a pork grade quote (with carcass weight and price per lb) and a piglet price, plus the market-weight target and "FCR cost of holding" line.
- **Empty state:** "No pigs yet. Swine need a confinement facility, water and a four-part ration."
- **Flow:** buy -> assign a facility -> fill the four ration slots -> breed -> farrow watch -> wean litter -> sell pork -> next cycle, with the standstill banner following the player across tabs.

## Data and server needs

- Expose ration completeness (which components are stocked or missing) as a herd projection; the feed engine already evaluates `components` (`livestock.ts:92`).
- Expose sow calendar fields (sows, days open, last farrow, expected litter) from the reproduction state; `REPRODUCTION_CURVES['sow']` already exists (`livestock-cohorts.ts:1566-1568`).
- Expose piglet lots and wean-ready weights (7 kg wean, 140 kg market, `livestock-growth.ts:75-82`).
- Surface `standstill` (radius, days remaining, quarantined) plus the trace-back lock from `livestock-reportable.ts:104-280` in the herd view and as a global banner.
- Provide a read-only pork grade quote and piglet price before sale (`livestock-processing.ts:347-381`; `get_cull_quote` `quotes.ts:427`).
- Surface ventilation state, barn temperature and water level; automation assets are not in `TurnContext` today.
- Type `TurnContext.herds` (`protocol.ts:1200`) and extend `HerdDetailView` (`observe.ts:1367-1382`) with `standstill`, `welfare`, `nutrition`, `mineral` and `withdrawalClocks`.
- Add `GET /api/sessions/:sessionId/herds/:herdId` or a herd-detail map in `SessionDetail` (`protocol.ts:1250-1254`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) with ration components, litter expectation, grade and price.
- Record farrowing, weaning and sale results in `SessionDetail.inbox`; keep `redactSeeds` (`observation.ts:1028`).

## Accessibility

- Keyboard path: barn card -> tabs (arrows/Home/End, `animals-desk.tsx:608-626`) -> dialog; breeding and sale dialogs trap focus (`action-dialog.tsx:64`).
- Ration slots use text + icon + color; "Missing" is always written.
- Weights, prices and countdowns use tabular figures with units.
- Charts (weight curve, sow calendar) have text summaries.
- Reduced motion removes the farrowing animation; disease alerts never flash.
- Glossary chips for ASF, PRRS, DON, standstill and withdrawal (`glossary.ts:149-172`).

## Player mental model and learnability

- **Prerequisites:** pigs are housed in a barn, need feed and water, and are sold by weight.
- **Likely misconception:** a ration is one feed bag. Swine need four components, so the Feed tab must render four required slots, not a single picker.
- **First success:** house pigs, fill all four slots and watch the 4/4 chip complete while the weight responds.
- **Teaching order:** facility and water, the four-part ration, sow breeding and farrowing, weaning, biosecurity, then graded sales.
- **Safe practice:** the guided chain "House -> Complete the ration -> Wean -> Sell" before a standstill can occur.

## Usability risks

- **Forgetting soy-meal** - prevention: the missing slot is red with a Shop shortcut and the herd strip shows 3/4; recovery: "Buy soy-meal" restores the slot and intake.
- **Ignoring ventilation in heat** - prevention: a heat badge plus airflow reading on Home; recovery: fan adjustment is one click and the mortality risk is explained.
- **Selling under withdrawal or standstill** - prevention: Sell stays visible but blocked with days remaining; recovery: the lock banner links to the withdrawal list.
- **Reading the standstill as a toast** - prevention: a persistent banner with radius and countdown on every swine screen; recovery: "View lock" explains trace-back.

## Emotional experience and pacing

- **Before:** puzzle curiosity - a barn to assemble and a recipe to complete.
- **During:** management pressure - sow calendar, farrowing, heat and the biosecurity shadow.
- **After:** satisfaction at a weaned litter and a graded pork settlement; dread handled honestly when a lock lands.
- **Peak and ending:** farrowing is the peak; the pork sale is the ending. The standstill should feel serious, not punishing.

## Juice and feedback moments

- **Farrowing** (level 3): piglet cards spill from the sow card with a litter count; reduced motion: instant litter list; sound: none by default.
- **Ration slot filled** (level 2): the slot flips from missing to stocked and the 4/4 chip completes; reduced motion: instant flip; sound: none.
- **Weaning** (level 2): the litter moves to the nursery with a 7 kg chip; reduced motion: instant move; sound: none.
- **Standstill banner** (level 1): it appears in place with radius and countdown, steady rather than flashing; reduced motion: same; sound: none.

## Open questions

- Does the four-slot ration teach the recipe, or do players just click every slot without thinking?
- How early should a biosecurity drill appear so the standstill is learned without ending a first run?
- Is a 114-day sow calendar too slow beside the 120-day finish cycle?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The four ration components are shown as required, and a missing one is unmissable.
- [ ] The sow age/BCS gate and 114-day gestation are visible on the sow rows.
- [ ] A standstill/trace-back lock shows its radius and countdown and blocks sales.
- [ ] Heat, water and ventilation problems surface before mortality.
- [ ] Withdrawal keeps sales blocked with the days remaining.
- [ ] Pork and piglet sales show distinct grades and prices.
- [ ] Manure is visible and usable, and the mass balance is not double-counted.
- [ ] A second farrow-to-finish cycle is possible.

## Core dependencies (out of scope)

- Growth, FCR, heat, disease and reproduction probabilities are engine calibration.
- Pork grading and buyer prices are catalog/engine truth.
- ASF/PRRS radius and trace-back rules are engine compliance rules surfaced as events.
- Feed prices and the DON hazard model come from input and disease systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - complete herd projection
  - shop species cards
  - herd standstill/withdrawal
- **Still open** (this report's own Gaps):
  - No four-slot ration card: the feed form is the schema-driven dialog (`action-dialog.tsx:187-198`) over `manage_livestock` fields (`livestock.ts:92`), so component completeness is invisible until the engine rejects or penalizes it. - still open
  - No sow calendar or litter view: reproduction is one aggregate timeline (`herd-plan.ts:241-273`); the engine has sow intervals (`livestock-cohorts.ts:1566-1568`) and per-dam litter births (`livestock-cohorts.ts:1327-1370`) but the observation carries only `breeding`/`calvingDue`. - still open
  - No standstill banner: `standstill` is on `HerdObservation` (`observe.ts:1346-1349`) and projected (`observe-alerts.ts:3675-3680`), with an ASF/PRRS trace-back radius in `livestock-reportable.ts:104-280`, but the Herd page never reads it and alerts live only in the journal (`journal-panel.tsx:55-60`). - _likely addressed - verify_ (wave: "complete herd projection")
  - No ventilation or barn temperature row: housing shows capacity only (`animals-desk.tsx:999-1034`); heat is an alert word on the map (`farm-board.tsx:101-116`). - still open
  - No nursery lots or wean-ready chip: `wean_piglets` is not in `action-catalog.ts` and piglet weights are not in `HerdChoice` (`entity-choices.ts:83-95`). - still open
  - No 4/4 chip, sow count or market-weight target in the herd strip (`animals-desk.tsx:937-994`). - still open
  - Pork and piglet sales are one generic form; the state-derived pork grade (`livestock-processing.ts:347-381`) is not previewed. - still open
  - No DON refusal card even though feed safety actions are documented (`livestock.ts:92`). - still open
  - No automation coverage for the ventilation controller or feeder; the crew panel lists workers only (`workforce-panel.tsx:36-147`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
