# Guardian dog - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/animals-08-guardian-dog.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - a guardian dog is a real species module with Home, Feed, Health, Protection and History tabs, `sellable: false`, a catalog entry with `products: []`, and a Protection panel that publishes predation risk, an "avoided" percentage, recovery steps and an explicit "working animal, retired not sold" note; sale verbs are filtered from its herd card. But there is no dog card or yard/walk surface, no curated assign-guardian or retire action, and no measured before/after loss ledger. Newly noted this run: the engine already exposes `manage_predation action=assign_guardian` and `get_predation_risk` (`registry/predation.ts:22-72`, `input-schema-fallbacks.json`) but **neither tool is in the curated Guided action catalog** (`action-catalog.ts` has only `perform_species_chore` at 1027-1036), and the client comment at `animals-desk.tsx:2193-2195` says the no-sale guard waits on a guardian-specific refusal code that does not exist.

## What the prompt asks for

- Make a working animal legible: no product, no sale price, but measurable protection.
- Show the predation seam: a risk gauge and a loss ledger before and after dogs are deployed.
- Teach that care matters: a walked, healthy dog protects; an idle, sick or dead dog stops.
- Prevent any "sell the dog" money-mint path, even as an accidental affordance.
- Keep it light and charming: one to four dogs, a yard, a daily walk.
- Working Dogs card in Holdings, Dog detail card, predation banner on guarded herds, `walk the dogs` suggestion.
- Manual acquisition/walk/health/removal and predation-control tools; AI cockpit deployment and walk calls with measured loss change.
- Buy dialog showing cash before → after, daily feed/walk cost and an **estimated** avoided-loss range.
- Receipt for buying and walking; journal lines for walks and weekly loss summaries.

## Current UX support

Legend: yes = rendered end to end; partial = a value or shell exists; no = nothing reaches the screen.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Guardian dog as a non-sellable species | partial | partial | partial | `speciesModule` guardian tabs + `sellable: false` + sellNote (`herd-plan.ts:1123-1131`); catalog `products: []` (`animals.json`) |
| Buy a dog up to 4 with per-dog price | partial | yes | yes | Catalog `0-4`, 40000¢/head, 0.5 kg + 4 L/day (`animals.json`); shop card buys any species including guardian (`shop-dialog.tsx:345-393`); form head min 1 (`action-fields.ts:598-606`) |
| Dog card in Holdings / Dog detail | no | no | no | No dedicated card; the herd tile is generic (`farm-board.tsx:218-285`); `Detail` shows raw fields (`animals-desk.tsx:2202-2236`) |
| Yard / shelter assignment | no | partial | partial | `create_housing` exists with `beddingKind` / `ventilation` free text (`action-fields.ts:614-627`); no yard picker on a dog card |
| Feed and water (0.5 kg + 4 L) | partial | partial | partial | `ReserveMeters` feed/water days (`animals-desk.tsx:527-565`); catalog per-head rates (`animals.json`); no dog-specific ration card |
| Walk the dogs as a daily action | no | partial | partial | `perform_species_chore` covers "walk the guardian dogs" (`action-catalog.ts:1027-1036`); no dedicated guided verb or suggestion |
| Health / treat / rest | partial | partial | partial | Generic `treat` verb (`action-catalog.ts:412-420`), Health tab (`animals-desk.tsx:2076-2087`); no dog-specific injury state |
| Retire / remove with disposal cost | no | no | no | No `retire` verb in `action-catalog.ts`; the module only has a `sellNote` (`herd-plan.ts:1129-1130`) |
| Predation risk gauge on guarded herd | partial | n/a | partial | `ProtectionPanel` risk band, "avoided" % and days to peak (`animals-desk.tsx:1439-1455`); no before/after chart |
| Assign guardian to a herd | no | partial | partial | Engine `manage_predation action=assign_guardian` (`registry/predation.ts:50-72`); not in the curated catalog |
| Measured loss ledger with/without dogs | no | no | partial | `predationProtectionPct` is an "avoided" reading (`animals-desk.tsx:1446-1452`); no baseline-vs-measured table |
| No Sell affordance anywhere | partial | n/a | partial | Sale verbs filtered by `speciesSellable` (`animals-desk.tsx:2190-2196`, `herd-plan.ts:1159-1162`); no explicit refusal code yet (`animals-desk.tsx:2193-2195`) |
| Protection chip names weakest factor | no | n/a | no | No chip derived from walked + health + assigned herd; risk/protection are separate rows |
| Receipt + journal for buying / walking | no | partial | partial | Generic receipt (`action-dialog.tsx:1043-1110`); no dog-specific ticket |

## Gaps

