# Corn rootworm - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-01-corn-rootworm.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current Pest desk publishes the exact rootworm economics - $26/acre, 75% efficacy, 25% maximum loss, 0.2 action threshold and a 550-degree-day band - through `fieldPests` (`src/_elysia/app/src/sessions/observation.ts:4429-4515`), and the **Crop protection** drawer's `decide`/`compare`/`review` views show a threshold meter, susceptible stages, an advisory degree-day share, a three-option compare (spray / beneficial release / wait) and persisted resistance (`src/_astro/src/components/game/pest-desk.tsx:1390-1663`; `src/_astro/src/game/pest-plan.ts:1378-1442`). The benchmark engine values still match the prompt exactly (`src/farmbench/engine/pests.ts:341-352`). What is missing is the *decision surface*: the economic threshold is admitted to be "only in the scout result", the degree-day band is an accrued share with no 550 maturity marker, resistance has no pre-spray delta, the spray form is generic, and the receipt restates only settlement-key lines - not pressure before→after.

## What the prompt asks for

- Make rootworm pressure something the player can see, read and act on before it quietly eats the crop.
- Teach the economic threshold: treating early is not always right; compare control cost, crop value, efficacy and maximum loss.
- Make the 550-degree-day forecast a clearly labelled **Advisory forecast**, never settled loss.
- Show resistance from repeated same-mode sprays and the beneficial insect community as part of the defence.
- Make loss real in lot grade/bushels and sale price, not only a scouting note.
- Keep every treatment cost exact ($26/acre), posted once and recoverable when a plan fails.
- Guided Farm: field health chip, pest drawer, Inbox alert, plan-queue chores, suggestion card and season journal.
- Manual: More Tools -> Crop protection, scout/spray forms, beneficial release, encyclopedia and field history.
- AI cockpit: pressure-vs-threshold feed, treatment trace, resistance timeline and harvest-loss attribution.
- Acres bounded 1..field acres and defaulted to the whole field; product and mode from labelled pickers, not ids.
- An in-dialog receipt with cost, window, pressure before→after, resistance delta and loss avoided as a range.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is incomplete, generic or mislabelled; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rootworm pressure on a field card | partial | partial | no | Field stand card prints `name (kind) · pressure vs threshold · provisional` from the single live observation (`field-stand-card.tsx:181-194`, `:383-391`) |
| Threshold comparison | partial | partial | no | `ThresholdMeter` uses the action threshold (`pest-desk.tsx:1666-1719`, `:1535-1543`); economic threshold "only in the scout result" |
| `$26/acre x acres` cost | partial | partial | no | `protectionCompare` computes cost from catalog cents/acre × acres (`pest-plan.ts:1387-1408`); `OptionCard` shows it (`pest-desk.tsx:1345-1355`) |
| Efficacy 75% and max loss 25% | yes | partial | no | Compare badge + `efficacyHonesty` (`pest-desk.tsx:1356-1360`, `:1588-1590`; `pest-plan.ts:1445-1450`) |
| 550-degree-day advisory | partial | partial | no | Accrued share and threshold printed as advisory text (`pest-desk.tsx:1557-1564`); no 550 marker or maturity day |
| Resistant stages / stage window | partial | partial | no | Susceptible stages and `vulnerable now` wording (`pest-desk.tsx:1544-1556`) |
| Resistance before a spray | partial | partial | no | Persisted factor and last spray mode in Review (`pest-desk.tsx:1606-1637`); no delta or tank-mix warning |
| Beneficial release option | partial | partial | no | Release row from the beneficial catalogue (`pest-plan.ts:1409-1430`; `pest-desk.tsx:1425-1453`) |
| Harvest loss attribution | partial | partial | partial | Attribution section names causes, "not a final loss number" (`pest-desk.tsx:467-472`); `lossFactors` and estimate summary (`harvest-attribution.ts:180-213`, `:292-307`) |
| Loss follows lot to sale | partial | yes | partial | Grade discount and buyer comparison (`lot-quality.ts:39-61`, `:345`) |
| Inbox alert / plan-queue chore | partial | partial | no | Tools and alerts exist, but copy leaks `scout_field then spray_field` (`pests.ts:794`; `game-ui.tsx:103-113`) |
| Journal record of pest event | yes | yes | yes | Generic journal/inbox records are available |
| Spray receipt with pressure before→after | no | no | no | `ToolReceipt` lines filtered to settlement keys (`action-dialog.tsx:1082-1094`, `settlement-preview.ts:63-65`) |
| AI treatment-decision trace | no | no | partial | `buildDecisionTrace` groups `scout_field`/`spray_field` under "pest" (`decision-trace.ts:16-19`, `:175-246`) |
| Empty state for a rootworm watch | partial | no | n/a | "No standing crop has a pest profile" (`pest-desk.tsx:1404-1415`) |

## Gaps

