# Potato late blight - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-06-potato-late-blight.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The economics and first-match ordering are live: late blight is $42/acre, 70% efficacy, 50% maximum loss, 320 degree-days and 10 wetness hours, and the engine deliberately appends PVY and blackleg *after* it so potato's first-match path keeps the blight profile (`src/farmbench/engine/pests.ts:429-439`, `:440-475`). The server now publishes **all** matching profiles per field with a `provisional` flag (`src/_elysia/app/src/sessions/observation.ts:4429-4515`), and the Pest desk marks provisional profiles `provisional · no settlement` and disables their spray with a text reason (`src/_astro/src/components/game/pest-desk.tsx:1530-1532`, `:1471-1480`). What the prompt needs but does not have is a **single active-problem card** with a `Late blight takes precedence this week` line, a protectant window with hours/days remaining, and a receipt that names one problem and states that provisional risks were not charged.

## What the prompt asks for

- Make late blight feel fast and dangerous, with a clear protectant window and a 50% maximum-loss stake.
- Keep one active problem card at a time, so late blight is never hidden behind a provisional disease.
- Show why the same field is not double-charged or double-counted when several potato problems could apply.
- Respect label, PHI, buffer and calibration gates for a $42/acre spray.
- Let resistance build with repeated same-mode use.
- Make yield and grade loss real at harvest/sale, and keep the 320 degree-day band advisory.
- Guided Farm: a single active-problem card, wet-weather banner, Inbox alert, plan-queue spray, window-opening suggestion, harvest warning and journal.
- Manual: More Tools -> Crop protection, scout form, spray work order, encyclopedia with late blight above provisional entries, and field history.
- AI cockpit: pressure curve, wetness hours, first-match resolution, spray window, resistance and loss attribution.
- Acres bounded 1..field acres and defaulted to the whole field; the active problem comes from the field's own resolution, never a picked disease id.
- Receipt naming one active problem: `Sprayed 40 acres for Late blight - $1,680 - pressure 70 -> 21; window met`, plus `PVY and blackleg: no charge`.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is generic or lacks the decision frame; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Single active-problem card | no | no | no | Crop protection drawer lists all profiles as chips (`pest-desk.tsx:1497-1517`); no one-card precedence view |
| Precedence line ("Late blight takes precedence") | no | no | no | Engine ordering exists (`pests.ts:440-445`) but no UI explanation |
| Provisional risks shown informational | partial | partial | no | Badge `provisional · no settlement` and disabled spray (`pest-desk.tsx:1530-1532`, `:1473-1475`) |
| Late-blight profile numbers | yes | partial | no | Compare cost/efficacy and honesty (`pest-plan.ts:1387-1449`; `pest-desk.tsx:1345-1360`) |
| 50% maximum loss as a stake | partial | partial | no | Compare wait note prices the band (`pest-plan.ts:1431-1440`) |
| 320-degree-day advisory | partial | partial | no | Accrued share text (`pest-desk.tsx:1557-1560`) |
| Protectant window with hours/days left | partial | partial | no | PHI and stage window are static catalog rows (`pest-desk.tsx:1996-2018`); no current window state |
| Buffer / calibration gates | partial | partial | no | Buffer in metres shown in label catalog (`pest-desk.tsx:1999`); no ft units or calibration gate |
| No double charge | partial | partial | no | Generic duplicate refusal exists in the engine; no one-card confirmation |
| Resistance + mode history | partial | partial | no | Persisted factor and history (`pest-desk.tsx:1606-1637`, `:1766-1837`) |
| Harvest grade/yield loss | partial | partial | partial | Cause list with estimate loss (`pest-desk.tsx:467-472`; `harvest-attribution.ts:292-307`) |
| Loss follows lot to every outlet | partial | yes | partial | Grade discount and buyer comparison (`lot-quality.ts:39-61`, `:345`) |
| Receipt naming one problem + `$0` provisional | no | no | no | Generic `ToolReceipt` settlement lines (`action-dialog.tsx:1082-1094`) |
| AI first-match resolution trace | no | no | partial | Tool/domain groups only (`decision-trace.ts:175-246`) |

## Gaps

- **No single active problem.** The drawer lists all profiles as selectable chips (`pest-desk.tsx:1497-1517`) instead of resolving one active problem with a quieter informational line for PVY and blackleg.
- **Precedence is unexplained.** The engine comment says late blight keeps the first-match path (`pests.ts:440-445`), but the UI never says `Late blight takes precedence this week`.
- **No protectant window state.** The label catalog prints PHI and stage window as static facts (`pest-desk.tsx:1996-2018`); nothing gives days/hours remaining or a green/amber/red verdict.
- **Buffer units mismatch.** The catalog shows buffer in metres (`pest-desk.tsx:1999`) while the prompt asks for feet; calibration is not projected at all.
- **50% stake is a percent, not a consequence.** Wait notes price the band as a share (`pest-plan.ts:1431-1440`) with no bushels or dollars at crop value.
- **Resistance lacks a preview.** Persisted factor only (`pest-desk.tsx:1606-1637`).
- **Receipt omits the one-problem confirmation.** `receiptLinesFromDetails` filters to settlement keys (`settlement-preview.ts:63-65`), so no `PVY and blackleg: no charge` line is produced.
- **Missing pressure read as zero.** The field card prints pressure only when present (`field-stand-card.tsx:181-194`); there is no `not scouted` phrase.

## Proposed UX

