# Guardian dog - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-08-guardian-dog.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dog is a real herd with a Protection tab that publishes predation risk, avoided-risk percentage, recovery steps and a no-sale note, and sale verbs are filtered from its herd board and selection dock; but there is no dog card, no yard or walk surface, no guarded-herd assignment in the guided UI, no measured loss ledger, and the no-sale guard depends on a species string that defaults to sellable when unknown.

## What the prompt asks for

- A working animal that produces nothing and has no sale price, but measurably protects.
- A predation seam: a risk gauge and a loss ledger before and after dogs are deployed.
- Care matters: a walked, healthy dog protects; an idle, sick or dead dog stops.
- No "sell the dog" money-mint path in the UI, even as an accidental affordance.
- One to four dogs, a yard, a daily walk - light and charming.
- A Working Dogs card in Holdings, a Dog detail card, a predation-pressure banner on guarded herds and a "walk the dogs" suggestion.
- Manual tools for acquisition, walk chore, health, removal and predation control; AI deployment and walk calls with the measured loss change.
- The loop: notice pressure and dog state -> buy/assign/walk/treat/remove -> confirm cost against an avoided-loss range -> see the week's losses with and without dogs -> repeat the walk.
- A dog card with count of 4, yard, fed/watered, health, walked today and "Protection: active / weakened / inactive".
- A predation panel with pressure, recent losses, dogs assigned and a before/after chart; a compare view labelled as estimates.
- A dog detail timeline of walks, health events and prevented events.
- An empty state: "No working dogs. A dog costs X¢ and protects nearby herds from predators; it produces nothing to sell."
- Pre-commit price, feed and chore cost plus an estimated avoided-loss range; post-commit journal lines and weekly summaries.
- Warnings for not walked, unsafe yard in heat/cold, sick or injured, rising pressure, no herd assigned.
- The identity guard: "Working animal - no saleable products" and no Sell button anywhere.
- A buy dialog with cash before -> after and the daily cost; a retire dialog with a disposal cost and no payout line.
- Receipts for buying and walking (dog named, wage posted, protection before -> after), not toasts.
- The 4-dog limit with a clear message, a "Walk now" recovery, a shelter action and a logged non-destructive refusal of any sale attempt.
- Chore coverage in the crew panel and AI assignment visibility.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dog exists as a herd and is named a guardian | partial | partial | no | `speciesLabel` maps guardian/dog (`species-label.ts:2-3`); generic herd tile (`farm-board.tsx:205-260`); herd module (`herd-plan.ts:1121-1130`) |
| Dog card with count of 4, yard, fed, health, walked, protection status | no | no | no | no holdings or dog card; the herd board is generic (`animals-desk.tsx:2942-3068`); no "walked today" field in the frontend |
| Predation pressure on a guarded herd | partial | partial | no | `ProtectionPanel` rows (`animals-desk.tsx:1331-1377`); engine fields (`observe-views.ts:4114-4130`); no gauge or trend |
| Buy dog with count and yard | partial | partial | no | generic `buy_livestock` in the Shop; engine cap (`registry-livestock-sales.ts:1673-1686`); no count-of-4 preview |
| Walk the dogs as a chore | partial | partial | no | `species-chore` (`action-catalog.ts:1023-1032`); objective (`tutorial.ts:131-137`); no link from a dog card |
| Assign guarded herd | no | partial | no | `manage_predation action=assign_guardian` exists (`registry/predation.ts:32,50-75`); no catalog entry or guided surface |
| Yard and shelter assignment | partial | partial | no | generic herd housing action; no dog-specific yard card or heat/cold exposure line |
| Treat/rest and retirement | partial | partial | no | generic herd health actions; `sellNote` (`herd-plan.ts:1128`); no retire flow |
| No-sale identity guard | partial | partial | no | sale verbs filtered (`animals-desk.tsx:2085-2087`; `selected-entity.tsx:74-84`); note only inside the Protection tab (`animals-desk.tsx:1371-1374`) |
| Avoided-loss estimate labelled as estimate | partial | partial | no | `predationProtectionPct` shown as "% avoided" (`animals-desk.tsx:1345-1351`); no estimate label or baseline |
| Loss ledger and before/after comparison | no | no | no | engine publishes protection before/with (`predation.ts:460-525`) and event history (`observe-views.ts:4128`) but the UI shows neither |
| Warnings (unwalked, yard, sick, pressure) | partial | partial | no | recovery steps as one line (`animals-desk.tsx:1366-1370`); no persistent banner |
| Crew coverage of the walk | no | partial | no | `workforce-panel.tsx` has no guardian or automation chore line |
| AI deployment and loss change | no | no | partial | decision trace names tools only (`decision-trace-panel.tsx:70-90,135`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- There is no Dog card and no Working Dogs section: the dog appears only as one more herd in the Animals board (`animals-desk.tsx:2942-3068`) and on the generic map tile (`farm-board.tsx:205-260`).
- `assign_guardian` has no guided entry: `manage_predation` is absent from `action-catalog.ts`, so a Guided Farm player can only reach it through the Manual tool index, and the Protection tab has no button (`animals-desk.tsx:1331-1377`).
- The protection chip does not exist: `ProtectionPanel` shows a risk band, a "% avoided" number and days to peak, but not "active / weakened / inactive", not "walked today", and not the weakest factor (`animals-desk.tsx:1338-1354`).
- Walk efficacy is computed by the engine (`predation.ts:690-692`) but is not projected into the herd view (`observe-views.ts:4114-4130` maps only risk band, avoided %, recovery steps, days to peak and event count).
- Event history is published as a count (`historicalEvents`, `observe-views.ts:4128`) and never shown; there is no baseline-versus-with-dogs loss ledger, no weekly summary and no chart (`predation.ts:460-525` has the engine comparison).
- The no-sale guard is brittle: `speciesSellable` returns true for an unknown species because `speciesModule` falls back to `family: 'other', sellable: true` (`herd-plan.ts:1143-1150`), and `isSaleAction` only covers four action ids (`herd-plan.ts:735-745`). A dog herd row without a species string, or a new sale verb, would show a Sell path.
- The identity line exists only inside the Protection tab (`animals-desk.tsx:1371-1374`) and the module's `sellNote` (`herd-plan.ts:1128`); the dog's herd card, shop entry and selected-entity card carry neither.
- The dog has no yard surface: housing is the generic herd housing action, heat/cold danger is a generic herd alert (`farm-board.tsx:197-203`), and no "add shelter" action is tied to the dog.
- Buying is the generic livestock purchase; the 4-dog cap appears only on refusal (`registry-livestock-sales.ts:1673-1686`), and the shop card shows no "working animal, no products" line.
- There is no retire flow with a disposal cost and no payout; the only visible statement is a `sellNote` string.
- No journal line names the dog or the walk; the chore result is a generic species-chore outcome, and the tutorial objective only counts the chore (`tutorial.ts:131-137`).
- No suggestion ever mentions dogs: `suggestions.ts` has apiary, pond and herd-risk cards but no guardian card.
- The crew panel has no walk coverage line, so a missed walk is invisible until the protection number changes.

## Proposed UX

- **Working Dogs card** in the Animals desk above the herd board: one row per dog with its name, yard, `Protection: active` chip, walked today, health, and the guarded herd. The empty state is the prompt's sentence plus a "Buy a dog" and "Learn how dogs protect" button.
- **Dog detail**: a small page with three bands - Today (fed, watered, walked, protection), Assignment (yard picker, guarded herd picker with each herd's pressure), History (walks, health, predation events prevented). A permanent line: "Working animal - no saleable products." No price, buyer or Sell control anywhere.
- **Protection chip** on the guarded herd's card and on the dog card, derived from walked + health + assigned herd, with the weakest factor named: "Weakened - not walked today -> Walk now", "Inactive - no herd assigned -> Assign", "Inactive - sick -> Treat".
- **Predation panel** on the guarded herd: pressure level, the dog contribution as "2 dogs: -38% nightly risk", a 14-night loss sparkline with a solid "with dogs" line and a dotted baseline, the estimate label, and the note "Predators still get through; the dog lowers the odds."
- **Walk flow**: a dog card button "Walk the dogs (0.5 h)" that opens the chore with the dog and operator prefilled, then a receipt: "Rosie and Bo walked the south pasture · protection 22% -> 41% · chore wage posted once."
- **Buy dialog**: count stepper 1-4, yard picker, per-dog price, feed and walk cost per day, the estimated avoided-loss range as an estimate, cash before -> after, and the "produces nothing to sell" line.
- **Retire dialog**: reason picker, disposal cost, "no payout", and a receipt that posts the cost once.
- **Guarded-herd assignment**: a picker of herds with pressure bands, showing "currently guarded by 2 dogs" and the marginal risk change before confirming.
- **Warnings**: a persistent strip on the dog card for not walked, yard exposure, sick, no herd assigned, and 4-dog cap reached, each with one action.
- **Journal**: "Rosie walked the south pasture - predation risk reduced" and a weekly "Predation: 2 events, 1 kill, protected by 2 dogs" summary.

## Data and server needs

- Project `guardianWalkEfficacyPct`, `protection.avoidedRiskPct`, `riskWithoutProtectionPct`, `riskWithProtectionPct`, `uncollectedCarcasses` and the control list from `PredationRiskView` (`predation.ts:668-700`) into the herd view and the dog view.
- Publish per-dog walk state (`lastWalkDay`, `walkedToday`), health and assigned herd ids (`guardianHerdIds`), so a protection chip can derive from state instead of a percentage alone.
- Publish the guarded herd's recent predation events (bounded) with kind, head lost and day, from `PredationEventState` (`herd-state.ts:381-395`), for the loss ledger.
- Publish the working-dog cap and current count (`WORKING_DOG_CAP`) so the card can show "3 of 4" before a purchase.
- Publish a dog identity flag on the species/livestock row so the no-sale guard does not depend on a free-text species match.
- Expose `manage_predation` (assign_guardian, controls, disposal) as an action with `guardianHerdId` and `herdId` entity pickers; the fallback schema already names both keys (`input-schema-fallbacks.ts:1229-1230`).
- Add the walk chore to the dog card's action set with the chore id prefilled, using `perform_species_chore` (`species-husbandry.ts:48`).
- Add a retire or dispose action that distinguishes disposal cost from sale proceeds, since the engine has no guardian sale path.

## Accessibility

- Keyboard path: herd card -> Protection tab -> guarded herd -> assign dialog; the dog card must be a real button with a name, not a map-only target (`farm-board.tsx:205-260`).
- Protection status must be text plus icon: "Protection: active" in the accessible name, never a colour dot (`animals-desk.tsx:1338-1354`).
- The before/after chart needs a text summary and a data table, like the prompt asks; no chart exists today.
- Numbers (dogs, head, %, cents) need tabular figures and units; the current rows mix `% avoided` with no unit on the dog count.
- Reduced motion: no dog-walk animation; the chip updates in place.
- At 360 px the dog card, predation summary and compare view must stack in one column; the herd board already uses wrapping cards (`animals-desk.tsx:2942-3068`), but the Protection rows are a two-column table (`animals-desk.tsx:326-360,1364`) that must not force horizontal overflow.
- Axe: the "no sale" identity line and the protection chip must be announced; a disabled Sell is not enough because there must be no Sell at all.

## Player mental model and learnability

- **Prerequisites:** predators can kill livestock, and some animals work rather than produce.
- **Likely misconception:** a dog is another market animal; the card and detail must say "Working animal - no saleable products" and never offer a Sell path.
- **First success:** walk the dogs once and watch the guarded herd's risk gauge tick down with a journal line.
- **Teaching order:** predation pressure -> buying and housing a dog -> the daily walk -> health and retirement.
- **Safe practice:** dogs appear only once a herd has predation pressure, and the first walk is a prompted tutorial chore.

## Usability risks

- **Looking for a way to sell the dog** - prevention: no Sell affordance anywhere and an explicit identity line; recovery: a refused, logged attempt explains dogs are not inventory.
- **Skipping the walk** - prevention: "Walked today" plus active/weakened/inactive; recovery: "Walk now" restores coverage and posts the wage once.
- **Reading avoided loss as guaranteed income** - prevention: the range is labelled an estimate; recovery: the panel separates baseline from measured losses.
- **A sick or unwalked dog still reading "active"** - prevention: the chip derives from walked + health + assigned herd and names the weakest factor; recovery: Walk or Treat from the chip.
- **Mistaking retire for a sale** - prevention: the retire dialog says "disposal cost, no payout" and has no price field; recovery: the receipt shows the cost posted once.
- **Assuming the dog feeds itself** - prevention: the dog card shows fed/watered today and the daily 0.5 kg + 4 L; recovery: Feed from the card.

## Emotional experience and pacing

- **Before:** protector instinct - something vulnerable needs guarding.
- **During:** gentle routine - feed, walk, check the yard - with a quiet watch on predator pressure.
- **After:** fondness for a named dog and satisfaction at falling losses.
- **Peak and ending:** the first week with a visible loss drop is the peak; retiring an old dog is the ending. Keep it warm without promising combat drama.

## Juice and feedback moments

- **Dog walk** (level 1): a paw trail crosses the pasture and the protection chip refreshes; reduced motion: chip update only; sound: none.
- **Predation loss summary** (level 2): the before/after bars settle for the week; reduced motion: data table; sound: none.
- **Dog joins the yard** (level 2): a named dog card appears with its yard; reduced motion: static card; sound: opt-in bark.

## Open questions

- Does a named dog deepen attachment, or does naming make retirement too sad for a student game?
- How visible should predation events be - a journal line, or a short scene?
- Is the avoided-loss estimate credible to students, or does it read as made-up money?

## Acceptance criteria

- [ ] A student can buy, walk and assign a dog without reading JSON or a tool name.
- [ ] Buying a dog and retiring one show a preview and confirmation.
- [ ] Walk and loss results appear in the journal and are inspectable.
- [ ] No UI path offers to sell a guardian dog or lists it as a product.
- [ ] The predation panel shows measured losses with dogs versus a baseline, labelled as estimate or settled.
- [ ] An unwalked, sick or dead dog visibly weakens protection.
- [ ] The 4-dog limit is enforced with a clear message.
- [ ] Yard exposure in heat/cold is surfaced with an action.
- [ ] The dog's cost is presented as carried by protected enterprises, not as a revenue asset.
- [ ] The identity line is present in the dog card and detail.
- [ ] The avoided-loss figure is labelled an estimate and is never added to cash or NAV.
- [ ] Buying, walking and retiring end on an in-dialog receipt and post to the journal.
- [ ] Protection status is text plus icon and names what weakened it.
- [ ] A test would fail if a Sell path for the dog appeared or if an unwalked dog still read "active".

## Core dependencies (out of scope)

- The predation-risk formula and the magnitude of dog protection are engine rules; the UI shows the measured effect, not the formula.
- Wildlife pressure, predator presence and landscape siting come from environmental systems.
- Scoring of protected-enterprise value is engine truth; the UI explains it at a high level.
- The daily walk's labour cost binds to the worker/capacity system.
