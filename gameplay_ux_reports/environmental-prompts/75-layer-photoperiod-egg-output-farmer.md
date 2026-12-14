# Layer photoperiod egg output - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/75-layer-photoperiod-egg-output-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models photoperiod bounds, the stimulatory point, molt suppression, shell quality and nightly egg accrual, and the herd observation publishes light hours, lay multiplier, molt state and shell quality, but the Guided Animals desk reads none of them: there is no flock card, light panel, molt card, egg production panel or season curve.

## What the prompt asks for

- Flock card: birds, age band, health, light hours, lay multiplier as a factor and molt badge - all before the egg count.
- Light panel: a slider from minimum to maximum hours with the stimulatory point marked, the current setting, cost per day and the expected lay effect as a labelled range.
- Egg production panel: yesterday's eggs as settled, tomorrow's as an estimate, the grade split and a shell-quality note naming its drivers.
- Molt card: method, duration, welfare checklist and the lay suppression explained.
- Nightly lot journal entry: one line per night with count and grade, linking to the flock.
- Warnings: hours near maximum, a molt without welfare preconditions, feed quality hurting shells, and a light change whose multiplier has not moved yet ("it may take days", not a fake result).
- Never hide: the lay response is a curve, lighting has a cost, and shell quality comes from feed and health.
- Progression: one flock and the slider first, then the stimulatory point, molt and shells, then multiple flocks in the recap.
- Accessibility: keyboard path card -> panel -> slider -> confirm with focus return, text and icons for light/molt, tabular figures, reduced motion, plain words for "photoperiod", "stimulatory point", "molt" and "lay multiplier".
- Workers: daily chores are work orders; a missed egg collection is shown on the flock card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock card: light hours, lay multiplier, molt state before the egg count | no | partial | no | Published in the herd observation as `eggLay`/`flock` (`observe-alerts.ts:3676-3698`); not in `HerdChoice` (`entity-choices.ts:83-95`) or `HerdSnapshot` (`herd-plan.ts:35-52`); the herd list drops nested objects (`animals-desk.tsx:773-790`) |
| Light programme as a real bounded action with cost and persistence | partial | yes | partial | `poultry-light` action (`action-catalog.ts:684-694`), bounds 8-18h (`poultry.ts:40-41,543-548`), persisted on batches (`poultry.ts:566-575`); the engine charges nothing for light (`costCents: 0`, `poultry.ts:570-580`) |
| Lay response shown as a factor with the stimulatory point marked | no | partial | no | Multiplier formula `lightFactor = (light-10)/(14-10)` (`poultry.ts:647-651`); `manage_poultry status` returns `layMultiplier` per batch (`registry/poultry.ts:244-272`); no curve or marker in the UI |
| Nightly egg write once, with count, grade and shell quality, never double-posted | partial | partial | partial | Accrual applies the multiplier (`livestock-tick-helpers.ts:542-550`); collection books `EGG-CHORE-<herd>-<year>-<day>` only if absent (`species-husbandry.ts:415-444`); grade from shell quality and housing (`:90-114`); the lot posts on the collect chore, not automatically each night |
| Egg production panel: yesterday settled, tomorrow estimate, grade split, shell drivers | no | partial | no | `productUnits` shows in the Production section (`herd-plan.ts:206-216`); shell quality is only changed by molt (`poultry.ts:624,856`); no panel exists |
| Molt card: method, duration, welfare checklist, suppression explained | partial | partial | no | `poultry-molt` action (`action-catalog.ts:695-705`); cost 2500c, 45-day recovery (`poultry.ts:33,43,582-637`); no welfare checklist beyond phase and funds |
| Season production curve across light regimes | no | no | no | No curve component or recap section (`season-recap.ts:17-39`) |
| Warnings: max hours, molt preconditions, feed hurting shells, multiplier lagging | partial | partial | no | Light-below-stimulatory and shell alerts (`poultry.ts:968-993,1101-1106`); molt alert (`:969-976`); no feed-to-shell link and no "may take days" state |
| Accessibility: keyboard path, text plus icon, tabular units, reduced motion, plain words | partial | partial | no | Generic action dialog is keyboard operable; no slider, no molt icon set, and no glossary entry for photoperiod or molt (`glossary.ts` has none) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- The Animals desk has no poultry identity at all: `HerdChoice` and `HerdSnapshot` carry no light hours, lay multiplier, molt state or shell quality, even though the observation publishes them (`observe-alerts.ts:3676-3698`).
- The light action is a generic form with `hours` and `batch_id` inputs (`action-catalog.ts:684-694`); there is no slider, no stimulatory marker, no expected-effect preview and no cost because the engine charges none.
- No egg production panel separates settled from estimated counts, and no grade split or shell-quality drivers are shown.
- The molt action shows no duration, no recovery countdown and no welfare checklist; `startForcedMolt` gates only on laying phase and cash (`poultry.ts:582-637`).
- No nightly egg-lot journal line: the lot appears only when the player runs the collect chore (`species-husbandry.ts:415-444`), and the day recap carries no lot lines (`feedback.ts:76-120`).
- No season curve comparing maintained light, short days and molt.
- Shell quality has no feed or health driver in the engine, so the copy "the shell quality your feed and health earned" cannot be shown honestly yet.

