# Rabbit pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-05-rabbit.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Rabbit scouting, repellent installation and status tools exist in More tools, but the dashboard has no rabbit card, spring season wheel, browse note, threshold card, control list or damage estimate.

## What the prompt asks for

- Make rabbit pressure a short spring window the player can prepare for.
- Show damage on the crop or lot quality, capped and estimated.
- Keep control economic: threshold first, then cost, then habituation.
- Bound controls to four per field and expire observations after 30 days.
- Teach that habitat edges drive pressure, so mowing and fencing decisions matter.
- Provide a Rabbit card, browse note, observation line, threshold card, control list and damage card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rabbit card with pressure | no | no | no | No wildlife projection in `TurnContext` (`src/_elysia/app/src/protocol.ts:647-671`); profile `peakDay 60`, vulnerable `0-90` (`src/farmbench/engine/wildlife.ts:75-83`) |
| Spring band and peak | no | no | no | Profile fields exist (`wildlife.ts:79-82`); not rendered |
| Browse note (edges, hedgerows) | no | no | no | No species copy in the client |
| Scout observation | no | partial | no | `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:31`) in More tools |
| Threshold card | no | partial | no | `get_wildlife_status` returns threshold and net benefit (`wildlife.ts:163-250`); text only |
| Install fencing / repellent | no | partial | no | `install_wildlife_control` (`wildlife.ts:114`); `repellent` includes rabbit (`src/farmbench/engine/wildlife.ts:116-123`) |
| Damage as crop effect | no | no | no | `wildlifeFieldFactor` capped yield loss (`wildlife.ts:522-531`); no view |
| Stale observation and cap enforced | no | partial | no | 30-day expiry (`wildlife.ts:142-148`), cap 4 (`139`); refusal codes only |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No rabbit surface.** Only a generic wildlife alert can mention the species.
- **The spring window is hidden.** The `0-90` vulnerable band with a day-60 peak is the preparation signal; it is never shown.
- **Edge habitat is not taught.** The UI never says that damage clusters at field edges and hedgerows, so mowing/fencing choices have no framing.
- **Threshold and damage are invisible.** A control can be bought below break-even; browse loss is settled silently.
- **Habituation is not labelled.** The `repellent` profile decays at `0.009`/day (`wildlife.ts:122`), the fastest of any control, but the UI would show no warning.
- **Stale observations are not blocked in the form.**

## Proposed UX

- **Rabbit card** in the Wildlife group: silhouette, pressure meter, threshold marker and a season wheel with the spring band and peak. A `Spring window` badge appears while open.
- **Browse note:** `Damage clusters at field edges and hedgerows - mowing the margin reduces pressure.`
- **Observation line:** `Scouted day 58 - 6 sightings, pressure 0.48` with an age chip and `Scout again`.
- **Threshold card:** `Repellent pays while pressure is above 0.52` plus a `worth it` / `not worth it` verdict per control.
- **Control list:** `Repellent · 900¢/ac · efficacy 38% · 21 days left · familiar` with `Remove`.
- **Damage card:** estimated loss in `¢` and share of crop value, with the server's cap.
- **Primary flow:** (1) browse appears on young rows and the chip shows; (2) the player scouts the edge; (3) the threshold card compares pressure and cost; (4) they install repellent or fence with a preview; (5) the damage estimate falls; (6) the fast habituation prompts a rotation.

## Data and server needs

- Project the shared `wildlife` block into `TurnContext`, including the season profile and controls with habituation.
- Include an edge-pressure hint (`habitatEdge: true`, margin state) if the engine models it.
- Return typed refusals with numbers for threshold, cap and duplicate.
- Surface the field damage factor on the field card and in the harvest receipt.
- Post an inbox receipt for scouting and installs.

## Accessibility

- Keyboard path from field card -> rabbit card -> action -> confirm.
- Bands and species use text and icons.
- The season wheel has a text summary.
- Amounts carry units; tabular figures.
- Reduced motion: static wheel.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout and control rabbits without reading JSON or a tool name.
- [ ] The spring season and peak are visible.
- [ ] Damage is a crop or lot effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] The cap and stale observations are enforced.
- [ ] A refusal changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, cap and threshold are engine calibration.
- Control values, habituation and duration are engine and catalog data.
- Crop and lot damage settlement are engine rules.
