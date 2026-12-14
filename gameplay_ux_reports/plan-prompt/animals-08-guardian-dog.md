# Guardian dog - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-08-guardian-dog.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has the whole working-dog loop (buy cap, walk chore, yard care, assignment, measured protection), but the dashboard shows a dog as an ordinary herd, offers it the ordinary Sell action, and renders none of the predation numbers it already receives.

## What the prompt asks for

- A Working Dogs card in Holdings and a Dog detail card: count of 4, yard status, fed/watered, health, walked today, "Protection: active / weakened / inactive".
- A predation panel on a guarded herd: pressure level, recent losses, dogs assigned, and a losses before/after chart.
- A compare card "with dogs vs without dogs", clearly labelled as an estimate.
- Buy up to four dogs, assign a yard/shelter, feed and water (0.5 kg + 4 L), walk daily as a paid chore, treat/rest, and remove/retire with a disposal cost and **no sale payout**.
- Register predator control that ties the dog's working state to a herd's predation risk.
- Before commitment: purchase price, feed and chore cost, and an estimated avoided-loss range.
- After commitment: journal lines, weekly loss summaries and a clear before/after.
- Warnings: dog not walked, yard unsafe in heat/cold, dog sick or injured, predation pressure rising, no herd assigned.
- An identity guard: "Working animal - no saleable products", no Sell button anywhere, and a logged, non-destructive refusal if a sale is attempted.
- The 4-dog limit enforced with a clear message; tutorial "Walk your dog" -> "See losses fall".
- Chores assignable to crew; no automation replaces the dog; AI cockpit shows herd assignment and the measured loss change.
- Keyboard path that never needs map precision-clicking, text + icon protection status, chart alternatives and reduced motion.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy dogs, max 4 | partial | partial | partial | `buy-livestock` opens the generic form (`action-catalog.ts:208-213`); the cap is enforced server-side (`WORKING_DOG_CAP` `livestock-constants.ts:16`, `registry-livestock-sales.ts:1669-1683`, `:1927-1938`) but the form shows no cap or price |
| Working Dogs card and Dog detail | no | no | no | Holdings aggregates every herd by species, e.g. "Guardian Dog 2 head" (`holdings-card.tsx:47-62`); map tiles are generic (`farm-board.tsx:237-288`); no dog card exists |
| Protection status active/weakened/inactive | no | no | no | The herd observation carries `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak`, `historicalEvents` (`observe-views.ts:3655-3665`); `HerdSnapshot` (`herd-plan.ts:35-45`) and `herdTiles` (`view-model.ts:148-225`) drop them |
| Predation panel with before/after losses | no | no | no | `PredationRiskView` publishes risk band, guardian walk efficacy and `protection.riskWithoutProtectionPct` / `riskWithProtectionPct` / `avoidedRiskPct` (`predation.ts:460-495`, `:652-700`); no component reads it |
| Walk the dogs daily | no | no | no | `walk_guardian_dogs` chore exists (`species-husbandry.ts:213-218`); `perform_species_chore` is absent from `action-catalog.ts`, and `speciesChoreView` is unread in `_astro` |
| Feed, water, treat, yard care | partial | partial | partial | Generic feed/water/treat (`action-catalog.ts:214-243`); `repair_yard` and `water_yard` chores (`species-husbandry.ts:220-232`); no yard card |
| Retire with disposal cost, no payout | no | no | no | Only the generic sell path exists (`action-catalog.ts:282-291`); no guardian-specific refusal is found in the sale path - the only `guardian_dog` references in the sales registry are buy-side |
| Register dog to a protected herd | no | no | no | `manage_predation action=assign_guardian` exists (`tools/registry/predation.ts:32`, `:50-75`); it is not in the catalog and there is no herd-link UI |
| Before-commit price vs avoided-loss range | no | no | no | The generic action preview lists code and changed sections, not price, feed, wage or an avoided-loss estimate (`action-dialog.tsx:133-200`) |
| Warnings with an enabling action | partial | partial | no | A predation alert fires only for recorded events (`observe-alerts.ts:1704-1712`); the Alerts tab is plain text (`journal-panel.tsx:346-362`) with no action button |
| Crew coverage of the dog chores | partial | partial | no | `workforce-panel.tsx` lists workers and duties; no dog-walk coverage line |
| Dog handling disposition and bite risk | no | no | no | `get_owner_status` publishes guardian disposition, bite probability and liability (`wellbeing-system.ts:388-440`); nothing in `_astro` reads it |
| AI dog assignment and loss change | no | no | no | The AI screen lists runs and links to transcripts (`AIScreen.tsx:969-1007`); no decision view |

