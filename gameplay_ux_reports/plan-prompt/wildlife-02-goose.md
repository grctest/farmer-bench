# Goose pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-02-goose.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Goose scouting and deterrent tools exist behind More tools, and wildlife alerts mention pressure, but the dashboard has no goose card, season wheel, threshold verdict, control list or damage estimate.

## What the prompt asks for

- Make goose pressure seasonal and short-windowed so the player prepares before the flock.
- Show pressure against the break-even threshold before any control is bought.
- Make damage visible on the crop, capped and honestly estimated.
- Keep controls bounded (four per field), temporary and subject to habituation.
- Teach observation hygiene: an old sighting is not a licence to act.
- Provide a Goose card, observation line, threshold card, control list, damage card and season summary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Goose card with pressure and season | no | no | no | No wildlife projection in `TurnContext` (`src/_elysia/app/src/protocol.ts:647-671`); profile exists (`src/farmbench/engine/wildlife.ts:45-54`) |
| Scout the field | no | partial | no | `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:31`) in More tools / Manual |
| Observation age / stale chip | no | partial | no | `get_wildlife_status` returns `observationAgeDays` and `staleObservation` (`wildlife.ts:163-250`) |
| Threshold card | no | partial | no | Status returns `economicThreshold` and `netBenefitCents`; no UI |
| Install deterrent | no | partial | no | `install_wildlife_control` (`wildlife.ts:114`); controls include `bird_netting` and `repellent` (`src/farmbench/engine/wildlife.ts:107-123`) |
| Control list with days left and habituation | no | partial | no | Status returns `efficacy`; decay is engine-side (`wildlife.ts:273-290`), no labels |
| Damage card (¢ and share) | no | no | no | `wildlifeFieldFactor` applies a capped yield loss (`wildlife.ts:522-531`); no view |
| Season summary including mismatch | no | no | no | `peakDay 120`, `spreadDays 90`, vulnerable `0-150` (`wildlife.ts:49-52`); not rendered |
| Flock-window badge | no | no | no | No season state in the client |
| Cap and duplicate refusals explained | no | partial | no | Engine codes only (`wildlife.ts:653-667`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No goose surface.** Pressure exists only as an alert string (`Wildlife pressure 71% on Field 2 (goose)`).
- **The season is hidden.** The vulnerable window `0-150` with a peak at day 120 is exactly the "prepare before the flock" information, but it is not projected.
- **No flock badge.** The player cannot tell the window is open.
- **No threshold verdict.** Buying `bird_netting` at low pressure is silent until the engine refuses it.
- **Damage is invisible.** The yield factor silently reduces the crop.
- **Control lifecycle is invisible.** Days left and habituation are computed but not shown.
- **Stale observations are easy to miss.** The only warning is inside a text result.

## Proposed UX

- **Goose card** in a Wildlife group: silhouette, pressure meter, threshold marker, and a `Flock season` badge while the vulnerable window is open. A season wheel shows the band and the day-120 peak.
- **Season summary sentence:** `Geese are around in the early season; the peak is day 120` - and when the peak falls outside the active window, show both and say so plainly.
- **Observation line:** `Scouted day 22 - 14 birds, pressure 0.71` with `fresh` / `aging` / `stale` and `Scout again`.
- **Threshold card:** `Netting pays while pressure is above 0.44. Below it you spend more than you save.`
- **Control list:** `Bird netting · 3,400¢/ac · efficacy 70% · 96 days left · familiar` with `Remove`, plus a `worth it` verdict.
- **Damage card:** `Estimated loss 3,100¢ · 3% of crop value`, cap stated from the server value.
- **Primary flow:** (1) the flock-season badge appears on the goose card; (2) the player scouts near the pond; (3) the threshold card says `worth it`; (4) they install netting with a cost preview; (5) the damage card falls over the next days; (6) when habituation rises the row says `Replace it`.

## Data and server needs

- Project the shared `wildlife` block: per-species pressure, season window/peak, observation age, damage share and cap, controls with efficacy/days left/habituation and threshold/payback per control.
- Expose `WILDLIFE_PROFILES` season fields and the control catalogue to the client.
- Return typed refusals (`BELOW_ECONOMIC_THRESHOLD`, `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONTROL`) with the numbers needed for the card.
- Surface the damage factor on the field card and in the harvest receipt.
- Post an inbox receipt for scouting and installs.

## Accessibility

- Keyboard path field card -> goose card -> action -> confirm.
- Season and pressure use text plus icons; the wheel has a text summary.
- Amounts carry units and use tabular figures.
- Reduced motion: static wheel and instant updates.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout and decide on a control without reading JSON or a tool name.
- [ ] Goose season and pressure are visible before the window.
- [ ] Damage is a crop effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale-observation rules are enforced with reasons.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, the cap and threshold are engine calibration.
- Control catalog values, habituation and duration are engine and catalog data.
- The active-days window and peak are profile values; the UI renders both.
- Crop damage reaching the lot is engine settlement.
