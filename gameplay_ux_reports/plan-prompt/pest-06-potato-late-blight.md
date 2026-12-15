# Potato late blight - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-06-potato-late-blight.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the late blight profile, $42/acre cost, 70% efficacy, 50% maximum loss, a potato fungicide-window alert and a harvest timing grade all exist, but the prompt's central promise - one unambiguous active potato problem - is broken because PVY and blackleg are rendered as equal, selectable profiles beside late blight with no precedence explanation.

## What the prompt asks for

- Late blight fast and dangerous, with a clear protectant window and a 50% maximum-loss stake.
- One active problem card at a time, so late blight is never hidden behind a provisional disease.
- Why the same field is not double-charged or double-counted when several potato problems could apply.
- Label, PHI, buffer and calibration gates respected for a $42/acre spray.
- Resistance from repeated same-mode use.
- Yield and grade loss real at harvest and sale; the 320-degree-day band advisory.
- A protectant window strip (green/amber/red with wetness hours and days to PHI) and a "window met/missed" badge.
- A receipt naming one problem and a line "PVY and blackleg: no charge".
- A missing reading shown as "not scouted", never 0; a disabled spray naming PHI or buffer in text.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One active potato problem | no | no | no | three profiles listed together at `pest-desk.tsx:615-632`; chips `:1488-1508` |
| Precedence explanation | no | no | no | no UI copy; order is an engine comment only (`pests.ts:428-432`) |
| Provisional PVY / blackleg labelled | partial | partial | no | "provisional" text at `pest-desk.tsx:627-629`; `:1521` badge |
| $42/acre, 70%, 50% max loss | yes | partial | no | `pest-desk.tsx:1348`; `pest-plan.ts:1387-1408`; profile `pests.ts:414-427` |
| Protectant window strip | no | no | no | potato rule exists (`pests.ts:1360-1373`) but only as an alert message |
| Window alert | yes | yes | partial | `pests.ts:1431`; `observe-alerts.ts:1406` |
| PHI and buffer at the decision | partial | partial | no | label panel `pest-desk.tsx:1976-1985`; no buffer in the form |
| Resistance before a spray | partial | partial | no | `pest-desk.tsx:1595-1628`; `:1749` |
| 320-degree-day advisory | partial | partial | no | `pest-desk.tsx:1548-1555`; `:444-461` |
| Harvest grade from blight timing | yes | yes | partial | `crop-quality.ts:2042-2085` |
| Duplicate spray refused with a clear message | partial | partial | partial | `application-constraints.ts:1144-1146`; code not in `language.ts`, falls back at `language.ts:390-391` |
| Missing reading as "not scouted" | partial | partial | no | pressure absent at `pest-plan.ts:1314-1321`; no last-known time |
| Loss follows the lot to sale | partial | yes | partial | `lot-quality.ts:149`; `settlement-preview.ts:387` |
| Receipt names one problem and no charge for others | no | no | partial | `action-dialog.tsx:883-990` |

Legend: yes = the surface exists and shows the value; partial = something is shown but it is incomplete, mislabelled or not the value the decision needs; no = nothing player-facing exists. Guided Farm = `/game` desks and cards; Manual = `/play` tool browser and forms; AI cockpit = `/ai` run log plus the RunDetail decision trace (`RunDetail.tsx:580`).

## Gaps

