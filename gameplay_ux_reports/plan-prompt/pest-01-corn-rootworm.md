# Corn rootworm - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-01-corn-rootworm.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the rootworm profile, its $26/acre cost, 75% efficacy and pressure-vs-threshold read-out are projected and rendered in the Pest desk's Crop protection drawer, but the economic-threshold decision, the 550-degree-day band, the resistance delta before a spray and the harvest-loss attribution the prompt is built around are not visible to the player.

## What the prompt asks for

- A corn field card that shows rootworm pressure, a threshold marker and a status word before the pest quietly eats the crop.
- A pest detail drawer with a pressure gauge, a stage-window strip ("vulnerable now / closing in N days / too late"), weather risk and a 550-degree-day forecast explicitly tagged **Advisory forecast**.
- A treatment compare of Spray ($26/acre, 75% efficacy), Beneficial release (suppression, cost, resistance-safe) and Wait (no cost, up to 25% loss), each showing what it does to pressure and resistance.
- A resistance meter with plain bands ("Fresh", "Watch", "Reduced", "Resistant") and a sentence about repeated same-mode sprays.
- A harvest attribution card: "Rootworm cost you X bu on this lot", estimated, beside the settled grade.
- Exact cost posted once ($26 x acres), PHI/REI and window before confirmation, and a recovery path when a spray is weather-washed.
- The same quality loss following the lot to every sale outlet.
- Guided Farm entry points (chore, Inbox alert, suggestion, journal), Manual tools, and an AI-cockpit treatment trace.
- No product id, tool name or raw degree-day total on any player surface.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rootworm pressure on a field card | partial | partial | no | `crop-plan.ts:201` field-risk chip; one profile only from `observe-alerts.ts:3997` |
| Threshold comparison | partial | partial | no | `pest-desk.tsx:1649` ThresholdMeter; uses action threshold, not the economic threshold (`pest-desk.tsx:1528`) |
| Spray cost $26 x acres | partial | partial | no | `pest-plan.ts:1378-1408` protectionCompare; `pest-desk.tsx:1313` OptionCard |
| Efficacy 75% and max loss 25% | yes | partial | no | `pest-desk.tsx:1348` efficacy badge; `pest-desk.tsx:1579` efficacyHonesty |
| 550-degree-day advisory | partial | partial | no | `pest-desk.tsx:1548-1555` share text; `pest-desk.tsx:444-461` advisory box |
| Resistance before a spray | partial | partial | no | `pest-desk.tsx:1595-1628` Review; `pest-desk.tsx:1749` history |
| Beneficial release as an option | partial | partial | no | `pest-desk.tsx:718-787` planner; `pest-plan.ts:1409-1430` release card |
| Harvest loss attribution | partial | partial | partial | `pest-desk.tsx:463-591`; `harvest-attribution.ts:241-291` |
| Loss follows the lot to sale | partial | yes | partial | `lot-quality.ts:149`; `settlement-preview.ts:387` |
| Inbox alert for the field | yes | yes | partial | `pests.ts:783` alert message; `journal-panel.tsx:487` AlertsTab |
| Journal record of the pest event | yes | yes | yes | `journal-panel.tsx:368` InboxTab |
| Spray receipt with pressure before -> after | no | no | partial | `action-dialog.tsx:883-990` ReceiptStage |
| AI treatment-decision trace | no | no | no | `decision-trace.ts:14-17` groups `scout_field`/`spray_field` under "pest" only |
| Empty state for a rootworm watch | no | no | n/a | none |

Legend: yes = the surface exists and shows the value; partial = something is shown but it is incomplete, mislabelled or not the value the decision needs; no = nothing player-facing exists. Guided Farm = `/game` desks and cards; Manual = `/play` tool browser and forms; AI cockpit = `/ai` run log plus the RunDetail decision trace (`RunDetail.tsx:580`).

## Gaps

