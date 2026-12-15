# Fusarium head blight - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-05-fusarium-head-blight.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the fusarium profile, $24/acre cost, 60% efficacy, 30% maximum loss and a barley fungicide-window alert exist, and the harvest path really does downgrade grain and raise a mycotoxin index, but the flowering window is not drawn for wheat, the mycotoxin consequence is invisible until the lot exists, and the player is never warned that a high-DON lot can be rejected.

## What the prompt asks for

- The flowering window as the centre of the decision: treat in time or lose up to 30% of value.
- Wet, warm weather at flowering shown as the driver of infection pressure.
- The consequence visible in both grain grade and a mycotoxin risk readout, because a buyer can reject or heavily discount the load.
- PHI and the label window respected, with a late spray honestly shown as late.
- Resistance accumulating, visible before the next pass.
- The 400-degree-day band advisory.
- A flowering-window strip ("pre-flower / flowering / past") with a safe green zone and a late red zone.
- A mycotoxin risk card (0-100, bands Low/Watch/Elevated/High) and a grain inspector listing each buyer's acceptance rule.
- A receipt with the window verdict and the mycotoxin implication, and a Review line with flowering days, PHI and price together.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Head blight pressure on wheat/barley | partial | partial | no | `crop-plan.ts:201`; only at flowering from `observation.ts:3600-3615` |
| Flowering window strip | no | no | no | no component; `work-window-strip.tsx` is generic and unused here |
| Barley window alert | yes | yes | partial | `pests.ts:1340-1373`, `:1384-1445`; `observe-alerts.ts:1406` |
| Wheat window alert | no | no | no | `CROP_SPRAY_WINDOWS` has no winter_wheat key (`pests.ts:1340`) |
| $24/acre, 60%, 30% max loss | yes | partial | no | `pest-desk.tsx:1348`; `pest-plan.ts:1387-1408`; profile `pests.ts:399-411` |
| Mycotoxin risk readout in-season | no | no | no | nothing in `pest-desk.tsx`; no risk card |
| Mycotoxin on the lot | partial | partial | partial | `lot-quality.ts:149-160`, `:501`; `protocol.ts:1112` |
| Buyer acceptance rules | no | no | no | `buyer-card.tsx` has no rule text |
| Harvest grade from timing | yes | yes | partial | `crop-quality.ts:2010-2040` fusariumTimingAdjustment |
| High-DON rejection explained | no | no | no | `crop-quality.ts:1910`, `:2360-2372` reject to sample; no UI copy |
| Resistance before a spray | partial | partial | no | `pest-desk.tsx:1595-1628`; `:1749` |
| 400-degree-day advisory | partial | partial | no | `pest-desk.tsx:1548-1555`; `:444-461` |
| Receipt with window verdict | no | no | partial | `action-dialog.tsx:883-990` |
| Advisory band never money | yes | partial | no | `pest-desk.tsx:457-459` |

Legend: yes = the surface exists and shows the value; partial = something is shown but it is incomplete, mislabelled or not the value the decision needs; no = nothing player-facing exists. Guided Farm = `/game` desks and cards; Manual = `/play` tool browser and forms; AI cockpit = `/ai` run log plus the RunDetail decision trace (`RunDetail.tsx:580`).

## Gaps