- **Single active-problem card:** one heading `Active problem: Late blight`, one pressure bar with a fast-rising trend arrow and the 320 advisory ghost, one treatment history. Below it, a quiet informational line: `Other potato risks: PVY (provisional), Blackleg (provisional)` with `Late blight takes precedence this week`.
- **Protectant window strip:** green/amber/red with hours of wetness and days to PHI; the state sits beside Review before commitment.
- **Treatment compare:** Spray `$42/acre, 70%, resistance +`; Rotate (resistance-safe); Wait (risk of 50% loss) with a bushel/dollar stake at crop value.
- **Primary flow:** warm-wet banner -> active-problem card -> drawer -> Compare -> curated form with acres (1..field, default all) and mode picker showing resistance history -> Review naming the single problem and price (`Late blight - spray 40 acres - $1,680, buffer 30 ft`) -> receipt naming one problem, `$1,680`, pressure before→after, `window met`, and `PVY and blackleg: no charge`, with `Do another field / Done`.
- **Failure copy:** out of stage, no cash, PHI/buffer, weather-washed, severe outbreak, duplicate, two problems claim the field - each specific and non-destructive.

## Data and server needs

- Resolve and publish a single active problem per potato field with a precedence reason; the ordering exists in the catalog (`pests.ts:440-475`) but not as a view field.
- Publish a protectant window state with hours/days remaining and a buffer in the player's unit setting (metres or feet).
- Publish accrued degree days, the 320 threshold and a maturity day (`pests.ts:850`).
- Publish the economic threshold, crop value and a bushel/dollar loss stake (`pests.ts:1055-1117`).
- Publish a resistance preview and a resistance-safe rotate option.
- Carry the one-problem name and provisional `$0` lines into receipt details (`settlement-preview.ts:63-65` reads only settlement keys).
- Map alert copy with `toolLabel` (`tool-labels.ts:60-64`); redact tool ids.

## Accessibility

- Keyboard path through problem card, gauge, window and confirm; action dialog traps focus and returns (`action-dialog.tsx:264`, `:284`).
- Pressure uses shape + text + colour; the active card has one clear heading and the provisional line is not announced as a second active problem.
- Units: `$`, acres, `bu`, hours, days, buffer in ft or m per setting; reduced motion (`global.css:216-233`) keeps the trend arrow static.
- Provisional labels spoken as `provisional - research in progress`; screen-reader summary of the wetness chart.
- At 360 px the active-problem card, window strip and compare stack without overflow and the provisional line stays below the heading; 44 px targets on spray and mode controls; axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student has managed potatoes for a season and seen a pressure gauge.
- **Likely misconception:** several potato problems stack into several charges. One active card plus a quiet provisional line corrects it.
- **First success:** scout in warm wet weather, read the single active problem and spray inside the protectant window.
- **Teaching order:** active-problem card -> gauge and fast-rising trend -> window and PHI -> resistance -> first-match precedence.
- **Safe practice:** a duplicate spray is refused without a double charge and a refusal leaves the field unchanged.

## Usability risks

- **Believing a provisional disease is also charged** - prevention: informational line and one heading; recovery: precedence explanation says no extra charge.
- **Mistiming the protectant** - prevention: window strip with days to PHI; recovery: missed window reported with re-apply option inside PHI.
- **Ignoring the 50% stake** - prevention: maximum loss shown as a risk, not a promise; recovery: harvest attribution shows the settled loss.
- **Repeating the same mode** - prevention: resistance meter and mode history; recovery: resistant-safe mode flagged.
- **A disabled spray with split reasons** - prevention: block names PHI or buffer in text; recovery: form offers the compliant product or harvest.
- **Trust risk: missing pressure read as zero** - prevention: `not scouted` with last-known time; recovery: Scout refreshes before the window recommendation.

## Emotional experience and pacing

- **Before:** dread - warm wet weather and a disease that can take half the crop.
- **During:** urgency - protect the canopy before the window closes.
- **After:** relief if protected; an honest, heavy outcome if not.
- **Peak and ending:** the window-met spray is the peak; the harvest attribution is the ending.
- **Feeling to remove:** confusion about which disease is being charged.

## Juice and feedback moments

- **Protectant spray** (level 2): ledger line, journal and window met/missed badge; reduced motion: instant badge; sound: sprayer, opt-in.
- **Pressure trend arrow** (level 1): fast-rising arrow plus a sentence; reduced motion: static text; sound: none.
- **Active-problem card** (level 1): one heading with the informational line below, no extra charge; reduced motion: same; sound: none.
- **Harvest loss** (level 3): attribution counts bushel loss beside the settled grade; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does first-match precedence feel fair when a provisional disease could have been the real cause?
- Is the 50% maximum loss credible enough to motivate a $42/acre spray?
- Should the player be able to switch the active problem manually if the model is wrong?

## Acceptance criteria

- [ ] A student sees one clear active potato problem and is never confused by double-counting.
- [ ] Late blight is never hidden behind a provisional disease.
- [ ] The preview shows `$42/acre`, window, PHI, buffer and resistance.
- [ ] The 50% maximum loss is visible as a stake; a mistimed spray has an honest outcome.
- [ ] Loss reaches grade/yield and every outlet; the advisory band is never money.
- [ ] Exactly one active problem is named on Review and the receipt states provisional risks were not charged.
- [ ] A missing reading is `not scouted`, not 0; a disabled spray names PHI or buffer in text.
- [ ] Acres bounded/defaulted; `$/acre`, hours, days and buffer carry units.
- [ ] No disease id, tool name or JSON appears on player surfaces.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the first-match precedence line.

## Core dependencies (out of scope)

- First-match ordering, pressure math, wetness thresholds, the 320-degree-day band (advisory-only), threshold and resistance constants are engine-owned (`src/farmbench/engine/pests.ts`).
- Settlement and harvest-grade wiring are engine policy; the UI shows settled numbers only.
- A resolved active-problem view and a protectant-window projection require server/engine support; this report does not invent a second charge.