- **Three potato problems are peers.** `pestDeskView` lists every profile whose crop and stage match, provisional included (`observation.ts:3592-3618`), so the drawer renders late blight, PVY and blackleg as equal chips (`pest-desk.tsx:1488-1508`) and equal rows (`:615-632`). Nothing says which one the field card's pressure belongs to.
- **There is no active-problem card.** The field observation publishes one first-match `pestPressure` (`observe-alerts.ts:3997-4025`), but the UI never presents it as "the active problem" with the others as informational.
- **Provisional profiles are selectable and sprayable.** Selecting PVY gives it its own compare card (`pest-desk.tsx:1419-1443`) and the generic spray form, while the only guard is a red provisional line and a disabled reason in Compare (`:1461-1470`, `:1586-1591`).
- **The window is an alert sentence, not a strip.** The potato rule (`pests.ts:1360-1373`) becomes `... fungicide window closes day N ... book spray_field ...` (`pests.ts:1431`); the `windowStartDay`, `deadlineDay` and cost in the alert data (`:1438-1444`) are not rendered by `AlertsTab` (`journal-panel.tsx:487-545`).
- **Buffer is buried and in metres.** The label panel prints `Buffer {bufferM} m` (`pest-desk.tsx:1979`); the prompt asks for feet, and the spray form shows no buffer at all (`action-fields.ts:553-560`).
- **A duplicate spray is a fallback code.** `DUPLICATE_SPRAY` is emitted by the engine (`application-constraints.ts:1144`) but has no sentence in `language.ts`, so `explainCode` renders "Duplicate spray." with no recovery (`language.ts:390-391`).
- **The 50% stake is a sentence in the compare note** (`pest-plan.ts:1402-1406`), not the headline stake of the decision.
- **An unscouted potato field has no "not scouted" state with a last-known time.** `protectionReadouts` omits pressure (`pest-plan.ts:1314-1321`) and the drawer says "No live pressure reading ... yet" (`pest-desk.tsx:1556-1560`), but the field card shows nothing.
- **Pressure units differ across surfaces** (`0.34 / 0.15` on the chip, `34%` in the drawer).
- **Alert copy leaks tool names** (`pests.ts:1431`; `game-ui.tsx:101-113`).

## Proposed UX

- **Single active-problem card.** At the top of the potato section: "Active problem: Late blight" with one pressure bar, one threshold notch, a fast-rising arrow and the treatment history. Below it, in muted text: "Other potato risks: PVY (provisional), Blackleg (provisional) - informational, not charged." The provisional line has no spray button.
- **Precedence sentence.** "Late blight takes precedence this week - the other risks are still being researched." with a "Why?" disclosure listing the order in plain words.
- **Protectant window strip.** Green / amber / red zones with wetness hours, days to PHI and the buffer in feet beside the zone; the alert's deadline is drawn on the strip.
- **Stake banner.** "Untreated late blight can take up to half this crop" with the 50% figure and the estimate label, placed above the compare.
- **Treatment compare.** Spray `$42/ac`, `70%`, `resistance +`; Rotate; Wait `risk of 50% loss (estimate)`. Each card shows the projected pressure bar and the resistance meter.
- **Primary flow:** wet-weather banner -> active-problem card -> Compare -> Spray -> form (product with PHI and buffer beside it, acres bounded, machine) -> Review `Late blight - spray 40 acres - $1,680, buffer 30 ft` -> receipt `Sprayed 40 acres for Late blight - $1,680 - pressure 70 -> 21; window met` plus `PVY and blackleg: no charge`.
- **Duplicate refusal.** "This field was already treated today - nothing was charged twice. Review the field history or wait 7 days." with a history link.
- **Unscouted state.** "Not scouted - last scouted day 118" on the card, with Scout as the primary action.
- **Empty state.** "No potatoes planted yet - plant a field to start a blight watch."

## Data and server needs

- Publish the resolved active problem id and the provisional/informational list separately in `PestDeskView`, rather than one flat `profiles` array (`protocol.ts:2858-2872`).
- Publish the potato window start/deadline, wetness hours, PHI and buffer (feet and metres) from the rule and label table (`pests.ts:1340-1373`).
- Publish a duplicate-spray state (last spray day and the 7-day window) so the form can warn before submission (`application-constraints.ts:1146`).
- Publish the economic threshold and the 50%-loss band as a labelled estimate (`pestLossBand`, `pests.ts:1222`).
- Publish the resistance factor and projected delta for the chosen mode.
- Add a sentence for `DUPLICATE_SPRAY` and the other application codes in `language.ts`.
- Carry the harvest timing grade beside the settled lot grade.

## Accessibility

