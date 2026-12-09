# Vole pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-04-vole.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Vole scouting, rodent control and status tools exist behind More tools, but there is no vole card, year-round season wheel, habitat note, threshold verdict, control list or storage-damage surface.

## What the prompt asks for

- Make vole pressure a year-round background threat with an early peak, not a one-week event.
- Show that damage can hit root crops and quality as well as yield.
- Keep decisions economic: threshold before purchase.
- Enforce the four-control cap and habituation so the answer is not "buy everything".
- Make observations expire and be clearly dated.
- Provide a Vole card, habitat note, observation line, threshold card, control list and damage card for field and storage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Vole card with pressure | no | no | no | No wildlife projection in `TurnContext` (`src/_elysia/app/src/protocol.ts:647-671`); profile `peakDay 30`, spread `120`, year-round (`src/farmbench/engine/wildlife.ts:65-74`) |
| Year-round band and early peak | no | no | no | Profile fields exist (`wildlife.ts:69-72`); not rendered |
| Habitat note | no | no | no | No species copy in the client |
| Scout observation | no | partial | no | `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:31`) in More tools |
| Threshold card | no | partial | no | `get_wildlife_status` returns threshold/payback (`wildlife.ts:163-250`); text only |
| Install control | no | partial | no | `install_wildlife_control` (`wildlife.ts:114`); `rodent_control` targets vole (`src/farmbench/engine/wildlife.ts:125-132`) |
| Control list with habituation | no | partial | no | Efficacy is returned; habituation is decay only (`wildlife.ts:273-290`) |
| Damage to crop and storage | no | no | no | `wildlifeFieldFactor` caps field damage (`wildlife.ts:522-531`); storage loss is engine settlement with no view |
| Stale observation labelled | no | partial | no | 30-day rule (`wildlife.ts:142-148`); status text only |
| Cap with reason | no | partial | no | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`src/farmbench/engine/wildlife.ts:139`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No vole surface.** The species is invisible until an alert fires.
- **The year-round story is lost.** A wheel showing a full-year band with a day-30 peak is the whole point; nothing renders it.
- **Storage is not in the UI.** Root-crop storage and lot quality exist in the engine, but no card links a vole sighting at the storage edge to a stored lot.
- **Threshold and net benefit are hidden.** `rodent_control` can be bought below break-even and only fails after submit.
- **Habituation has no words.** A decaying efficacy number is not self-explanatory.
- **Stale sightings are easy to act on.** The age is returned but not enforced in the Guided form.

## Proposed UX

- **Vole card** in the Wildlife group, present even out of the field season: silhouette, pressure meter, threshold marker, and a year wheel with a full band and a day-30 peak. A habitat sentence: `Runs cluster along grass margins and near root storage`.
- **Observation line:** `Scouted day 12 - 9 runs, pressure 0.55` with an age chip and `Scout again`.
- **Threshold card:** `Rodent control pays while pressure is above 0.51.`
- **Control list:** `Rodent control · 1,400¢/ac · efficacy 62% · 41 days left · familiar` with `Remove` and a verdict.
- **Damage card:** field estimate in `¢` and share, plus a storage line `Root cellar: 2 lots at risk, estimated 1,800¢` when storage loss applies. The cap comes from the server.
- **Winter nudge:** a suggestion card `Cold spell - voles work under cover. Check margins and storage` with `Scout`.
- **Primary flow:** (1) the card shows pressure rising in the cold season; (2) the player scouts the margin; (3) the threshold says `worth it`; (4) they install rodent control; (5) the control row counts down and habituates; (6) the damage card updates for field and storage.

## Data and server needs

- Project the shared `wildlife` block into `TurnContext`, including the season profile (`peakDay`, `spreadDays`, vulnerable window) and controls with habituation.
- Expose storage-loss inputs for root lots (lot id, estimated loss cents, affected by wildlife) if the engine settles them per lot.
- Return typed refusals with numbers for threshold, cap and duplicate.
- Surface the field damage factor on the field card and the storage loss in the inventory row.
- Post an inbox receipt for scouting and installs.

## Accessibility

- Keyboard path through the field card and the vole card.
- Bands and species use text and icons.
- The season wheel has a text summary.
- Amounts carry units; tabular figures.
- Reduced motion: static wheel.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout and act on voles without reading JSON or a tool name.
- [ ] The year-round season and early peak are visible.
- [ ] Damage applies to the crop or storage, not just a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] The cap and stale observations are enforced.
- [ ] A refusal changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, cap and threshold are engine calibration.
- Control values and habituation are engine and catalog data.
- Storage-loss modelling is engine settlement.