- **The window exists for barley only.** `CROP_SPRAY_WINDOWS` defines dry bean, barley and potato (`pests.ts:1340-1373`), so a wheat crop - half the prompt's audience - never gets the flowering deadline, the alert or the strip. The generic `WorkWindowStrip` (`work-window-strip.tsx:14-70`) is not wired into the Pest desk.
- **The mycotoxin consequence is split across surfaces.** The engine folds DON risk into the lot's mycotoxin index (`crop-quality.ts:1919-1932`, `:2359`) and barley lots at DON risk >= 50 are rejected to sample (`crop-quality.ts:1910`, `:2360-2372`), but the pest drawer shows no index, no band and no rejection sentence; only the lot card later shows "Mycotoxin risk" (`lot-quality.ts:149`).
- **No grain inspector with buyer rules.** The sale wizard lists lots with grade and quote (`grain-sale-wizard.tsx:150-200`) but names no buyer acceptance rule, and `buyer-card.tsx` carries none.
- **The flowering window is not drawn.** The stand card shows a stage string, not a pre-flower/flowering/past strip with a forecast overlay; the spray window alert carries `windowStartDay` and `deadlineDay` in its data (`pests.ts:1438-1444`) but `AlertsTab` renders only the message and enabling tool (`journal-panel.tsx:487-545`).
- **The alert message leaks the tool name** ("book spray_field before the window closes", `pests.ts:1431`) and AlertRow renders an "Open spray_field" button (`game-ui.tsx:101-113`).
- **Pressure units differ across surfaces** (`0.34 / 0.16` on the chip, `34%` in the drawer).
- **Resistance has no delta preview**; the persisted factor appears only after the fact (`pest-desk.tsx:1595-1628`).
- **The late-spray outcome has no surface.** `fusariumTimingAdjustment` distinguishes sprayed-at-head from missed, but the receipt never says "after flowering - protection is much lower".
- **The 400-DD advisory is prose**, with no accrued-vs-threshold bar or projected date.

## Proposed UX

- **Flowering banner.** On the wheat/barley field card: "Flowering in 3 days - humid forecast" with a head glyph, opening the head-blight drawer.
- **Flowering window strip.** Three labelled zones (pre-flower / flowering / past) on a day axis, the safe spray band in green, the late zone in red with the word "late", a forecast overlay for wetness, and a text summary for screen readers.
- **Mycotoxin risk card.** A 0-100 index with a word band (Low / Watch / Elevated / High), the sentence "Buyers may discount or reject at High", and the note that the index is an estimate until the lot is graded.
- **Treatment compare.** Spray `$24/ac`, `60% efficacy`, `resistance +`; Rotate; Wait `risk of 30% loss`. Each card shows flowering days, PHI and the projected mycotoxin band.
- **Grain inspector.** Before sale: grade, test weight, moisture, mycotoxin band and each buyer's rule in plain words, with Hold and Sell side by side.
- **Primary flow:** banner -> drawer -> Compare -> Spray -> form (product, acres bounded, machine) -> Review `Spray 30 acres - $720 - flowering in 2 days, PHI 21` -> receipt `Window met - head protected; mycotoxin risk Elevated -> Watch`, then $24 x acres and resistance.
- **Late outcome.** "Applied after flowering - protection is much lower" with the harvest-and-sort option.
- **Rejection path.** "Buyer rejected the lot - mycotoxin above limit" with Hold and inspect, a lower outlet, or blending only if the buyer rule allows it.
- **Empty state.** "No small grain at flowering yet - the window opens at heading."

## Data and server needs

- Add a winter-wheat spray-window rule (or state that wheat has none) beside the barley rule (`pests.ts:1340`), and render its start/deadline days.
- Project the flowering day, window start/deadline, PHI and pressure into `PestDeskView` or the field observation so the strip is not reconstructed client-side.
- Publish the in-season DON/mycotoxin risk estimate and band, or mark it "only at harvest" - today it is computed at harvest (`crop-quality.ts:2359`).
- Publish buyer acceptance rules with the market/buyer projection, and the sample-grade rejection threshold in player words.
- Publish the fusarium timing adjustment (grade, value factor) as a labelled estimate beside the settled lot grade at harvest.
- Publish the economic threshold and preventable-loss range (`pestTreatmentDecision`, `pests.ts:1053-1110`).
- Publish the resistance factor and projected delta for the chosen mode.
- Map `spray_field` to a player verb in the alert copy.

## Accessibility