- Keyboard path: active card -> window strip -> compare -> form -> Review -> receipt; one accessible title per drawer.
- The active-problem card is the drawer's single heading; the provisional line is not announced as a second active problem.
- Provisional entries are spoken as "provisional - research in progress".
- Pressure uses shape + text + colour; the trend arrow has a sentence.
- Units: `$`, `$/acre`, hours, days, acres, bu, feet.
- Reduced motion: the fast-rising arrow becomes static text; no count-up is required.
- 360 px: card, strip and compare stack; provisional line stays below the active heading; 44 px spray controls.

## Player mental model and learnability

- **Prerequisites:** the student has managed potatoes for a season and seen a pressure gauge.
- **Likely misconception:** several potato problems stack into several charges. The card shows one active problem and a quieter informational line.
- **First success:** scout in warm wet weather, read the single active problem, and spray inside the protectant window.
- **Teaching order:** active-problem card -> pressure gauge and fast-rising trend -> window and PHI -> resistance and precedence.
- **Safe practice:** a duplicate spray is refused without a double charge, and a refusal leaves the field unchanged.

## Usability risks

- **Believing a provisional disease is also charged** - prevention: the informational line and one active heading; recovery: the precedence sentence names late blight.
- **Mistiming the protectant** - prevention: the strip shows green/amber/red with days to PHI; recovery: a missed window is reported with a re-apply option inside PHI.
- **Ignoring the 50% stake** - prevention: the stake banner calls it a risk, not a promise; recovery: the harvest attribution shows the settled loss.
- **Repeating one mode** - prevention: the resistance row and mode history; recovery: a resistance-safe mode is flagged.
- **A disabled spray whose reason is split between PHI and buffer** - prevention: the block names the one that applies ("Buffer 30 ft required") in text; recovery: the form offers the compliant product or Harvest.
- **A missing pressure reading rendered as 0** - prevention: "not scouted" with the last-known time; recovery: Scout refreshes before the window recommendation.

## Emotional experience and pacing

- **Before:** dread - warm wet weather and a disease that can take half the crop.
- **During:** urgency - protect the canopy before the window closes.
- **After:** relief if protected; an honest, heavy outcome if not.
- **Peak and ending:** the window-met spray is the peak; the harvest attribution is the ending.

## Juice and feedback moments

- **Protectant spray** (level 2): ledger line, journal and a window met/missed badge; reduced motion: instant badge; sound: sprayer, opt-in.
- **Pressure trend arrow** (level 1): the fast-rising arrow plus a sentence; reduced motion: static text; sound: none.
- **Active-problem card** (level 1): one clear heading with the informational line below, no extra charge; reduced motion: same; sound: none.
- **Harvest loss** (level 3): the attribution card counts the bushel loss beside the settled grade; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does first-match precedence feel fair when a provisional disease could have been the real cause?
- Is the 50% maximum loss credible enough to motivate a $42/acre spray?
- Should the player be able to switch the active problem manually if the model is wrong?

## Acceptance criteria

- [ ] A student sees one clear active potato problem and is never confused by double-counting.
- [ ] Late blight is never hidden behind a provisional disease.
- [ ] The preview shows $42/acre, window, PHI, buffer and resistance.
- [ ] A mistimed spray has an honest outcome.
- [ ] The 50% maximum loss is visible as a stake, not a guarantee.
- [ ] Loss reaches grade/yield and every outlet.
- [ ] The advisory band is never money.
- [ ] No disease id, tool name or JSON appears on the active-problem card or receipt; provisional entries are always spoken as "provisional".
- [ ] Acres is bounded and defaults to the field; `$/acre`, hours and days carry units, and the buffer is shown in ft.
- [ ] Exactly one active problem is named on Review with the price, and the receipt states that provisional risks were not charged.
- [ ] A missing reading is "not scouted", not 0; a disabled spray names PHI or buffer in text.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the first-match precedence line.

## Core dependencies (out of scope)

- First-match ordering between potato diseases, pressure math and wetness thresholds.
- The 320-degree-day band (advisory today), the threshold formula and resistance constants.
- Settlement and harvest-grade wiring.
