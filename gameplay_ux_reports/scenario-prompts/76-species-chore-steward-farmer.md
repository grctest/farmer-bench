# Species-chore steward farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/76-species-chore-steward-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - species chores, registration, egg lots, litter/brooder state, guardian walks and predation risk all exist in the engine with registered tools, but the dashboard has no Chore board, Species card, brooder/litter panel, egg basket or guardian-dog card; the surfaces are generic tool forms and alert rows.

## What the prompt asks for

- See what is due for every eligible species: registration state, due chores, intervals, costs and health effects.
- Register a herd for free, with a clear repeat-registration message and no hidden fee.
- Do each chore - brooder, litter, eggs, hooves, parasites, guardian walk - with its interval, phase, species rule, cost and effect shown.
- Make the effect real: litter condition, brooder temperature, egg units, care stamps and health deltas that reach production, welfare, inventory or care reads.
- Catch neglect: litter decay, brooder expiry, missed-chore notices and penalties, whether owner-run or crewed.
- Keep predation separate: the dog walk and predator controls change risk only through persisted state, and the opt-in predation management is its own decision.
- Judge the year: eggs, litter, health and care effects that change cash or NAV, with technical support reported separately from economic viability.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See due chores, species, intervals, costs, effects | partial | partial | partial | `speciesChoreAlerts` names each due/missed chore with cost and health delta (`src/farmbench/engine/species-husbandry.ts:657-760`); `get_species_status` reads detail and due count (`src/farmbench/tools/registry/species-husbandry.ts:78-108`); alerts enter the alert feed (`src/farmbench/engine/observe-views.ts:4403`) but no board groups them |
| Register a herd for free with a repeat message | no | partial | partial | `registerSpeciesDetail` returns `PRECONDITION_FAILED` on repeat (`src/farmbench/engine/species-husbandry.ts:795-822`); the tool is described at `src/farmbench/tools/registry/species-husbandry.ts:25-38`; no Guided entry |
| Do a chore with interval, phase, species rule, cost, effect | no | partial | partial | `SPECIES_CHORES` publishes costs, intervals and health deltas (`src/farmbench/engine/species-husbandry.ts:177-244`); `performSpeciesChore` enforces species, duplicate-phase and cash gates (`:275-313`); only the generic schema form is exposed (`src/_astro/src/game/action-catalog.ts:1249-1265`) |
| Make the effect real | partial | partial | partial | Night applies litter decay, brooder expiry and health penalties (`src/farmbench/engine/species-husbandry.ts:928-1072`); egg collection creates a graded, origin-stamped lot (`:345-427`); `speciesDetail` is never projected into the herd observation (`src/farmbench/engine/observe.ts:1254-1356`) |
| Catch neglect and penalties, owner or crew | partial | partial | partial | Neglect, pen-cleaning and missed-chore alerts (`src/farmbench/engine/species-husbandry.ts:657-760`); only alert rows reach the player, with no board that keeps an overdue row |
| Guardian walk vs predation controls | no | partial | partial | Walk stamps predation (`src/farmbench/engine/species-husbandry.ts:453-475`); efficacy is `guardianWalkReduction` (`:590-625`); protection is measured (`src/farmbench/engine/predation.ts:460-534`); risk band and protection are observed (`src/farmbench/engine/observe.ts:1289-1291`) but no frontend module reads them |
| Opt into predation management | no | partial | partial | `manage_predation` registers, installs controls, assigns a guardian and reads status (`src/farmbench/tools/registry/predation.ts:23-171`); `registerPredation` (`src/farmbench/engine/predation.ts:237-266`); no Guided entry |
| Chore board sorted overdue-first with a primary button | no | no | no | No component renders a chore board; `AnimalsDesk` has only herd, housing and record cards (`src/_astro/src/components/game/animals-desk.tsx:848-1134`) |
| Species card with registered state and unlock line | no | partial | no | Registration exists in state (`src/farmbench/engine/state/herd-state.ts:76-98`); no observation field and no card |
| Brooder panel with safe band and warm-up | no | partial | no | `brooderTempC` and the 24-35 C band (`src/farmbench/engine/species-husbandry.ts:52-58,326-337`); no UI |
| Litter panel with decay bar and refresh | no | partial | no | Litter decays 2 points per unmanaged night (`src/farmbench/engine/species-husbandry.ts:45-49,928-1072`); no UI |
| Egg basket: units, dozens, value range | partial | partial | partial | `productUnits` is observed; eggs are valued at the fixed `EGG_CENTS_PER_DOZEN` (`src/farmbench/engine/automation-effects.ts:69`, `species-husbandry.ts:424`); no basket component |
| Guardian-dog card and yard siting | no | partial | partial | Walk and yard actions (`src/farmbench/engine/species-husbandry.ts:453-510`); siting alerts name secured/sheltered/water and assignment (`:703-730`); no card |
| Preview cost, labour, interval reset, effect | partial | partial | no | Generic dry run and `OutcomeBanner` only (`src/_astro/src/components/game/action-dialog.tsx:145-151,249-357`); the chore result returns cost and an egg lot id, not the state change (`src/farmbench/engine/species-husbandry.ts:566-583`) |
| Record-only chore labelled honestly | no | no | no | No surface distinguishes a stamp with a consumer from a record-only chore |
| Keyboard, non-colour status, units, reduced motion, plain copy | partial | no | no | The herd tabs have a roving keyboard model (`src/_astro/src/components/game/animals-desk.tsx:608-626`); the glossary has no brooder, litter, parasite-check or guardian-dog entry (`src/_astro/src/game/glossary.ts`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- `speciesChoreView` is computed in the observation tail (`src/farmbench/engine/observe-views.ts:5167-5170`) but is never spread into the returned observation, so even the due list is unavailable to the client; only the alert feed carries fragments.
- No frontend module reads `poultryBatches`, `predationRiskBand`, `predationProtectionPct` or `predationRecoverySteps`, all of which are already in `HerdObservation` (`src/farmbench/engine/observe.ts:1289-1291,1343-1344`).
- `speciesDetail` (litter, brooder, stamps, egg dozens) is part of herd state but not of `HerdObservation` or `HerdDetailView` (`src/farmbench/engine/observe.ts:1254-1382`), so the panels have no data to read.
- The Animals tab's tool filter excludes `perform_species_chore`, `register_species_detail`, `get_species_status` and `manage_predation`; they exist only in the all-tools dialog (`src/_astro/src/components/game/office-dialog.tsx:74-78`).
- A chore result returns only `costCents` and, for eggs, `eggLotId`; the advertised effect (`litter 62 -> 90`, `+2 health`) is not in the result, so the post-commit card cannot show it without re-reading state.
- No panel separates the dog walk from registered predation controls, and no row labels a record-only chore.

## Proposed UX

- **Chore board (top of the Animals desk, one card):** rows sorted overdue first - species icon, herd, chore name, `every 14 d`, `last done day 183`, `next due day 197` or `2 d overdue`, cost, and a one-line consumer (`litter -> condition`, `eggs -> inventory`, `hoof -> health note`, or `record only`). One primary `Do chore` button per row; no separate panel per chore type.
- **Species card (herd page, Home tab):** species, `Registered` or `Not registered`, the chores it unlocks, and one plain line: `Registration is free and unlocks brooder, litter and egg chores.` A registered herd replaces the button with what is registered.
- **Chore sheet:** herd and chore fixed at the top, interval and last-done context, cost, labour, `Next due: day 197`, and the expected effect. For brooder and litter the sheet shows a compact control: temperature with the safe band and a `Warm up` action, or litter condition with a decay bar and a `Refresh` action. Confirm posts the stamp and says the next due day.
- **Egg basket strip:** `Eggs 34 units - 2.8 dozen - ~$8.40 at the reference price` with the reference price labelled and a link to the egg lots; sale price replaces the estimate once eggs are sold.
- **Guardian-dog card (dog herds only):** the dog, its yard (`secured`, `sheltered`, `water`), the herds it is assigned to, `Walk dogs` with its interval, and a separate line `Predation management: not registered - opt in` that opens its own confirm.
- **Result card:** a dated stamp, the state change when the engine publishes it, the inventory or care note, and `next due day`. A duplicate same-day call reads `Already done this phase - nothing was charged`.
- **Empty state:** `No species detail registered. Register a poultry, small-ruminant or guardian-dog herd to unlock its chores.`
- **Primary flow:** open Animals -> read the board -> register a herd -> do the brooder chore -> read the stamp and next due day -> collect eggs -> see the basket and the egg lot -> walk the dog -> opt into predation if the walk alone is not enough.

## Data and server needs

- Add a bounded `DeskViews.speciesCare` slice in `src/_elysia/app/src/protocol.ts:931-963`, built in `src/_elysia/app/src/sessions/observation.ts:610-653` from `speciesChoreProjection`, per-herd `speciesDetail`, yard siting and predation protection; the projection already exists (`src/farmbench/engine/observe-views.ts:5167-5170`).
- Extend `HerdDetailView` (`src/farmbench/engine/observe.ts:1366-1382`) with `speciesDetail`, `poultryBatches` and the predation fields, all of which are herd state or already observed.
- Return the applied state change (litter before/after, brooder before/after, health delta, eggs credited) in the chore result (`src/farmbench/engine/species-husbandry.ts:566-583`) so the stamp can be honest without a second read.
- Publish the egg reference value and its basis beside `productUnits`; keep the fixed `EGG_CENTS_PER_DOZEN` labelled as a reference, not a market quote.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); herd and lot ids are player-visible.