## Gaps

- The dog has no identity in the UI: the map tile (`farm-board.tsx:237-288`), Holdings (`holdings-card.tsx:47-62`) and `selected-entity.tsx:28-37` all present it like a market herd, with no "Working animal - no saleable products" line.
- The generic `sell-livestock` action is offered to every herd (`action-catalog.ts:282-291`, `animals-desk.tsx:802-805`), which is the exact affordance the prompt forbids.
- The measured protection already computed per herd (`predation.ts:460-495`, `observe-views.ts:3655-3665`) never reaches a component.
- The walk, yard repair and yard water chores exist only as raw tool arguments (`species-husbandry.ts:213-232`); `speciesChoreView` is projected into the observation but unread in `_astro`.
- Assignment is a tool-only action with no herd picker (`tools/registry/predation.ts:50-75`).
- No loss ledger or baseline is shown, so "avoided loss" cannot be separated from ordinary luck.
- `suggestions.ts:97-341` has no "walk the dogs" nudge and `tutorial.ts:70-107` has no dog objective.
- No autonomy label distinguishes a model-chosen walk or assignment from a player one.

## Proposed UX

- **Working Dogs card (Animals desk, above the herd board):** "Guardian dogs 2 of 4" with a paw glyph, yard status (secured / sheltered / watered), fed and watered today, health band, "Walked today" and a protection chip (active / weakened / inactive) with the reason in words.
- **Dog detail (one card per dog):** a named dog with head, health, disposition (steady / reactive / aggressive), last walk, assigned herd, yard exposure note, and the footer line "Working animal - no saleable products." The action row is Walk, Feed, Water, Treat, Retire - and deliberately no Sell.
- **Predation panel (guarded herd page):** a pressure band with days to peak, dogs assigned, and a two-row comparison - "without protection 4.2%/night" versus "with dogs 2.6%/night (estimate)" - plus the recent event list and uncollected carcasses. The estimate label is mandatory; the engine numbers are shown verbatim.
- **Register control:** from the dog card, "Guard a herd" opens a herd picker and writes the assignment; the protected herd shows "Guarded by Dog-1" with a link back.
- **Sell guard:** the sell target list filters `guardian_dog` out. If a dog id arrives by another route, the dialog explains "Guardian dogs have no sale value. They protect herds; they are not inventory." and the refusal is logged in the journal without changing state.
- **Retire flow:** Retire -> preview of the disposal charge and the lost protection -> confirm -> the dog leaves the working count and the herd's protection panel updates.
- **Primary flow:** a herd shows predation pressure -> open the dog card -> buy (price and cap) -> yard assigned -> register the herd -> walk daily -> read the weekly loss comparison -> retire when aged.

## Data and server needs

- Add a typed `workingDogs` slice: each dog herd (id, name, head, health, disposition, walked day, yard siting flags, assigned herd ids), the 4-dog cap, purchase price and the chore costs.
- Expose the per-herd predation readout already computed (`predation.ts:652-700`): risk band, nightly risk, protection pct, avoided risk, days to peak, recent events and uncollected carcasses.
- Publish a loss ledger (events per week, head and dollars lost) with a labelled baseline estimate so "with dogs" and "without" are never confused.
- Surface `speciesChoreView` (`species-husbandry.ts:771-792`) and the `get_owner_status` guardian readout (`wellbeing-system.ts:388-440`) in the herd/dog cards.
- Return a guardian sale refusal code from the sell tool, or filter dogs from the sell targets in the projection.
- Add the walk chore to the work-order and crew projections.

## Accessibility

- Keyboard path: Animals desk -> Working Dogs card -> dog card -> Walk; the dog is never a precision map click.
- Protection status is text plus icon ("Protection: weakened - not walked today"), never colour alone.
- The before/after comparison has a caption, a text summary and a data table.
- Units are always shown: %/night, head, $ range per week.
- Reduced motion disables the paw-trail and dog card entrance; sound is opt-in and never required.
- Warm tone but no anthropomorphism that implies the dog fights in a scene the game does not simulate.

## Player mental model and learnability