- **The economic threshold is not on the decision surface.** The Decide view shows the *action* threshold and says the scout's economic threshold "is only in the scout result" (`pest-desk.tsx:1538-1543`), although the engine computes it (`pests.ts:1055-1117`).
- **Degree days are a share, not a band.** The drawer prints `550 · X% accrued` as advisory text (`pest-desk.tsx:1557-1564`); there is no accrued-vs-550 bar, no maturity date and no text summary for a chart.
- **Resistance has no preview.** Review shows the persisted factor and last mode (`pest-desk.tsx:1606-1637`) but the spray form has no delta or tank-mix warning; bands are hard-coded (`pest-desk.tsx:1318-1322`).
- **Pressure is rounded, not a labelled 0-100 gauge.** The field card prints `round(pressure) vs threshold round(actionThreshold)` (`field-stand-card.tsx:383-391`), while the drawer's `ThresholdMeter` uses raw ratios with `aria-valuetext` (`pest-desk.tsx:1696-1705`).
- **The compare does not price the wait honestly for a specific field.** It states percent loss (`pest-plan.ts:1431-1440`) but not a bushel or dollar range against crop value.
- **The spray form is generic.** Curated `spray_field` inputs are rate, water volume and a `nozzleId` hint that literally says "Optional nozzle id" (`action-fields.ts:565-576`); PHI, REI, window and resistance are not beside the picker.
- **Alert copy leaks tool names.** The engine message says `scout_field then spray_field` (`pests.ts:794`) and `AlertRow` renders `Open spray_field` (`game-ui.tsx:103-113`).
- **Receipt does not restate the decision.** `ReceiptStage` uses `ToolReceipt` with settlement-key lines only (`action-dialog.tsx:1082-1094`), so pressure before→after and resistance delta are absent.
- **Attribution is a cause list, not a loss card.** The section explicitly says "Attribution names causes, not a final loss number" (`pest-desk.tsx:469-472`) and factor chips print raw keys (`pest-desk.tsx:574-591`).

## Proposed UX

- **Field chip:** one `Rootworm` chip per corn field - insect glyph, `34 of 100 pressure`, status word (Low / Watch / Treat / Outbreak), scouted age - opening the drawer at that profile.
- **Pest drawer header:** crop + stage + profile name, then a single 0-100 bar with a threshold notch and the sentence "Pressure 42 of 100 - treat threshold 20, economic threshold 31 (estimate)".
- **Decision card (the peak):** three stacked rows on narrow screens - Spray `$26/acre x 40 ac = $1,040`, `75% efficacy`, `up to 25% loss untreated`; Release `Green lacewings / Parasitic wasps` with suppression, cost and `no resistance cost`; Wait `$0`, `up to X bu at this pressure (estimate)`.
- **Degree-day strip:** accrued degree days as a filled bar, a labelled `550 maturity` tick, caption `Advisory forecast - not a loss estimate`, and a screen-reader text summary.
- **Stage strip:** `emergence -> vegetative -> [tassel]` with `vulnerable now / closing in N days / too late`.
- **Resistance row:** four labelled segments Fresh / Watch / Reduced / Resistant, last mode and day, and `3 sprays of the same mode - this pass adds to it`.
- **Primary flow:** field chip -> drawer -> Compare -> Spray -> curated form with product, acres (1..field acres, default all), machine, operator -> Review restating `Spray 40 acres - $1,040 - window open 6 days - resistance +` -> receipt with pressure before→after, cash line and resistance delta, with `Do another field / Done`.
- **Plan-queue chore and suggestion:** `Scout corn - F-2` and `Treat now or lose an estimated X bu?`, both opening the drawer rather than a blank form.
- **Empty state:** `No corn scouted yet - scout a field to start a rootworm watch.`

## Data and server needs

- Project live pressure, stage, degree-day share and threshold **per profile** - `pestDeskView` already does this (`observation.ts:4478-4512`), so no new core read is needed; carry it into the field card.
- Publish the economic threshold and preventable loss per acre that `pestTreatmentDecision` computes (`pests.ts:1055-1117`) with the crop value used.
- Publish a loss band's untreated/treated split explicitly as an estimate (`pests.ts:1224-1293`).
- Publish accrued degree days, the 550 threshold and a projected maturity day (`pestDegreeDaysForDay`, `pests.ts:850`).
- Publish a resistance preview: current factor, chosen mode and projected factor (`projectResistanceTrajectory`, `pests.ts:1294`).
- Prefill `beneficialId` from the compare row; today the release button only prefills `field_id` (`pest-desk.tsx:1368-1381`).
- Map tool names to player verbs in alert copy via `toolLabel` (`tool-labels.ts:60-64`) or redact `enablingTool` in player mode.
- Include grade and settlement path on harvest-lot rows so attribution can sit beside the settled grade (`lot-quality.ts:39-61`).

## Accessibility