- **Only one pest per field is projected.** `PestDeskView.fieldPests` sends static profile rows (`observation.ts:3582`), and the live `pestPressure` block publishes a single first-match profile (`observe-alerts.ts:3997-4025`). If gray leaf spot matches first, rootworm vanishes from the field card even at high pressure.
- **Pressure is unitless and inconsistent.** The field card prints `0.34 / 0.2 · above threshold` (`crop-plan.ts:222`), the stand card prints `0.3 vs threshold 0.2` (`field-stand-card.tsx:386`), and only the drawer converts to `34%` (`pest-desk.tsx:83`).
- **The economic threshold is not on screen.** The Decide view shows the *action* threshold and admits "The scout's economic threshold ... is only in the scout result" (`pest-desk.tsx:1528-1533`), while the engine already computes it in `pestTreatmentDecision` (`pests.ts:1053-1110`) for alerts.
- **Degree days are a share, not a band.** No accrued-vs-550 projection and no maturity date; the advisory box appears only when a pest record happens to carry a GDD field (`pest-desk.tsx:287`, `:444`).
- **Resistance has no preview.** The persisted same-mode factor appears in Review and History, but the spray form has no delta, no tank-mix warning, and the bands are hard-coded at `0.2/0.5/0.75` in `pest-desk.tsx:1306-1311` rather than engine values.
- **The beneficial row cannot release.** Planner rows are read-only (`pest-desk.tsx:735-780`); the compare's Release button opens the generic form with only `field_id` prefilled (`pest-desk.tsx:1364-1375`), so the species named on the card need not be the species released.
- **Attribution is not a loss card.** The lots table omits grade even though it is parsed (`harvest-attribution.ts:144`), and factor chips are raw keys like `pressure 0.42` with no estimate/settled split (`pest-desk.tsx:570-588`).
- **Alert copy leaks tool names.** The engine message says "scout_field then spray_field" (`pests.ts:783`) and AlertRow renders an "Open spray_field" button (`game-ui.tsx:101-113`).
- **The spray form is generic.** Only rate, water volume and nozzle are curated (`action-fields.ts:553-560`); PHI, REI, stage window and resistance are not beside the product picker.

## Proposed UX

- **Field card chip.** One "Rootworm" chip per corn field: an insect glyph, `34% of threshold` in words, a status word (Low / Watch / Treat / Outbreak), and the scouted age ("scouted 3 days ago"). Clicking it opens the pest drawer at that profile.
- **Pest drawer header.** Crop + stage + profile name, then a single 0-100 pressure bar with a threshold notch and the sentence "Pressure 42 of 100 - treat threshold 20, economic threshold 31".
- **Decision card (the peak).** Three stacked rows rather than three equal columns on narrow screens: Spray `$26/acre x 40 ac = $1,040`, `75% efficacy`, `up to 25% loss untreated`; Release `Green lacewings` or `Parasitic wasps` with `30-40% suppression`, `$22-26/ac`, `no resistance cost`; Wait `$0`, `up to % loss at this pressure (estimate)`.
- **Degree-day strip.** A small horizontal band: accrued degree days as a filled bar, the 550 marker as a labelled tick, the caption "Advisory forecast - not a loss estimate", and a text summary for screen readers.
- **Stage strip.** `emergence -> vegetative -> [tassel]` with "vulnerable now" or "closing in 4 days" or "too late - scouting is still free".
- **Resistance row.** Four segments labelled Fresh / Watch / Reduced / Resistant, the last mode and day, and the sentence "3 sprays of the same mode - this pass adds to it".
- **Primary flow:** field chip -> drawer -> Compare -> choose Spray -> form with product, acres (bounded 1..field acres, default all), machine and operator -> Review restating `Spray 40 acres - $1,040 - window open 6 days - resistance +` -> receipt with pressure before -> after, cash line, resistance delta and "Do another field / Done".
- **Plan-queue chore and suggestion.** "Scout corn - F-2" and "Treat now or lose an estimated $X?" with the estimate labelled and the action opening the drawer, not a blank form.
- **Empty state.** "No corn scouted yet - scout a field to start a rootworm watch."

## Data and server needs

- Project live pressure, stage, degree-day share and threshold **per profile** in `PestDeskView.fieldPests` (`protocol.ts:2858`, `observation.ts:3582`), not only the first-match `pestPressure`.
- Publish the economic threshold, preventable loss per acre and net benefit that `pestTreatmentDecision` already computes (`pests.ts:1053-1110`), with the crop value used.
- Publish the loss band's untreated/treated split (`pestLossBand`, `pests.ts:1222-1280`) explicitly as an estimate.
- Publish degree days accrued, the profile's 550 threshold and a projected maturity day (from `pestDegreeDaysForDay`, `pests.ts:839`).
- Publish a resistance preview: current same-mode factor, the mode about to be used, and the projected factor (`projectResistanceTrajectory`, `pests.ts:1282`).
- Publish beneficial harm per product or a statement that it is not modelled, and prefill `beneficialId` from the compare row.
- Include grade and settlement path on harvest-lot rows so attribution can sit beside the settled grade.
- Map tool names to player verbs before alert copy (`tool-labels.ts`) or redact `enablingTool` in player mode.

## Accessibility

