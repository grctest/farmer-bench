# Potato late blight - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-06-potato-late-blight.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a potato protectant window, a scout blight read, a spray form and a settled blight grade path all exist, but the potato field card shows three equal disease chips, no active-problem resolution and no window state.

## What the prompt asks for

- Make late blight feel fast and dangerous, with a clear protectant window and a 50% maximum-loss stake.
- Keep the potato problem list unambiguous: one active problem card at a time, so late blight is never hidden behind a provisional disease.
- Show why the same field is not double-charged or double-counted when several potato problems could apply.
- Respect label, PHI, buffer and calibration gates for a $42/acre spray.
- Let resistance build with repeated same-mode use.
- Make yield and grade loss real at harvest and sale, and keep the 320 degree-day band advisory.
- Provide a single active-problem card, fast-rising pressure gauge with advisory ghost, protectant window strip, treatment compare, resistance meter and harvest attribution.
- Provide an Inbox "Late blight risk high" alert, a plan-queue spray and a "window opens tonight" suggestion.
- Never shadow late blight behind a provisional disease, never double-charge a duplicate spray, and always show the 50% stake as a risk, not a promise.
- Let the AI cockpit explain the first-match resolution.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Single active-problem card on the potato field | partial | no | no | The pest desk lists every stage-eligible profile as an equal chip, provisional ones annotated (`pest-desk.tsx:531-571`); the field card itself has no problem chip (`selected-entity.tsx:13-42`) |
| Informational line for PVY and blackleg | partial | no | no | Profiles appear in the same chip list with a "provisional" suffix, not a quieter informational line (`pest-desk.tsx:540-565`; `pests.ts:442-472`) |
| Scout potatoes, read active problem and blight pressure | yes | yes | no | `Scout a field` chore (`action-catalog.ts:116-124`); `scout_field` returns `blightPressure`, its source, resistance and epidemiology (`field-work.ts:895-1022`); the cockpit cannot act (`AIScreen.tsx`) |
| Profile: $42/acre, 70%, 50%, 320 DD, 10 h wetness | partial | no | no | Name plus a `title` tooltip (`pest-desk.tsx:553-557`); the projection sends threshold and max loss only (`protocol.ts:986-998`) |
| Protectant window strip with days to PHI | partial | no | no | A potato window alert is generated 10 days before to 14 days after flowering at pressure >= 0.3 (`pests.ts:1271-1281`, `observe-alerts.ts:1312-1335`) but appears only as alert text (`journal-panel.tsx:346-360`) |
| Spray with cost/window/PHI/buffer/resistance preview | partial | yes | no | `Spray a field` chore (`action-catalog.ts:106-115`); generic form and dry-run (`action-dialog.tsx:84-227`, `249-382`); `fungicide-blight` is potato-only, PHI 7, buffer 20 m, stage window vegetative/flowering (`application-constraints.ts:754-768`) |
| Duplicate spray refused without a double charge | partial | yes | no | `duplicateSprayForField` refuses a same-product same-day pass (`field-work.ts:447-460`); the message is a code plus short text in the outcome banner (`outcome-banner.tsx:242-258`) |
| Pressure gauge with fast-rising trend and advisory ghost | partial | no | no | `ThresholdMeter` (`pest-desk.tsx:759-811`) over flat records (`pest-plan.ts:145-190`); no trend arrow and no advisory ghost |
| Treatment compare (spray / rotate / wait) | partial | no | no | Triage wizard lists three reported value groups (`pest-triage-wizard.tsx:278-337`) |
| Resistance meter and mode history | partial | no | partial | `ResistanceHistory` (`pest-desk.tsx:717-729`, `859-930`); cockpit groups a `pest` domain only (`decision-trace.ts:14-17`) |
| Harvest attribution and settled grade | partial | no | no | `pest-desk.tsx:396-524`; `potatoBlightTimingAdjustment` grades the lot (`crop-quality.ts:2000-2030`) but the lot never names the cause |
| Late blight alert and spray suggestion | partial | no | no | Window alert text only (`observe-alerts.ts:1312-1335`); pest suggestions collapse to Scout (`suggestions.ts:155-173`) |
| First-match explanation | no | no | no | No surface explains why late blight takes precedence (`pests.ts:435-441`, `534-559`) |
| AI explanation of first-match resolution | no | no | partial | `DecisionTracePanel` shows tool names and error codes only (`decision-trace-panel.tsx:163-238`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The potato problem list is ambiguous: the pest desk renders late blight, PVY and blackleg as peer chips, with "provisional" as a small suffix (`pest-desk.tsx:540-565`), which is exactly the shadowing the prompt forbids.
- No single active-problem card with one heading, one pressure bar and one treatment history. The field observation already resolves one advisory profile (`pestPressure`, `observe.ts:869-885`) but no component reads it.
- No informational secondary line ("Other potato risks: PVY (provisional), Blackleg (provisional)") and no sentence such as "Late blight takes precedence this week".
- The scout uses `pestProfileForCrop` with provisional profiles included (`field-work-advisory.ts:97-113`), while settlement alerts use `profileForCropState` without them (`pests.ts:634-699`); the UI can therefore show a scout naming one disease and an alert naming another with no explanation. The drawer must name the authority for each number.
- The protectant window is alert text only; there is no strip, no days-to-PHI, no green/amber/red state and no "window opens tonight" suggestion.
- The pressure gauge has no fast-rising trend arrow and no advisory 320-degree-day ghost; the threshold notch is usually missing because the nested treatment object is dropped (`records.ts:149-165`).
- $42/acre, 70% efficacy and the 50% stake are never shown together; the compare lists only record values. The 50% maximum loss is the largest stake in the game and deserves its own risk treatment, not a tooltip.
- The resistance meter cannot see modes stored in nested spray effect data, and the tank-mix increment (`application-constraints.ts:1805-1826`) has no UI warning.
- The persisted `blightPressure` on crop quality and the scout's `blightPressure`/`blightPressureSource` are never shown; the window alert uses blight pressure but the player cannot see it.
- `potatoBlightTimingAdjustment` decides US No. 1 / 2 / sample and the value factor from `sprayedProtectant`, pressure and the spray day versus the pressure window (`crop-quality.ts:2000-2030`), but the harvest lot never explains that cause.
- The duplicate-spray refusal is a code, not the specific "already treated today - nothing was charged twice" sentence with a history link.
- No empty state, no alert subscription, no automation guard "never treat the same field twice in a day", and no AI resolution trace.

## Proposed UX

- **Active-problem card** on the potato field card: one heading - "Active problem: Late blight" - with a pressure bar, trend arrow, status word and a protectant-window badge. Below it, a quieter informational line: "Other potato risks: PVY (provisional), Blackleg (provisional) - informational, no charge." A "Why this one?" link opens a one-paragraph first-match explanation.
- **Late blight drawer** zones:
  - **Decide:** pressure gauge with threshold notch, a fast-rising trend arrow plus a sentence, and a hatched **Advisory** 320-degree-day ghost; a **protectant window strip** (green open / amber closing / red closed or inside PHI) with hours of wetness and days to PHI; a stage note.
  - **Compare:** Spray ("$42/ac × acres", 70%, resistance +, PHI 7, buffer 20 m, stage window), Rotate mode, Wait ("up to 50% loss at full pressure" shown as a risk chip, never a promise). Each shows the projected pressure and resistance segments.
  - **Review:** resistance meter and mode history, last spray day and window-met badge, harvest attribution with estimate and settled grade.
- **First-match explanation** panel: "Late blight is the active problem this week because it carries the highest pressure among potato diseases. PVY and blackleg are still being researched; they are shown for information and are not charged." Every named pressure carries its authority ("advisory", "observed", "settled").
- **Protectant window badge** after the spray: "Applied inside the protectant window" or "Applied late - protection reduced", repeated in the journal sentence.
- **Duplicate refusal** as a plain sentence: "This field was already treated today - nothing was charged twice", with a Review history button.
- Add a **Spray potatoes** plan-queue entry and an Inbox letter "Late blight risk high - protect the canopy" with Scout and Spray buttons.
- Primary flow: field tile -> active-problem card -> drawer -> compare -> Spray/Rotate -> confirm with cost/window/PHI/buffer/resistance -> window badge -> harvest attribution -> sale.

## Data and server needs

- `PotatoProblemView` per field: active profile (id, name, pressure, threshold, trend), provisional alternatives with their research status, and the reason for the active choice.
- `ProtectantWindowView`: window state, start/deadline days, days remaining, PHI, buffer, stage window, wetness hours and blight pressure with its source.
- `PestEconomicsView`: $42/acre, 70% efficacy, 50% max loss, preventable cents, net benefit as an estimate band, and a separate "maximum stake" figure.
- `ResistanceView` from persisted spray state: factor, band, same-mode streak, modes with counts and last day.
- `HarvestCauseView`: the `potatoBlightTimingAdjustment` result and the pressure window that graded the lot.
- Protocol: extend `PestDeskView`/`FieldPestView` (`protocol.ts:986-998`, `1127-1135`) with `activeProblem`, `provisionalRisks`, `window` and `economics`; keep nested values through preview (`preview-details.ts`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/potato-problems`, `GET /api/sessions/:id/fields/:fieldId/protectant-window`, `GET /api/sessions/:id/lots/:lotId/attribution`.
- Do not rebuild from Records: nested `cropQuality` and `effectData` are dropped and fields cap at 14 (`records.ts:149-165`, `125`).

## Accessibility

- Keyboard path: field tile -> active-problem card -> drawer -> compare -> spray -> confirm; focus is trapped and returns to the card.
- The active-problem card has one clear heading and the provisional line is a separate labelled list; screen readers hear "provisional - research in progress", not just the word.
- The gauge exposes `aria-valuetext` with pressure, threshold, status and trend; the advisory ghost is described text.
- The window strip is an ordered list of states with words and day counts, not three colours; PHI and buffer are labelled numbers.
- The treatment compare is a table with captions and headers; the 50% stake is text, not a colour intensity.
- Reduced motion turns the trend arrow and bar growth into static text; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student has managed potatoes for a season and has seen a pressure gauge; they know a disease can cost a crop.
- **Likely misconception:** several potato problems stack into several charges. The field card shows one active-problem card and a quieter informational line for PVY and blackleg, so precedence is visible.
- **First success:** scout in warm wet weather, read the single active problem, and spray inside the protectant window.
- **Teaching order:** the active-problem card, the pressure gauge and trend, the protectant window and PHI, then resistance and first-match precedence.
- **Safe practice:** a duplicate spray is refused without a double charge, and a refusal leaves the field unchanged.

## Usability risks

- **Believing a provisional disease is also being charged** - prevention: the secondary line is labelled informational and the active card has one heading; recovery: the first-match explanation says late blight takes precedence this week.
- **Trust risk: two diseases named by two surfaces** - prevention: every pressure names its authority (advisory, observed, settled) and the drawer explains which profile settles; recovery: the harvest cause view names the profile that actually graded the lot.
- **Mistiming the protectant** - prevention: the window strip shows green, amber and red with days to PHI and the buffer; recovery: a missed window is reported with a re-apply option inside PHI.
- **Ignoring the 50% stake** - prevention: the compare shows it as a risk chip with "at full pressure", never as an expected loss; recovery: the harvest attribution shows the settled loss.
- **Repeating the same mode** - prevention: the resistance meter and mode history; recovery: a resistance-safe mode is flagged in the spray form.

## Emotional experience and pacing

- **Before:** dread - warm wet weather and a disease that can take half the crop.
- **During:** urgency - protect the canopy before the window closes; keep the drawer calm at level 1 while the stake is shown honestly.
- **After:** relief if protected; an honest, heavy outcome if not, with a next step rather than blame.
- **Peak and ending:** the window-met spray is the peak; the harvest attribution is the ending. Remove the "you lost half your crop" shock: the 50% stake was visible before the choice, and the ending explains the settled number.

## Juice and feedback moments

- **Protectant spray** (level 2): ledger line, journal and a window met or missed badge; reduced motion: instant badge; sound: sprayer, opt-in.
- **Pressure trend arrow** (level 1): the fast-rising arrow plus a sentence; reduced motion: static text; sound: none.
- **Active-problem card** (level 1): one clear heading with the informational line below and no extra charge; reduced motion: same; sound: none.
- **Harvest loss** (level 3, milestone): the attribution card counts the bushel loss beside the settled grade and ends on the engine value; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does first-match precedence feel fair when a provisional disease could have been the real cause?
- Is the 50% maximum loss credible enough to motivate a $42/acre spray?
- Should the player be able to switch the active problem manually if the model is wrong?
- Does one active-problem card actually stop double-counting confusion, or do students still expect a separate charge per disease?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student sees one clear active potato problem and is never confused by double-counting.
- [ ] Late blight is never hidden behind a provisional disease.
- [ ] The preview shows $42/acre, window, PHI, buffer and resistance.
- [ ] A mistimed spray has an honest outcome.
- [ ] The 50% maximum loss is visible as a stake, not a guarantee.
- [ ] Loss reaches grade/yield and every outlet.
- [ ] The advisory band is never money.
- [ ] The AI cockpit explains the first-match resolution.

## Core dependencies (out of scope)

- First-match ordering between potato diseases, pressure math and wetness thresholds.
- The 320-degree-day band (advisory-only today), the threshold formula and resistance constants.
- Settlement and harvest-grade wiring for potato blight, including the storability consequence.
- Whether PVY and blackleg ever get their own persisted pressure channel and grade effects.
- Season scoring and the price simulation behind the final sale.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - field risk chips
- **Still open** (this report's own Gaps):
  - The potato problem list is ambiguous: the pest desk renders late blight, PVY and blackleg as peer chips, with "provisional" as a small suffix (`pest-desk.tsx:540-565`), which is exactly the shadowing the prompt forbids. - still open
  - No single active-problem card with one heading, one pressure bar and one treatment history. The field observation already resolves one advisory profile (`pestPressure`, `observe.ts:869-885`) but no component reads it. - still open
  - No informational secondary line ("Other potato risks: PVY (provisional), Blackleg (provisional)") and no sentence such as "Late blight takes precedence this week". - still open
  - The scout uses `pestProfileForCrop` with provisional profiles included (`field-work-advisory.ts:97-113`), while settlement alerts use `profileForCropState` without them (`pests.ts:634-699`); the UI can therefore show a scout naming one disease and an alert naming another with no explanation. The drawer must name the authority for each number. - still open
  - The protectant window is alert text only; there is no strip, no days-to-PHI, no green/amber/red state and no "window opens tonight" suggestion. - still open
  - The pressure gauge has no fast-rising trend arrow and no advisory 320-degree-day ghost; the threshold notch is usually missing because the nested treatment object is dropped (`records.ts:149-165`). - still open
  - $42/acre, 70% efficacy and the 50% stake are never shown together; the compare lists only record values. The 50% maximum loss is the largest stake in the game and deserves its own risk treatment, not a tooltip. - still open
  - The resistance meter cannot see modes stored in nested spray effect data, and the tank-mix increment (`application-constraints.ts:1805-1826`) has no UI warning. - still open
  - The persisted `blightPressure` on crop quality and the scout's `blightPressure`/`blightPressureSource` are never shown; the window alert uses blight pressure but the player cannot see it. - still open
  - `potatoBlightTimingAdjustment` decides US No. 1 / 2 / sample and the value factor from `sprayedProtectant`, pressure and the spray day versus the pressure window (`crop-quality.ts:2000-2030`), but the harvest lot never explains that cause. - still open
  - The duplicate-spray refusal is a code, not the specific "already treated today - nothing was charged twice" sentence with a history link. - still open
  - No empty state, no alert subscription, no automation guard "never treat the same field twice in a day", and no AI resolution trace. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