- Keyboard path: banner -> window strip (zones as buttons) -> compare -> form -> Review -> receipt; focus stays in the dialog and returns to the banner.
- The window status uses icon + word + colour, with the late zone's accessible name "past flowering - late".
- Mycotoxin band is announced as a word plus a number out of 100, never colour alone.
- Units: `$`, `$/acre`, acres, bu, `%`, days.
- Reduced motion: the forecast overlay and band transitions are static.
- 360 px: strip, mycotoxin card and compare stack; day labels stay visible; 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows wheat heads at flowering and can read a forecast strip.
- **Likely misconception:** there is always time to spray. The strip turns the late zone red and the late outcome is shown as much lower protection.
- **First success:** catch the flowering banner, spray inside the window, and see the window-met result.
- **Teaching order:** flowering timing -> wetness at flowering -> pressure gauge -> cost and PHI -> mycotoxin and buyer rules.
- **Safe practice:** a late application is reported honestly, and the grain inspector lets the player inspect before selling.

## Usability risks

- **Missing the flowering window** - prevention: the Inbox alert and plan-queue spray; recovery: a late spray explains reduced protection and the next option is harvest and sort.
- **Treating mycotoxin as cosmetic** - prevention: the risk card says buyers may discount or reject at High; recovery: the inspector lists each buyer's rule before sale.
- **Selling a high-risk lot without knowing** - prevention: the lot card shows the band and the sale gates on it; recovery: Hold and inspect sits beside Sell.
- **Assuming the advisory band is a loss figure** - prevention: the degree-day ghost is tagged advisory; recovery: only grade and dockage show money.
- **A "High" band carried by colour alone** - prevention: the word and buyer rule appear beside it; recovery: the inspector explains the dock before sale.
- **The spray form trapping focus after a PHI block** - prevention: the error appears at the field, Escape closes with a discard guard and focus returns to the banner; recovery: the draft is kept.

## Emotional experience and pacing

- **Before:** urgency - heading wheat, humid forecast, a narrow window.
- **During:** timing pressure - spray now or accept the risk.
- **After:** relief if protected; a fair, explained dock if not.
- **Peak and ending:** the flowering spray decision is the peak; the buyer acceptance check at sale is the ending.

## Juice and feedback moments

- **Flowering banner** (level 1): the strip highlights the flowering days with text and the forecast overlay; reduced motion: static highlight; sound: none.
- **Spray at flowering** (level 2): ledger line and journal with the window-met badge; reduced motion: instant; sound: mist, opt-in.
- **Mycotoxin band change** (level 1): the index moves bands with a sentence, warm not alarm colours; reduced motion: static band; sound: none.
- **Buyer rejection** (level 2): the ticket explains the refusal and offers Hold or a lower outlet; reduced motion: static; sound: none.

## Open questions

- Do students understand mycotoxin as a buyer rule rather than a yield problem?
- Is one flowering window per season enough tension, or should weather shift it?
- Should blending be offered at all if buyer rules vary?

## Acceptance criteria

- [ ] A student can time a spray to flowering and understands why timing matters.
- [ ] The preview shows $24/acre, PHI, the window and resistance.
- [ ] A late or missed spray has an honest, visible consequence.
- [ ] Head blight changes grain grade and mycotoxin risk, not just a note.
- [ ] Buyer rules are consistent at every outlet and explained in plain language.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] A High-mycotoxin lot cannot be sold without the buyer rule shown; a missing test weight reads "not reported", not zero.
- [ ] No tool name, JSON or raw index value appears on the flowering strip, mycotoxin card or receipt; the band is a word plus a number out of 100.
- [ ] Acres is bounded and defaults to the field; `$/acre`, `$`, days and `%` each carry units.
- [ ] Flowering days, PHI and cost are visible together on Review, and the receipt repeats the window verdict with the settled grade.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the late-spray message.

## Core dependencies (out of scope)

- Pressure math, flowering-stage gating and the 400-degree-day band (advisory today).
- The threshold formula and resistance constants.
- The mycotoxin risk index model and how grade/dockage settle at each sale outlet.
- A winter-wheat spray-window rule and buyer acceptance rules.