- Keyboard path: field chip -> drawer -> Compare -> Spray -> form -> Review -> receipt. The action dialog already traps focus and returns it on close; the drawer tabs need the same.
- The pressure bar keeps `role="progressbar"` with `aria-valuetext` ("Pressure 42 of 100, threshold 55") as at `pest-desk.tsx:1679-1687`.
- Resistance segments are `aria-hidden` with an sr-only meter (`pest-desk.tsx:1727-1744`); keep that pattern for the degree-day band.
- Never colour-only: status word + icon + bar pattern; the threshold notch has a text twin.
- Units at every appearance: `$26/acre`, `$1,040`, `75%`, `550 degree-days`, `days` - no bare `0.34`.
- Reduced motion: pressure delta and count-ups become static final values; the receipt stays readable with motion off.
- Touch targets: the small chip and tab buttons are `size="sm"`; the compare and confirm controls need 44 px at 360 px.
- 360 px: compare stacks to one column, the degree-day strip keeps its text value, no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student can read a corn field card (stage, pressure) and knows a pest can cost yield.
- **Likely misconception:** any bug means spray now. The compare must show $26/acre, 75% efficacy and the threshold beside Wait, so "treat because it pays" replaces "treat because bugs".
- **First success:** scout a corn field, read pressure against the threshold, and make one decision with cost and window shown.
- **Teaching order:** pressure bar and Scout -> economic threshold -> spray cost and stage window -> beneficial release -> resistance.
- **Safe practice:** every rejection keeps the form and names the next valid action; a weather-washed spray is reported with a re-spray option rather than silently lost.

## Usability risks

- **Spraying outside the stage window** - prevention: the stage strip says "too late" and the Treat control carries the reason; recovery: "Set a stage alert" keeps the plan alive.
- **Reading the advisory degree-day figure as loss** - prevention: the band is tagged Advisory and never rendered as money; recovery: only the settled harvest attribution shows bushels and dollars.
- **Ignoring resistance** - prevention: the resistance delta and last-mode sentence appear before Review; recovery: the mode history shows the sequence and a rotation option.
- **A Treat button disabled for cash with no words** - prevention: the shortfall in text ("Needs $1,040 - you have $600"); recovery: Sell a lot or Treat fewer acres beside it.
- **Releasing the wrong species** - prevention: the Release button names the species and prefills it; recovery: the form's species picker keeps the named card visible.
- **A drawer that traps focus** - prevention: Escape closes with a discard guard and focus returns to the chip; recovery: the field card keeps the last scouted state.

## Emotional experience and pacing

- **Before:** alertness - a field needs a look and the pressure chip is up.
- **During:** a real scouting call - read pressure, threshold, stage and weather, then weigh $26/acre against a possible loss.
- **After:** justified confidence when the spray paid, or an honest lesson when it did not.
- **Peak and ending:** the decision card is the peak; the harvest attribution beside the settled grade is the ending.

## Juice and feedback moments

- **Pressure bar response** (level 1): the bar drops after treatment with the delta stated; reduced motion: static delta; sound: none.
- **Spray work order** (level 2): the ledger line posts once and the journal sentence appears; reduced motion: instant ledger line; sound: sprayer, opt-in.
- **Resistance tick** (level 1): the segment advances with a plain sentence; reduced motion: same; sound: none.
- **Harvest attribution** (level 3): the estimated bushel loss counts up beside the settled grade; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does a student understand an economic threshold from one season, or does it need a worked example with the crop value shown?
- Is the 550-degree-day advisory useful in a single run, or only flavour?
- How much resistance should one bad spray cause before the player feels it at harvest?

## Acceptance criteria

- [ ] A student can scout a corn field, read rootworm pressure and threshold, and decide without reading JSON or a tool name.
- [ ] The treatment preview shows $26/acre x acres, the stage window, PHI and resistance risk before confirmation.
- [ ] The degree-day figure is visibly advisory and never shown as money lost.
- [ ] Beneficial release suppresses the same pressure and shows no resistance cost.
- [ ] An untreated outbreak lowers harvested grade or bushels, and the lot's sale price reflects it at every outlet.
- [ ] Repeated same-mode sprays raise a visible resistance penalty before the next spray.
- [ ] Every rejection is specific, non-destructive and suggests the next valid action.
- [ ] Acres is a bounded whole number defaulting to the field, and the cost reads "$26 x acres" with units at every step.
- [ ] The Review control restates cost, window and resistance, and the receipt settles the same lines with pressure before -> after.
- [ ] No `scout_field`, `spray_field`, resistance factor or raw degree-day total appears on the drawer, compare or receipt; the advisory tag is words, not only colour.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the drawer open; a test names the blocked-stage message and the receipt stage.

## Core dependencies (out of scope)

- Exact rootworm pressure math, degree-day accumulation and the 550-degree-day band (the band is advisory today).
- The economic-threshold formula and where it feeds vertebrate pressure floors.
- Resistance factor constants and beneficial/wildlife suppression values.
- Whether the loss reaches lot grade and every sale outlet; the frontend must show the settled number, not assume it.
