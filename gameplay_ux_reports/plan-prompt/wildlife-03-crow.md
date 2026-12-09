# Crow pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-03-crow.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Crow scouting, netting and status tools exist and the engine raises a sunflower bird-exposure alert, but there is no crow card, vulnerable-stage banner, threshold verdict, stand-loss card or season display.

## What the prompt asks for

- Make crow pressure visible in its real window: fresh seed and seedlings are the vulnerable stage.
- Show the season honestly, including any disagreement between active window and peak day.
- Put damage on the stand: a reduced plant count or lower lot quality, not a scouting note.
- Keep control economic: threshold first, purchase second, habituation later.
- Bound and expire observations so the player acts on fresh information.
- Provide a Crow card, vulnerable-stage banner, observation line, threshold card, control list and damage card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crow card with pressure | no | no | no | No wildlife projection in `TurnContext` (`src/_elysia/app/src/protocol.ts:647-671`); profile `peakDay 200`, vulnerable `40-260` (`src/farmbench/engine/wildlife.ts:55-64`) |
| Vulnerable-stage banner | no | no | no | Stage is in field tiles (`view-model.ts:72-88`) but no crow risk is attached |
| Scout observation | no | partial | no | `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:31`) in More tools |
| Threshold card | no | partial | no | `get_wildlife_status` returns threshold and payback (`wildlife.ts:163-250`); text only |
| Install netting / scare | no | partial | no | `install_wildlife_control` (`wildlife.ts:114`); `bird_netting` targets crow and goose (`src/farmbench/engine/wildlife.ts:107-114`) |
| Stand loss as an effect | no | partial | no | A sunflower bird-exposure alert exists (`src/farmbench/engine/observe-alerts.ts:1305-1320`); yield loss factor is otherwise invisible (`wildlife.ts:522-531`) |
| Season mismatch shown | no | no | no | Peak and active window are separate profile fields (`wildlife.ts:59-62`); not rendered |
| Stale observation handling | no | partial | no | 30-day expiry (`wildlife.ts:142-148`); status text only |
| Cap / duplicate refusals | no | partial | no | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`wildlife.ts:139`); codes only |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No crow surface.** Only an alert line about sunflower exposure names the species.
- **The vulnerable stage is not linked to the species.** The field knows its crop and stage, and the crow profile knows its window, but nothing joins them into `Seedlings - crows can pull the stand, 12 days of risk left`.
- **Season mismatch would be hidden.** The profile has both a peak day and a vulnerable band; a wheel must show both rather than smoothing one away.
- **Threshold and damage are invisible.** Netting below break-even only fails after submit; stand loss is buried in settlement.
- **No habituation labels.** Netting decays at `0.0005`/day (`wildlife.ts:113`), which should read as `fresh` -> `familiar` over the season.
- **Stale observation is only a field in a text dump.**

## Proposed UX

- **Crow card** in the Wildlife group: silhouette, pressure meter, threshold marker, and a season wheel with both the active band (`40-260`) and the peak marker (`200`). When they do not overlap, a note says `The profile's peak day falls outside its active window - shown as-is`.
- **Vulnerable-stage banner** above the field chores when a seedling stand is in the window: `Seedlings - crows can pull the stand · 12 days of risk left` with `Scout` and `Install netting`.
- **Observation line:** `Scouted day 61 - pressure 0.44`, age chip and `Scout again`.
- **Threshold card:** break-even in words and cents, with a `worth it` / `not worth it` verdict for each available control.
- **Control list and damage card** as in the other species reports, with the cap read from the server.
- **Primary flow:** (1) plant corn; (2) the banner appears; (3) scout; (4) the threshold card recommends netting; (5) install with cost preview; (6) the stand-loss card stops falling; (7) replace the net when habituation rises.

## Data and server needs

- Project the shared `wildlife` block (pressure by species, season window and peak, observation age, control states, threshold/payback, damage share and cap) into `TurnContext`.
- Include the field's crop/stage and days of vulnerability remaining so the banner can be specific.
- Return typed refusals (`BELOW_ECONOMIC_THRESHOLD`, `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONTROL`).
- Expose stand-loss or quality loss caused by wildlife in the harvest/settlement readout.
- Post an inbox receipt for scouting and netting.

## Accessibility

- Keyboard path field card -> crow card -> action -> confirm.
- Season and pressure use text plus icons; the wheel's text summary includes the mismatch note.
- Amounts carry units; tabular figures.
- Reduced motion: static wheel.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout and protect a stand without reading JSON or a tool name.
- [ ] The vulnerable crop stage and crow season are visible.
- [ ] A peak/active-window mismatch is shown, not hidden.
- [ ] Damage is a stand or lot effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] The cap and stale observations are enforced with reasons.

## Core dependencies (out of scope)

- Seasonal pressure curves, damage per animal-day, cap and threshold are engine calibration.
- Control values, habituation and duration are engine and catalog data.
- The active-days window and peak day are profile values; the UI displays both.
- Stand-loss and lot-quality settlement are engine rules.