## Proposed UX

- **Flock card (Animals tab, poultry section):** birds, age band, health, light hours, lay factor ("0.86 x"), molt badge and egg units waiting - all above the egg count; one primary verb (Collect eggs) plus Set light and Molt.
- **Light panel:** a range slider 8-18h with a tick at 14h labelled "stimulatory point"; below it the current setting, the expected lay factor as a labelled band, and an honest "lighting cost not modelled yet" line if no cost exists. Buttons are "Preview" then "Set light".
- **Egg production panel:** yesterday's collected eggs as settled with grade split, today's accrued units as an estimate, and a shell-quality chip whose note names only real drivers ("shell quality is set at 96% and steps with molt").
- **Molt card:** cost, 45-day recovery, expected lay suppression, an explicit checklist (laying batch, cash, recovery clear) and the estimated return date; confirm requires reading the suppression line.
- **Nightly journal line:** "Night 34: 22 egg units accrued to flock L1; collect to book the lot" with a link to the flock, and one "Egg lot booked" line with `eggLotId`, grade and shell quality after collection.
- **Season recap:** a production curve by light regime with a table toggle.
- **Empty state:** "No eggs yet. The first lot posts after the flock reaches laying age."
- Primary flow: Animals -> flock -> read light/multiplier/molt -> move the slider with the factor preview -> confirm -> next night read the accrual -> collect -> read the lot line.

## Data and server needs

- Surface `eggLay` (`layingHead`, `layMultiplier`, `uncollectedEggs`) and `flock` (`photoperiodHours`, `daysToMolt`, `moltRecoveryRemaining`) from the herd observation (`observe-alerts.ts:3676-3698`) into `HerdChoice`/`HerdSnapshot` (`entity-choices.ts:83-95`, `herd-plan.ts:35-52`).
- The herds array already passes through the wire as an engine-shaped slice (`protocol.ts:1200`, `observation.ts:1190`), so this is a frontend read change, not a new route.
- Add an egg production history series (per-day accrued, collected, grade split, shell quality) for the panel and the season curve.
- Publish the stimulatory hours and the light factor curve from `poultry.ts:42,641-655` so the slider marker is engine-derived.
- Add a daily lighting cost to the engine (currently `costCents: 0`, `poultry.ts:570-580`) or remove the cost claim from the copy.
- Add feed/health drivers to `shellQualityPct` (currently only molt changes it, `poultry.ts:624,856`) or keep an honest "no feed driver yet" note.
- Extend the collect result journal with `eggLotId` and grade; the tool already returns `eggLotId` (`species-husbandry.ts:567-578`).

## Accessibility

- Keyboard path: flock card -> light panel -> slider (arrow keys, Page Up/Down) -> confirm; focus returns to the card.
- Light hours, multiplier and molt state are text plus icon, never brightness or colour alone.
- Hours, eggs, currency and grade use tabular figures; the multiplier is labelled a factor, not a percent.
- Reduced motion: the production curve snaps to its latest point; feather and dust particles are decorative and off by default.
- Plain words: "photoperiod (hours of light)", "stimulatory point", "molt" and "lay multiplier" are explained once in a glossary with entries added.

## Player mental model and learnability

