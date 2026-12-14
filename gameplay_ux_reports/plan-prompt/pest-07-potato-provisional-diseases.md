# Potato PVY and blackleg (provisional) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-07-potato-provisional-diseases.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - PVY and blackleg exist as two distinct provisional profiles and reach the Pests desk chips and the scout advisory, but "provisional" is one muted word with no ribbon, explanation, no-settlement statement or encyclopedia card, and scouting can still price a treatment for a disease whose loss will never settle.

## What the prompt asks for

- Present PVY and blackleg as two separate entries, each with its own profile, never collapsed into one.
- Mark both clearly as provisional / research in progress wherever they appear.
- Explain the late-blight relationship: late blight is the active potato problem; PVY and blackleg are informational.
- Never invent a loss, treatment charge or resistance penalty for a provisional disease; if a loss is claimed it must be real and settled, otherwise say "not yet simulated".
- Keep scouting able to surface each entry honestly.
- Show reference-only figures ($38/acre PVY, $32/acre blackleg, 55% / 50% efficacy, 30% / 28% maximum loss) labelled as not charged.
- Provide watch and feedback entry points, an empty state, and a promotion note if a disease later becomes active.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two distinct PVY and blackleg entries | partial | partial | no | Profiles are separate objects (`pests.ts:437-472`) and both appear as chips on a potato field row (`pest-desk.tsx:540-566`); the AI trace groups only by domain `pest` (`decision-trace.ts:14-17`) with no disease list |
| Provisional marking on each entry | partial | partial | no | Muted lowercase word appended to the chip (`pest-desk.tsx:560-562`); protocol carries a boolean (`protocol.ts:1127-1134`; `observation.ts:840-876`) but the UI has no ribbon, icon, pattern or legend |
| Late blight explained as the active problem | no | no | no | The desk lists every applicable profile side by side (`pest-desk.tsx:540-566`); `profileForCropState` keeps late blight first for settlement (`pests.ts:510-553`) but nothing states this to the player |
| No invented loss / charge / resistance | partial | partial | no | Settlement excludes provisional profiles (`pests.ts:540-545`), but the scout advisory includes them and returns a costed `treatment` block (`field-work-advisory.ts:97-113, 250-300`) with only `advisoryOnly: true` |
| Reference figures labelled not charged | no | no | no | $38/acre, $32/acre, 55% and 50% live only in the profile (`pests.ts:449-450, 466-467`); the chip tooltip shows threshold and max loss only (`pest-desk.tsx:551-557`) |
| Scout surfaces each entry honestly | partial | partial | no | Scout's epidemiology block can name a provisional profile (`field-work-advisory.ts:256-260`); forecast alerts can name one with a `[provisional-advisory...]` suffix (`observe-alerts.ts:2059-2099`) |
| Watch and feedback entry points | no | no | no | No bell/watch affordance exists; records only copy ids (`records-dialog.tsx:94-103`); `game/feedback.ts` is a farm-delta helper, not a report channel |
| Pest encyclopedia card | no | no | no | "Records" is a flat id list with a kind filter (`records-dialog.tsx:20-110`); the glossary has no PVY or blackleg term (`glossary.ts:18-433`) |
| Empty state "No provisional disease events this season" | no | no | no | No provisional-specific empty state anywhere; the desk empty text is generic (`pest-desk.tsx:284-287`) |
| Promotion note if a disease becomes active | no | no | no | No changelog or journal path for promotion; the season recap has no such note (`season-recap.tsx`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- "Provisional" is typography, not status: it is a muted word after the name (`pest-desk.tsx:560-562`) with no explanation of what provisional means and no distinction from a settled disease.
- The chip tooltip publishes the action threshold and maximum yield loss (`pest-desk.tsx:551-557`) without saying that the loss is not simulated and will not be charged - the exact number the prompt warns about.
- Scouting is not honest about provisional status: `pestProfileForCrop` explicitly passes `includeProvisional: true` (`field-work-advisory.ts:97-113`) and the returned block (threshold, economic threshold, treatment cost) carries no provisional flag (`field-work-advisory.ts:256-300`).
- The Inbox behaves inconsistently: `pestForecastAlerts` loops over every profile including provisional ones (`observe-alerts.ts:2059-2086`) and labels them (`2093`), while `pestObservationAlerts` can never fire for them because `profileForCropState` excludes provisional by default (`pests.ts:540-545, 689-724`).
- No late-blight precedence sentence appears on any card, drawer or trace; the priority exists only in insertion order (`pests.ts:437-472, 510-553`).
- There is no no-settlement badge anywhere; the closest surfaces are the GDD advisory box's "Advisory forecast - not a loss estimate" (`pest-desk.tsx:377-394`) and alert text.
- No field-card secondary risk line: the farm-map selection summary is crop, stage and acres only (`selected-entity.tsx:12-24`).
- No dedicated pest encyclopedia: profiles are not entity records, so they are absent from Records and the glossary; the only place they render is the field-profile card (`pest-desk.tsx:533-570`).
- No "set watch" or feedback controls; the only verbs on the desk are generic quick actions (`pest-desk.tsx:731-754`).

## Proposed UX

- **Field card secondary line** under the active potato summary: `Other potato risks: PVY (provisional) · Blackleg (provisional)` in muted text with a small hatch-pattern tag, visually quieter than the late-blight row above it.
- **Late-blight card first**: `Potato late blight - active this week` with pressure meter and spray verb; then the two provisional rows folded under a `Research in progress (2)` disclosure.
- **Provisional entry drawer** (opens from either chip or the field card): name, host (`Potato`), conditions (`Cool, wet leaf canopy; aphid spread for PVY`), a ribbed **Provisional** banner, and the notice: "This disease is modelled provisionally. It may not yet affect your crop. We will never show you a loss we did not simulate."
- **Reference figures block**, visually de-emphasized and labelled: `Reference cost $38.00/ac - not charged`, `Efficacy 55% (reference)`, `Max loss 30% (reference) - not yet simulated`, each with a `not charged` badge rather than a bare number.
- **No-settlement line** at the foot of the drawer: `Settlement: none - late blight settles on potatoes this season.`
- **Scout result** for a potato field splits into `Active problem` (late blight, with threshold) and `Informational (2)` rows listing PVY and blackleg with `no loss applied`; the treatment comparison should not offer a Spray row for either.
- **Promotion path**: if a profile ever loses `provisional`, a journal entry `PVY is now an active potato disease - new alerts and spray windows are enabled` appears and the ribbon changes to `Active`.
- **Empty state** in the drawer list: `No provisional disease events this season.`
- **Primary flow**: open the potato field card -> see late blight active -> expand Research in progress -> open PVY -> read the provisional notice and reference-only figures -> scout -> see informational rows and no charge -> close with the no-settlement line.

## Data and server needs

- Extend `FieldPestView` (`protocol.ts:1127-1134`) with a disclosure such as `settles: false`, `referenceCostCentsPerAcre`, `referenceEfficacy` and `referenceMaxLossPct`, projected from `PEST_PROFILES` in `pestDeskView` (`observation.ts:840-876`).
- Publish the active profile id per field so the UI can order late blight first without duplicating the engine's choice (`pests.ts:510-553`).
- Stop pricing treatment for provisional profiles in `pestEpidemiologyAdvice` (`field-work-advisory.ts:250-300`) or attach `provisional: true` and `settles: false` to the block so the UI can suppress it.
- Align the two Inbox producers: either exclude provisional profiles from `pestForecastAlerts` (`observe-alerts.ts:2059-2086`) or give the threshold path the same advisory label.
- Expose a bounded profile registry through `DeskViews` (or a records kind) so an encyclopedia can render without inventing values in the frontend.

## Accessibility

- Provisional status must be text + icon + hatch pattern, never colour alone; the current muted grey word fails that.
- Keyboard path: field card -> Research in progress disclosure -> PVY -> back -> Blackleg, with the drawer trapping focus and returning it to the chip.
- Screen-reader labels read "Provisional, reference only, not charged" before the figures, and read money as "thirty-eight dollars per acre".
- The no-settlement badge needs an accessible name; a struck-through or ghosted number alone is not enough.
- No motion is required anywhere; the hatch ribbon is static and survives reduced motion.

## Player mental model and learnability

- **Prerequisites:** the student grows potatoes and has already seen late blight presented as the active potato problem with a pressure meter and a spray verb.
- **Likely misconception:** a listed disease with a cost and a yield-loss number is a disease that will charge them; the provisional notice and the reference-only labels must break that assumption before the numbers appear.
- **First success:** opening PVY and then blackleg and seeing two different profiles, each ribbed Provisional, with different reference costs and efficacies.
- **Teaching order:** late blight as active, the two provisional entries, what provisional means, the reference figures as uncharged, then what a future promotion would change.
- **Safe practice:** scouting a potato field surfaces both rows as informational with no cost and no loss, so experimenting costs nothing.

## Usability risks

- **Reading reference figures as real losses** - prevention: every figure carries `reference only - not charged`; recovery: the drawer's no-settlement line and the ghosted figure style.
- **Expecting a spray to be booked for PVY** - prevention: no Spray row for provisional entries and the line `No treatment is available for a provisional disease`; recovery: the drawer links to the active late-blight card.
- **Assuming the two entries are one disease** - prevention: separate chips, names, numbers and drawers; recovery: reopening from the potato row shows both.
- **Trusting a forecast Inbox alert as a settled event** - prevention: keep the `[provisional-advisory]` label and add `no settlement`; recovery: the alert links back to the provisional drawer, never to a ledger line.

## Emotional experience and pacing

- **Before:** curiosity about two diseases the player has heard of, tempered by "will this cost me?".
- **During:** trust-building - clear labels, distinct entries, no fake numbers, no hidden charge.
- **After:** confidence that the game is honest about what it does not simulate.
- **Peak and ending:** opening the second distinct entry is the peak; checking back for a promotion note is the ending.

## Juice and feedback moments

- **Provisional ribbon** (level 0): static hatch pattern plus the word Provisional on each drawer; reduced motion: identical; sound: none.
- **No-settlement badge** (level 0): a quiet `No settlement applied` chip in the drawer and scout result; reduced motion: identical; sound: none.
- **Promotion note** (level 1): a single journal rise when a profile becomes active, with the old and new status in words; reduced motion: static note; sound: none.

## Open questions

- Do students read "provisional" as "not real" or as "still being researched", and does the notice wording change that?
- Should reference costs be shown at all if they are never charged, or only after the player asks "what would this cost if real?"?
- How should a future promotion be announced so players who saw the provisional card are not confused?

## Acceptance criteria

- [ ] A student sees PVY and blackleg as two distinct entries with distinct profiles.
- [ ] Each entry carries a text-and-pattern Provisional marker wherever it appears.
- [ ] Late blight is shown as the active potato problem and is never shadowed.
- [ ] No phantom loss, charge or resistance is shown for a provisional disease.
- [ ] Reference figures are labelled `not charged` and never styled as settled values.
- [ ] Scouting a potato field lists the provisional entries as informational only.
- [ ] A future promotion would be announced and explained.

## Core dependencies (out of scope)

- Whether PVY and blackleg ever get live pressure, treatment and settlement paths.
- First-match ordering among potato diseases.
- Degree-day bands, thresholds and resistance constants for each profile.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - "Provisional" is typography, not status: it is a muted word after the name (`pest-desk.tsx:560-562`) with no explanation of what provisional means and no distinction from a settled disease. - still open
  - The chip tooltip publishes the action threshold and maximum yield loss (`pest-desk.tsx:551-557`) without saying that the loss is not simulated and will not be charged - the exact number the prompt warns about. - still open
  - Scouting is not honest about provisional status: `pestProfileForCrop` explicitly passes `includeProvisional: true` (`field-work-advisory.ts:97-113`) and the returned block (threshold, economic threshold, treatment cost) carries no provisional flag (`field-work-advisory.ts:256-300`). - still open
  - The Inbox behaves inconsistently: `pestForecastAlerts` loops over every profile including provisional ones (`observe-alerts.ts:2059-2086`) and labels them (`2093`), while `pestObservationAlerts` can never fire for them because `profileForCropState` excludes provisional by default (`pests.ts:540-545, 689-724`). - still open
  - No late-blight precedence sentence appears on any card, drawer or trace; the priority exists only in insertion order (`pests.ts:437-472, 510-553`). - still open
  - There is no no-settlement badge anywhere; the closest surfaces are the GDD advisory box's "Advisory forecast - not a loss estimate" (`pest-desk.tsx:377-394`) and alert text. - still open
  - No field-card secondary risk line: the farm-map selection summary is crop, stage and acres only (`selected-entity.tsx:12-24`). - still open
  - No dedicated pest encyclopedia: profiles are not entity records, so they are absent from Records and the glossary; the only place they render is the field-profile card (`pest-desk.tsx:533-570`). - still open
  - No "set watch" or feedback controls; the only verbs on the desk are generic quick actions (`pest-desk.tsx:731-754`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
