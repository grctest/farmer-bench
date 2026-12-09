# Deer pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-01-deer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Deer scouting, control installation and status tools exist and wildlife alerts surface pressure, but there is no deer card, season wheel, threshold card, control list, damage card or habituation display.

## What the prompt asks for

- Make deer a seasonal pressure the player can read: a profile card, an observation, a pressure number against a break-even threshold.
- Show the damage reaching the crop: a yield or lot-quality effect, never just a scouting note.
- Teach that control is an economic decision: below the threshold, controls cost more than they save.
- Keep controls bounded, honest and temporary: a cap per field, habituation, duration.
- Make observations expire: stale data is labelled, not trusted.
- Provide a Deer card, observation line, threshold card, control list, damage card and season wheel.
- Enforce the four-control cap and refuse below-threshold purchases with an explicit override.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Deer card with pressure and season | no | no | no | No wildlife projection in `TurnContext` (`src/_elysia/app/src/protocol.ts:647-671`); species profiles exist (`src/farmbench/engine/wildlife.ts:34-44`) |
| Scout the field | no | partial | no | `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:31`) is a specialist tool in More tools / Manual |
| Fresh observation with age chip | no | partial | no | `get_wildlife_status` returns `observationAgeDays` and `staleObservation` (`wildlife.ts:163-250`); result is inbox text |
| Threshold vs pressure vs control cost | no | partial | no | `get_wildlife_status` returns per-control `economicThreshold`, `netBenefitCents`; no card |
| Install control | no | partial | no | `install_wildlife_control` (`wildlife.ts:114`) with a generic form |
| Control list with efficacy, days left, habituation | no | partial | no | Status returns `controls[].efficacy`; habituation is implied by decay (`src/farmbench/engine/wildlife.ts:273-290`) but not labelled |
| Damage as a crop effect | no | no | no | `wildlifeFieldFactor` reduces yield (`wildlife.ts:522-531`), but no view shows it |
| Season wheel | no | no | no | `peakDay 210`, `spreadDays 150`, vulnerable `0-365` (`wildlife.ts:39-43`) are not rendered |
| Stale-observation enforcement | no | partial | no | Engine marks stale after 30 days (`wildlife.ts:142-148`); the UI shows it only as text |
| Four-control cap with reason | no | partial | no | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`wildlife.ts:139`); refusal is a tool code |
| Journal/inbox result | partial | partial | no | Wildlife alert text (`wildlife.ts:808-858`) in the journal; inbox only informational results (`manager.ts:830-880`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No deer surface at all.** The species exists only as an alert string and a tool result.
- **The season profile is engine-only.** `peakDay`, `spreadDays` and the vulnerability window (`wildlife.ts:39-43`) are exactly what the season wheel needs, but they are not projected.
- **Threshold is hidden.** `get_wildlife_status` computes per-control payback, yet the Guided dialog never shows it; an install below break-even is refused by the engine with a bare code (`BELOW_ECONOMIC_THRESHOLD`).
- **Damage is invisible.** The field factor silently reduces yield; the player never sees "deer cost you 4% of this field".
- **Habituation is not labelled.** Efficacy decays each day (`wildlife.ts:273-290`) but the list would show only an efficacy number, if it were rendered.
- **Cap and duplicate refusals are codes.** `RECORD_CAP_EXCEEDED` and `DUPLICATE_CONTROL` have no explanation or next step.
- **Stale observations can still be submitted.** The status read is honest, but the install form does not warn that the last sighting is 41 days old.

## Proposed UX

- **Wildlife group on the farmstead map** with one card per active species. **Deer card:**
  - Silhouette, `Present` band, pressure meter with a number, and a threshold marker.
  - Season wheel: a year ring with the vulnerable band and a peak marker at day 210, plus a text summary `Most deer pressure is late summer; the peak is day 210`.
  - `Scouted day 142 - 3 sightings, pressure 0.62` with an age chip (`fresh`, `aging`, `stale`) and `Scout again`.
- **Threshold card:** `Controls pay while pressure is above 0.48. Below it, the damage avoided is less than the control cost.`
- **Control list:** type, cost, efficacy, days left, habituation (`fresh`, `familiar`, `ignored`) and `Remove`. Each row has a `worth it` / `not worth it` verdict.
- **Install sheet:** selected control, cost, expected efficacy, days of effect, and the break-even verdict. Below the threshold the button reads `Below break-even - controls cost more than they save` and requires an explicit `Buy anyway` checkbox.
- **Damage card:** `Estimated loss 4,200¢ · 4% of this field's crop value`, with the cap explained from the server value (`Wildlife damage is capped at 18% of this field's crop value` - the prompt's 40% is illustrative; the UI must read the real cap).
- **Primary flow:** (1) the deer card appears after the first corn stand; (2) the player scouts; (3) the threshold card compares pressure and cost; (4) they install a fence if it pays; (5) the control row shows efficacy and habituation; (6) next week's damage card shows the reduced loss.

## Data and server needs

- Project a `wildlife` block into `TurnContext`: per field, `seamActive`, `observedPressure`, `pressureBySpecies`, `observationAgeDays`, `staleObservation`, `lastObservation`, `damageFactor`, `damageSharePct`, `damageCapPct`, installed controls (`controlId`, `efficacy`, `daysLeft`, `habituation`, `netBenefitCents`) and per-species profile (`name`, `peakDay`, `spreadDays`, `vulnerableFromDay`, `vulnerableToDay`, `crops`).
- Expose the control catalogue with cost/acre, efficacy, persistence and habituation (`wildlifeControlCatalogue`, `wildlife.ts:176-195`).
- Return typed refusals for `install_wildlife_control`: `BELOW_ECONOMIC_THRESHOLD` (`netBenefitCents`, `economicThreshold`, `observedPressure`), `RECORD_CAP_EXCEEDED` (`maxControls`, `installed`), `DUPLICATE_CONTROL` (`controlId`).
- Show the damage effect on the field card, not only in the yield settlement.
- Add an inbox receipt for scouting and control installation with cost and damage delta.

## Accessibility

- Keyboard path field card -> Wildlife card -> scout/install -> confirm.
- Species and pressure bands use text and icons, not colour alone.
- The season wheel has a textual season summary.
- Units (`¢`, `acres`, `days`); tabular figures.
- Reduced motion: the wheel is static.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout, read the threshold and install a control without reading JSON or a tool name.
- [ ] Deer pressure and season are visible.
- [ ] Damage is shown as a crop effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation before purchase.
- [ ] Below-threshold purchases are discouraged and require an explicit override.
- [ ] The four-control cap is enforced with a clear reason.
- [ ] Stale observations are labelled and cannot be silently used.

## Core dependencies (out of scope)

- Seasonal pressure curves, damage per animal-day, the damage cap and the economic threshold are engine calibration (`src/farmbench/engine/wildlife.ts:34-153, 322-340`).
- Control catalog entries, efficacy, cost, duration and habituation are engine and catalog values (`wildlife.ts:96-131`).
- Observation noise and expiry are engine rules; the UI shows age and confidence.
- Crop loss reaching yield or lot quality is engine settlement (`wildlife.ts:522-531`).