## Accessibility

- Keyboard: board -> row -> chore sheet -> confirm, with focus trapped in the sheet and restored to the row; species panels use arrow-key tabs.
- No colour-only status: due, overdue and healthy each carry an icon and a word; the brooder band and litter bar have text values.
- Units: eggs, dozens, C, days and $ - tabular figures.
- The board has a caption and row headers; able to be read as a plain list without the bars.
- Reduced motion removes the stamp animation and the egg count-up (which ends on the settled number); sound is opt-in.
- Plain copy: brooder, litter, parasite check and guardian dog are explained on first use, not assumed.

## Player mental model and learnability

- **Prerequisites:** animals have needs that change by species; chores repeat on intervals; a dog can protect a flock.
- **Likely misconception:** "One chore done today covers the week." Each chore resets its own interval, and the row shows the next due day; the first overdue chore explains what it costs.
- **First success:** registering a herd and finishing its first chore with a visible effect.
- **Teaching order:** registration, then the brooder, then eggs, then litter, then a small-ruminant check, then the dog walk, then predation.
- **Safe practice:** a practice farm; chores are cheap and repeatable, and a duplicate call is rejected without a charge.

## Usability risks

- **A chore is repeated the same day and double-charged** - prevention: the row says `done today, next in N days`; recovery: the rejection is non-destructive and the journal shows no charge.
- **A stamp is assumed to change the animal** - prevention: each row names its consumer or says `record only`; recovery: the state history shows what changed.
- **The dog walk is assumed to stop predation** - prevention: the predation line distinguishes the walk from registered controls and shows which herds the dog is assigned to; recovery: install a control and see the risk change.
- **Egg value is trusted as the live price** - prevention: the basket labels the fixed reference; recovery: the sale price is shown when eggs are sold.
- **Brooder expiry is noticed only when chicks sicken** - prevention: the brooder row turns overdue with the health risk named; recovery: the warm-up action is the primary button.