- **No dog-specific surface.** The dog is a herd row like any other; `Detail` renders raw fields (`animals-desk.tsx:2202-2236`). There is no Working Dogs card, yard status, walked-today flag or "Protection: active/weakened/inactive" chip.
- **No walk action or suggestion.** The curated catalog has only the generic `perform_species_chore` with a `choreId` (`action-catalog.ts:1027-1036`), and `suggestions.ts` has no "walk the dogs" card (its only livestock logic is a withdrawal block at `suggestions.ts:231-256`). The daily routine has no player-facing verb.
- **No assign-guardian in the guided UI.** The engine tool exists and is well specified (`registry/predation.ts:22-72`), but `action-catalog.ts` has no `manage_predation` entry, so a player cannot tie dogs to a guarded herd without the Manual tool browser.
- **No retire/removal action.** The module's `sellNote` says a dog "is retired, not sold" (`herd-plan.ts:1129-1130`), but no retire verb exists; the only removal path is elsewhere in the engine.
- **No measured loss ledger.** `ProtectionPanel` shows `predationRiskBand`, `predationProtectionPct` ("% avoided") and `daysToPeak` (`animals-desk.tsx:1439-1455`), with recovery steps as a plain string (`1467-1469`). There is no baseline-versus-measured weekly loss table and no text summary of a chart.
- **The no-sale guard is a filter, not a refusal.** `herdsOf` drops sale actions for non-sellable species (`animals-desk.tsx:2192-2195`) and the code comments that a guardian-specific refusal code is awaited. A player who looks for a sale finds nothing - not an explanatory refusal - and an unknown species defaults to `sellable: true` in `speciesModule` (`herd-plan.ts:1144-1149`), so a mis-tagged dog could be offered a sale verb.
- **Avoided loss is an estimate with no label in the panel.** The row reads "X% avoided" with a success tone (`animals-desk.tsx:1446-1452`), not an explicitly labelled estimate or a currency range with "never added to cash/NAV".
- **Alerts leak raw tool names.** Predation alerts say "move to a barn or install controls" with `enablingTool` and the alert list prints messages verbatim (`observe-alerts.ts:1825-1834`, `evidence-lists.tsx:183`).
- **No identity line.** The prompt's "Working animal - no saleable products" sentence exists only as a comment and a sellNote (`animals-desk.tsx:1470-1473`), not as a permanent line on a dog card and detail.

## Proposed UX

Add a Working Dogs card to the Holdings area and a Dog detail card; reuse the **herd page** shell, **crew panel**, **work orders**, **suggestions**, **journal**, **shop**, **action dialog** (preview + receipt) and the existing **Protection panel**. No new desk.

- **Working Dogs card (Holdings)**: `2 dogs of 4 · yard assigned · walked today · Protection: active`, with a health chip and a `Walk dogs` 44 px action. Protection is text + icon and names the weakest factor (`not walked`, `sick`, `no herd assigned`).
- **Dog detail card**: name, yard status, fed/watered today, health, walked today, protection status, and a permanent line: "Working animal - no saleable products." No Sell control, no price, no buyer - and if a sale is attempted through any path, a logged non-destructive refusal: "Guardian dogs have no sale value."
- **Buy dialog**: cash before → after, per-dog price, daily feed and walk cost, and an avoided-loss range labelled **estimate** for the selected herd; `Retire` dialog shows disposal cost with **no payout line** and no price field.
- **Predation panel on a guarded herd**: pressure level, recent losses, dogs assigned, and a small `with dogs vs without dogs` compare card with estimates clearly labelled and a text summary/data table. Weekly loss summaries post to the journal.
- **Assign guardian**: a picker listing existing yards and herds with their predation pressure, bound to the engine's `manage_predation action=assign_guardian` (`registry/predation.ts:50-72`), exposed as a curated guided action.
- **Walk the dogs**: a daily suggested chore with wage posted once; a missed walk visibly weakens protection on the card and the guarded-herd banner. Crew coverage appears in the crew panel.
- **Empty state**: "No working dogs. A dog costs X¢ and protects nearby herds from predators; it produces nothing to sell."
- **Receipts**: buying, walking and retiring end on in-dialog receipts (dog named, wage posted, protection before → after) and post to the journal.

## Data and server needs

- Publish a dog model on the herd row: count (max 4), yard assignment, fed/watered today, health, walked today, and a derived `protection` state with the weakest-factor reason.
- Publish predation losses with and without dogs as a labelled estimate/settled pair; the panel currently has only an "avoided" percentage (`animals-desk.tsx:1446-1452`).
- Add curated guided actions for `manage_predation assign_guardian`, a dedicated walk chore and retirement with a disposal cost. The engine tools exist (`registry/predation.ts:22-72`) but are not in `action-catalog.ts`.
- Add a guardian-specific refusal code so a sale attempt logs a plain explanation instead of being silently filtered (`animals-desk.tsx:2193-2195`), and make the default species module non-sellable for unknown ids (`herd-plan.ts:1144-1149`).
- Redaction: the avoided-loss estimate is never added to cash or NAV; no buyer id or price field for a working animal; wages are a cost, not revenue.