- **Prerequisites:** hens need light to lay, they stop laying when they molt, and eggs have a grade.
- **Likely misconception:** more light is always better - students will push the slider to 18h; the stimulatory marker and the flat factor beyond 14h exist to correct this.
- **First success:** set 14h, see the factor rise honestly, and collect a larger lot the next day.
- **Teaching order:** light state -> multiplier -> egg lot -> stimulatory point -> molt, learned over a few nights.
- **Safe practice:** practice mode with a small flock; light changes are reversible and a molt is previewed with cost and recovery.

## Usability risks

- **The lay multiplier is shown but not applied** - prevention: the egg panel shows it as a factor on the count and the lot reconciles to it; recovery: a discrepancy line names the gap instead of hiding it.
- **Yesterday's count is read as tomorrow's forecast** - prevention: settled and estimated are visually separated and labelled; recovery: the history table shows actuals against estimates.
- **The egg lot double-posts** - prevention: one lot per night keyed by `EGG-CHORE-<herd>-<year>-<day>` (`species-husbandry.ts:415-416`); recovery: the journal lists duplicates with ids if they ever occur.
- **Trust risk: shell quality is read as feed-driven** - prevention: the shell note names only real drivers; recovery: the molt history shows what actually moved it.

## Emotional experience and pacing

- **Before:** curiosity - a dial to turn and a flock to watch.
- **During:** a calm nightly rhythm with a small suspense as the lot posts.
- **After:** satisfaction when the curve bends the way the theory said, and patience during a molt.
- **Peak and ending:** the peak is the first night at the stimulatory point with a full lot; the ending is the season curve. Remove opacity: the multiplier must never be a mystery factor.

## Juice and feedback moments

- **Light slider moves** (level 1): the factor preview updates with the stimulatory marker visible; reduced motion: numbers update in place; sound: none.
- **Egg lot posts** (level 2): the tray fills and the count settles with the grade split; reduced motion: final count with a 150 ms highlight; sound: soft clucks, opt-in.
- **Molt begins** (level 2): the molt badge appears and the curve dips honestly; reduced motion: static badge; sound: none.
- **Season curve completes** (level 3, milestone): the final segment draws and the regimes are compared once; reduced motion: static curve; sound: a short warm tone, opt-in.

## Open questions

- Should the stimulatory point be visible from day one or discovered by experiment?
- How long should the lay response lag behind a light change before the UI shows "settling"?
- Is a molt better as a player choice or a scheduled event with a warning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The flock card shows light hours, lay multiplier and molt state before the egg count.
- [ ] The light programme persists on the flock and shows its daily cost - or states honestly that no cost is modelled.
- [ ] The nightly egg write posts once and reconciles to the multiplier and molt state.
- [ ] Shell quality names its drivers - only those the engine actually applies.
- [ ] The stimulatory point is marked so more light is not assumed to always help.
- [ ] A light change with no immediate multiplier change shows a "may take days" note, not a fake result.

## Core dependencies (out of scope)

- The lay multiplier, stimulatory hours, molt suppression and egg settlement are engine behaviour; the UI displays them.
- The nightly poultry pass owns egg accrual, grade and shell quality (`poultry.ts:813-898`); the UI reports them.
- Egg revenue and NAV settlement are engine authority; the UI shows the ticket.
- A daily lighting cost and feed/health shell-quality drivers are engine calibration; the UI must not invent them in the meantime.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The Animals desk has no poultry identity at all: `HerdChoice` and `HerdSnapshot` carry no light hours, lay multiplier, molt state or shell quality, even though the observation publishes them (`observe-alerts.ts:3676-3698`).
  - The light action is a generic form with `hours` and `batch_id` inputs (`action-catalog.ts:684-694`); there is no slider, no stimulatory marker, no expected-effect preview and no cost because the engine charges none.
  - No egg production panel separates settled from estimated counts, and no grade split or shell-quality drivers are shown.
  - The molt action shows no duration, no recovery countdown and no welfare checklist; `startForcedMolt` gates only on laying phase and cash (`poultry.ts:582-637`).
  - No nightly egg-lot journal line: the lot appears only when the player runs the collect chore (`species-husbandry.ts:415-444`), and the day recap carries no lot lines (`feedback.ts:76-120`).
  - No season curve comparing maintained light, short days and molt.
  - Shell quality has no feed or health driver in the engine, so the copy "the shell quality your feed and health earned" cannot be shown honestly yet.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