- Keyboard path: field chip -> drawer -> Compare -> Spray -> form -> Review -> receipt; the action dialog traps focus and returns it (`action-dialog.tsx:264`, `:284`).
- Pressure keeps `role="progressbar"` with `aria-valuetext` ("Pressure 42 of 100, threshold 55") (`pest-desk.tsx:1696-1705`); resistance uses `aria-hidden` bars with an `sr-only` meter (`pest-desk.tsx:1744-1760`).
- Never colour-only: status word + icon + bar pattern; the degree-day band keeps its text value.
- Units at every appearance: `$26/acre`, `$1,040`, `75%`, `550 degree-days`, no bare `0.34`; reduced motion (`global.css:216-233`) makes deltas static.
- Compare stacks to one column at 360 px; confirm and gauge markers keep 44 px targets; axe is clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student can read a corn field card and knows a pest can cost yield.
- **Likely misconception:** any bug means spray now. The compare must show $26/acre, 75% efficacy and the threshold beside Wait, so "treat because it pays" replaces "treat because bugs".
- **First success:** scout a corn field, read pressure against the threshold, and make one decision with cost and window shown.
- **Teaching order:** pressure bar and Scout -> economic threshold -> spray cost and stage window -> beneficial release -> resistance.
- **Safe practice:** every rejection keeps the form and names the next valid action; a weather-washed spray is reported with a re-spray option.

## Usability risks

- **Spraying outside the stage window** - prevention: stage strip says `too late` and Treat carries the reason; recovery: `Set a stage alert` keeps the plan alive.
- **Reading the advisory degree-day figure as loss** - prevention: band tagged Advisory and never money; recovery: only settled harvest attribution shows bushels and dollars.
- **Ignoring resistance** - prevention: delta and last-mode sentence before Review; recovery: mode history and a rotation option.
- **A disabled Treat with no words** - prevention: shortfall in text (`Needs $1,040 - you have $600`); recovery: `Sell a lot` or `Treat fewer acres` beside it.
- **Trust risk: rounded pressure mistaken for a settled value** - prevention: label source and scout age; recovery: `Re-scout` refreshes the reading.
- **A drawer that traps focus** - prevention: Escape closes with a discard guard and focus returns to the chip; recovery: the field card keeps the last scouted state.

## Emotional experience and pacing

- **Before:** alertness - a field needs a look and the pressure chip is up.
- **During:** a real scouting call - read pressure, threshold, stage and weather, then weigh $26/acre against a possible loss.
- **After:** justified confidence when the spray paid, or an honest lesson when it did not.
- **Peak and ending:** the decision in the drawer is the peak; the harvest attribution beside the settled grade is the ending.
- **Feeling to remove:** panic spraying; the numbers should justify the call.

## Juice and feedback moments

- **Pressure bar response** (level 1): the bar drops after treatment with the delta stated; reduced motion: static delta; sound: none.
- **Spray work order** (level 2): ledger line posts once and the journal sentence appears; reduced motion: instant ledger line; sound: sprayer, opt-in.
- **Resistance tick** (level 1): the segment advances with a plain sentence; reduced motion: same; sound: none.
- **Harvest attribution** (level 3): estimated bushel loss counts up beside the settled grade; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does a student understand an economic threshold from one season, or does it need a worked example with crop value shown?
- Is the 550-degree-day advisory useful in a single run, or only flavour?
- How much resistance should one bad spray cause before the player feels it at harvest?

## Acceptance criteria

- [ ] A student can scout a corn field, read rootworm pressure and threshold, and decide without JSON or a tool name.
- [ ] The treatment preview shows `$26/acre x acres`, the window, PHI and resistance risk before confirmation.
- [ ] The degree-day figure is visibly advisory and never shown as money lost.
- [ ] Beneficial release suppresses the same pressure and shows no resistance cost.
- [ ] An untreated outbreak lowers harvested grade or bushels and the lot's sale price at every outlet.
- [ ] Repeated same-mode sprays raise a visible resistance penalty before the next spray.
- [ ] Every rejection is specific, non-destructive and suggests the next valid action.
- [ ] Acres is a bounded whole number defaulting to the field; cost reads `$26 x acres` with units.
- [ ] The Review control restates cost, round and window; the receipt settles the same lines with pressure before→after.
- [ ] No `scout_field`, `spray_field`, resistance factor or raw degree-day total appears on a player surface.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the drawer open; a test names the blocked-stage message and the receipt stage.

## Core dependencies (out of scope)

- Rootworm pressure math, degree-day accumulation and the 550-degree-day band are engine-owned (`pests.ts` read-only context).
- The economic-threshold formula and where it feeds vertebrate pressure floors are engine policy.
- Resistance factor constants and beneficial/wildlife suppression values are engine data.
- Whether loss reaches lot grade and every sale outlet is settlement wiring; the frontend must show the settled number, not assume it.