## Accessibility

- Keyboard path herd → dog card → walk action; the dog is never precision-clicked on the map.
- Protection status is text + icon, not colour alone; "active / weakened / inactive" is in the accessible name.
- The before/after chart has a text summary and a data table.
- Reduced motion disables the dog-walk animation; the paw trail has a static chip twin.
- Tone is warm but never anthropomorphic in a way that misleads about mechanics.
- 360 px: dog card, predation summary and compare view stack in one column with no horizontal overflow; the walk action is a 44 px target.
- Axe clean for serious/critical on the dog card and its dialogs; "Protection: active" is text, not just a colour dot.

## Player mental model and learnability

- **Prerequisites:** the student knows predators can kill livestock and that some animals work rather than produce.
- **Likely misconception:** a dog is another market animal. The card and detail must say "Working animal - no saleable products" and the UI must never offer a Sell path.
- **First success:** walk the dogs once and see the predation-risk gauge tick down on the guarded herd with a journal line.
- **Teaching order:** predation pressure → buying and housing a dog → the daily walk → health and retirement.
- **Safe practice:** dogs appear only once a herd has predation pressure, and the first walk is a prompted tutorial chore.

## Usability risks

- **Looking for a way to sell the dog** - prevention: no Sell affordance and an explicit identity line; recovery: a refused, logged attempt explains dogs are not inventory. Today the affordance is filtered silently (`animals-desk.tsx:2192-2195`).
- **Skipping the walk** - prevention: the card shows "Walked today" and a derived protection status; recovery: `Walk now` restores coverage with the wage posted once.
- **Reading avoided loss as guaranteed income** - prevention: label the range an estimate; recovery: the predation panel separates baseline from measured losses.
- **A sick or unwalked dog still showing "active"** - prevention: the chip derives from walked + health + assigned herd and names the weakest factor; recovery: `Walk now` or `Treat` from the chip.
- **The retire action mistaken for a sale** - prevention: retire dialog says "disposal cost, no payout" and has no price field; recovery: the receipt shows the cost posted once.
- **An unknown species defaults to sellable** - prevention: default non-sellable for unrecognised ids (`herd-plan.ts:1144-1149`); recovery: file a finding if a sale verb appears on a dog.

## Emotional experience and pacing

- **Before:** protector instinct - something vulnerable needs guarding.
- **During:** gentle routine - feed, walk, check the yard - with a quiet watch on predator pressure.
- **After:** fondness for a named dog and satisfaction at falling losses.
- **Peak and ending:** the first week with a visible loss drop is the peak; retiring an old dog is the ending. Keep it warm without promising combat drama.
- **Feeling to remove:** the ambiguity of a species filter that hides sale verbs without explaining why (`animals-desk.tsx:2193-2195`).

## Juice and feedback moments

Guided Farm default level 2; care controls level 1; outcomes level 2.

- **Dog walk** (level 1): a paw trail crosses the pasture and the protection chip refreshes; reduced motion: chip update only; sound: none.
- **Predation loss summary** (level 2): the before/after bars settle for the week; reduced motion: data table; sound: none.
- **Dog joins the yard** (level 2): a named dog card appears with its yard; reduced motion: static card; sound: opt-in bark with visual twin.

## Open questions

- Does a named dog deepen attachment, or does naming make retirement too sad for a student game?
- How visible should predation events be - a journal line or a short scene?
- Is the avoided-loss estimate credible to students, or does it read as made-up money?

## Acceptance criteria

- [ ] A student can buy, walk and assign a dog without reading JSON or a tool name.
- [ ] Buying a dog and retiring one show a preview and confirmation.
- [ ] Walk and loss results appear in the journal and are inspectable.
- [ ] No UI path offers to sell a guardian dog or lists it as a product.
- [ ] The predation panel shows losses with dogs versus a baseline, labelled estimate or settled.
- [ ] An unwalked, sick or dead dog visibly weakens protection.
- [ ] The 4-dog limit is enforced with a clear message.
- [ ] Yard exposure in heat/cold is surfaced with an action.
- [ ] The dog's cost is carried by protected enterprises, not shown as a revenue asset.
- [ ] No player surface shows a price, buyer or Sell control for the dog; the identity line is present in card and detail.
- [ ] The avoided-loss figure is labelled an estimate and is never added to cash or NAV.
- [ ] Buying, walking and retiring end on an in-dialog receipt and post to the journal.
- [ ] Protection status is text plus icon and names what weakened it.
- [ ] A test would fail if a Sell path appeared or an unwalked dog still read "active".

## Core dependencies (out of scope)

- The predation-risk formula and the magnitude of dog protection are engine rules; the UI shows the measured effect, not the formula.
- Wildlife pressure, predator presence and landscape siting come from environmental systems.
- Scoring of protected-enterprise value is engine truth; the UI explains it at a high level.
- The daily walk's labour cost binds to the worker/capacity system.