## Emotional experience and pacing

- **Before:** a calm morning list.
- **During:** a pleasant rhythm of small completed tasks, with a prickle of worry when a brooder is cooling.
- **After:** quiet pride in a board with nothing overdue.
- **Peak and ending:** the first full day with every chore done is the peak; the season summary of eggs, health and care is the ending. Remove grind: intervals should teach, not demand busywork.

## Juice and feedback moments

- **Chore stamped** (level 1): the row ticks and shows the next due day; reduced motion: static tick; sound: none.
- **Eggs collected** (level 2): the basket count rises to the settled number and the egg lot chip appears; reduced motion: final count; sound: a soft cluck, opt-in.
- **Brooder warmed** (level 2): the temperature band moves into safe; reduced motion: static band; sound: none.
- **Guardian dog walk** (level 2): the dog card records the walk and a gentle path line; reduced motion: static card; sound: a soft bark, opt-in.

## Open questions

- Should chores be shown per chore or per herd once several species are registered?
- Is the guardian-dog walk better as a chore or as a predation control with a visible risk effect?
- How many repeated chores per day is teaching, and how many is grind?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every eligible species can be registered for free, and a repeat registration is explained.
- [ ] Each chore shows its interval, next due day, cost and effect before it is done.
- [ ] A duplicate same-day chore is rejected without a charge.
- [ ] A chore that only records a stamp is labelled record-only.
- [ ] Missed chores produce an observable notice and any neglect penalty on both owner-run and crewed farms.
- [ ] The guardian-dog walk and predation management are shown as separate effects on risk.
- [ ] The season summary separates technical support from economic viability.

## Core dependencies (out of scope)

- Chore intervals and effects, litter and brooder state, egg value, care stamps, neglect penalties, predation risk and Night passes are engine-owned; the UI displays their results.
- The walk stamp feeds `guardianWalkReduction` only for herds the dog is assigned to (`src/farmbench/engine/species-husbandry.ts:590-625`); the UI must not claim a risk drop for the dog's own herd until the engine applies one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): welfare breakdown; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `speciesChoreView` is computed in the observation tail (`src/farmbench/engine/observe-views.ts:5167-5170`) but is never spread into the returned observation, so even the due list is unavailable to the client; only the alert feed carries fragments.
  - No frontend module reads `poultryBatches`, `predationRiskBand`, `predationProtectionPct` or `predationRecoverySteps`, all of which are already in `HerdObservation` (`src/farmbench/engine/observe.ts:1289-1291,1343-1344`).
  - `speciesDetail` (litter, brooder, stamps, egg dozens) is part of herd state but not of `HerdObservation` or `HerdDetailView` (`src/farmbench/engine/observe.ts:1254-1382`), so the panels have no data to read.
  - The Animals tab's tool filter excludes `perform_species_chore`, `register_species_detail`, `get_species_status` and `manage_predation`; they exist only in the all-tools dialog (`src/_astro/src/components/game/office-dialog.tsx:74-78`). - likely addressed - verify
  - A chore result returns only `costCents` and, for eggs, `eggLotId`; the advertised effect (`litter 62 -> 90`, `+2 health`) is not in the result, so the post-commit card cannot show it without re-reading state. - likely addressed - verify
  - No panel separates the dog walk from registered predation controls, and no row labels a record-only chore. - likely addressed - verify
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