- **Prerequisites:** the student knows predators can kill livestock and that some animals work rather than produce.
- **Likely misconception:** a dog is another market animal, and "protection" is a yes/no switch. The identity line and the no-Sell path must be visible, and the protection chip must decay with walk freshness (`species-husbandry.ts:590-620`).
- **First success:** walk the dogs once and watch the guarded herd's protection number move with a journal line.
- **Teaching order:** predation pressure -> buying and housing a dog -> the daily walk -> assignment -> health and retirement.
- **Safe practice:** dogs appear only once a herd has predation pressure, and the first walk is a prompted chore in practice mode with the manual predator-control menu still visible.

## Usability risks

- **Looking for a way to sell the dog** - prevention: no Sell affordance and an explicit identity line; recovery: a refused, logged attempt explains dogs are not inventory.
- **Skipping the walk** - prevention: the card shows "Walked today" and a protection status with its reason; recovery: "Walk now" restores coverage and posts the wage once.
- **Reading avoided loss as guaranteed income** - prevention: the range is labelled an estimate with units; recovery: the panel separates the baseline from the measured losses with dogs.
- **Trusting "active" as immunity** - prevention: copy says reduced risk, not no risk, and the pressure band stays visible; recovery: a predation event shows the dog state at that moment.
- **Retiring the last dog by accident** - prevention: the retire preview names the herds that lose protection; recovery: the confirmation restates the disposal cost and the dog's assignment.

## Emotional experience and pacing

- **Before:** protector instinct - something vulnerable needs guarding.
- **During:** gentle routine - feed, walk, check the yard - with a quiet watch on predator pressure.
- **After:** fondness for a named dog and satisfaction when losses fall.
- **Peak and ending:** the first week with a visible loss drop is the peak; retiring an old dog is the ending. Keep both warm without promising combat drama.

## Juice and feedback moments

- **Dog walk** (level 1): a paw trail crosses the pasture and the protection chip refreshes; reduced motion: chip update only; sound: none.
- **Predation loss summary** (level 2): the before/after bars settle for the week; reduced motion: data table; sound: none.
- **Dog joins the yard** (level 2): a named dog card rises with its yard; reduced motion: static card; sound: an opt-in bark.

## Open questions

- Does a named dog deepen attachment, or does naming make retirement too sad for a student game?
- How visible should predation events be - a journal line, a list, or a short scene?
- Is the avoided-loss estimate credible to students, or does it read as made-up money?
- Should the dog's bite-risk seam (`wellbeing-system.ts:224-260`) be taught, or is it noise for this audience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] No UI path offers to sell a guardian dog or lists it as a product.
- [ ] The predation panel shows measured losses with dogs versus a labelled baseline.
- [ ] An unwalked, sick or dead dog visibly weakens protection.
- [ ] The 4-dog limit is enforced with a clear message.
- [ ] Yard exposure in heat or cold is surfaced with an action.
- [ ] The dog's cost is presented as carried by protected enterprises, not as a revenue asset.

## Core dependencies (out of scope)

- The predation-risk formula and the magnitude of dog protection are engine rules; the UI shows the measured effect, not the formula.
- Wildlife pressure, predator presence and landscape siting come from environmental systems.
- Scoring of protected-enterprise value is engine truth; the UI explains it at a high level.
- The daily walk's labour cost binds to the worker/capacity system.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - complete herd projection
  - pond/wildlife/beneficial cards
  - species verbs
- **Still open** (this report's own Gaps):
  - The dog has no identity in the UI: the map tile (`farm-board.tsx:237-288`), Holdings (`holdings-card.tsx:47-62`) and `selected-entity.tsx:28-37` all present it like a market herd, with no "Working animal - no saleable products" line. - still open
  - The generic `sell-livestock` action is offered to every herd (`action-catalog.ts:282-291`, `animals-desk.tsx:802-805`), which is the exact affordance the prompt forbids. - still open
  - The measured protection already computed per herd (`predation.ts:460-495`, `observe-views.ts:3655-3665`) never reaches a component. - still open
  - The walk, yard repair and yard water chores exist only as raw tool arguments (`species-husbandry.ts:213-232`); `speciesChoreView` is projected into the observation but unread in `_astro`. - still open
  - Assignment is a tool-only action with no herd picker (`tools/registry/predation.ts:50-75`). - still open
  - No loss ledger or baseline is shown, so "avoided loss" cannot be separated from ordinary luck. - still open
  - `suggestions.ts:97-341` has no "walk the dogs" nudge and `tutorial.ts:70-107` has no dog objective. - still open
  - No autonomy label distinguishes a model-chosen walk or assignment from a player one. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
