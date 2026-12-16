# Soybean - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/03-soybean.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk already carries pollination shortfall and bloom-spray hive hazard, soil-water, pest and stand readings, the N planner prints legume and residue credits, and harvest readiness labels its moisture estimate, but the 40 lb/ac rotation credit, the food-grade identity gate, the combine-speed shatter trade-off and the Sep 25-Nov 15 harvest window have no surface, and the soybean shatter number the engine already computes is never read.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/03-soybean.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 220 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The rotation card shows the 40 lb/ac credit and +2% quality as pending, posted or void | gap holds | gap: SB-H2 - no rotation-credit card exists: the N planner prints a zero legume credit and the timeline says the ledger is not published; unharvested soybean is invisible to rotation, and there is no pending/posted/void status, source or successor field even though the 40 lb/ac legume credit (44.834 kg/ha) and the x1.02 successor bonus are live in the engine [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest card shows the shatter trade-off before the combine speed is committed | gap holds | gap: SB-M3 - harvest readiness is moisture-only: the engine shatter bushels (0.5 bu/ac per point below 11%, factor floored at 0.5) and limiter are never read, and there is no combine speed to commit [assertion: Error: expect(locator).toBeVisible() failed] |
| A bloom spray near hives shows the pollination hazard | gap holds | gap: Gate 4 (Partial) - the hazard is only a risk chip when the engine publishes a bloom-spray event; there is no pollination card with required hives (0.25 hives/acre, light sensitivity) or a book-hives/adjust-spray action [assertion: Error: expect(locator).toBeVisible() failed] |
| A food-grade lot cannot be relabelled after a moisture or grade failure | gap holds | gap: SB-M2 - there is no food-grade identity gate: the grain sale gate carries contract, PHI, traceability, moisture, sample grade and buyer test only, the IP premium is not conditioned on realized grade/moisture, so a relabel cannot be refused [assertion: Error: expect(locator).toBeVisible() failed] |
| The credit and the pathogen pressure survive the year boundary without double-posting | gap holds | gap: SB-H2 and Gate 5 (Partial) - there is no N-credit ledger line to carry and no pathogen-pressure carry line; prior seasons are current-run only, so double-posting cannot be prevented [assertion: Error: expect(locator).toBeVisible() failed] |
| Combine speed is a bounded, mph-labelled slider with a default, and its shatter… | gap holds | gap: SB-M3 - harvest takes only machine and operator: no mph-labelled combine-speed slider, no advisory default and no shatter estimate updating before Confirm [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest dialog ends in a receipt that keeps the lot, grade, moisture, shatter line… | gap holds | gap: SB-H1 - the harvest dialog is a generic tool form: its preview keeps no lot, grade, moisture, shatter line or credit status, and the Sep 25-Nov 15 window is advisory rather than a gate [assertion: Error: expect(locator).toBeVisible() failed] |
| A value the engine has not published (drydown, hive distance, an unposted credit) reads… | gap holds | gap: the field does say "not published" for GDD and rotation, but a missing bin moisture renders nothing instead of "not measured", and an unposted credit has no "pending" state [assertion: Error: expect(locator).toBeVisible() failed] |
| The field page, harvest dialog and sale gate have no horizontal overflow at 360 px and… | gap holds | gap: there is no sale gate dialog on the Crops desk to open; only the generic harvest form exists [assertion: Error: expect(locator).toBeVisible() failed] |
| A dialog test names the trap: Escape from the harvest dialog returns focus to the… | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline in one place: field id, stand stage and GDD, plant date, pod-fill water status, light pollination exposure, soil N and weed seedbank, seed stock and opening NAV.
- Trigger in the player's words: out-of-window or frost-exposed planting, a flowering spray beside hives, no harvest by Nov 15, a combine set too fast, or a damp bin.
- Immediate damage: pod loss, a pollination shortfall, infection pressure, compaction, or a lot that arrives with grade and moisture.
- Delayed degradation under visible bounds: yield loss, the documented shatter rule, sprout and mycotoxin risk, N-credit ledger movement and night spoilage.
- Spread: pressure reaching the neighbouring field, next year's corn or alfalfa, shared machines, bins, apiaries and specialty buyers.
- Persistence across the year boundary: seedbank, pathogen pressure, the N credit, lot condition and debts - and no phantom credit minted.
- Observation: a late window, frost or sprout risk, a pollination shortfall, a drydown forecast or a wet bin, each with the resolving action.
- Recovery priced once: replant, spray, drying and aeration, with residual damage kept and no phantom credit.
- Refusal and valuation: one lot traced through spot, contract, food grade, donation and feed at the same grade truth.
- Settlement: seed, the N credit, fuel, drying, inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD, stand, pod-fill water, N, weeds | partial | partial | no | Stress chips `crop-plan.ts:71-174`; risk strip `crop-plan.ts:201-433`; N planner `crop-desk.tsx:1245-1374`; GDD is only a percent `crop-plan.ts:111-119` |
| Pollination card: exposure band, hive hazard, shortfall, resolving action | partial | partial | no | `fieldRisk` reads factor, shortfall and hive hazard `crop-plan.ts:266-287` from `observe-alerts.ts:4059-4073`; required hives and the enabling tool are unread |
| Rotation-credit card: 40 lb/ac N, +2% quality, pending/posted/void | no | partial | no | One rotation sentence `crop-plan.ts:521-530`; the timeline says the legume N credit ledger is not published `crop-desk.tsx:2023-2027` |
| Harvest card: Sep 25-Nov 15 window, shatter at speed, cracked seed | partial | partial | no | `harvestReadiness` is moisture-only `crop-plan.ts:743-914`; the catalog window is projected `observation.ts:4892` but read only for produce `crop-desk.tsx:296-353` |
| Combine speed and header controls | no | partial | no | Harvest takes machine and operator only `action-catalog.ts:260-268`; the bounded slider primitive exists `action-inputs.ts:597-607` |
| Food-grade gate: identity rows, lot status, fallback price | no | no | no | `grainSaleGate` carries contract, PHI, traceability, moisture, sample grade and buyer test only `sale-estimate.ts:188-298` |
| Grain bin page: moisture, heat, mould risk, days held | partial | partial | no | Bin strip `crop-plan.ts:963-988` rendered `crop-desk.tsx:2192-2224`; lot passport `lot-quality.ts:375-541` |
| Sale gate, estimate ladder and ticket | partial | yes | yes | Estimate rows `sale-estimate.ts:35-143`; gate banner `grain-sale-wizard.tsx:156-163`; "Estimate only" note `grain-sale-wizard.tsx:152-155` |
| Warnings name the cause and the next action | partial | partial | partial | Alert-derived loss lines `crop-plan.ts:928-952`; code copy `language.ts:377-392`; journal delta is cash only `feedback.ts:13-21` |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag on `MetricGauge` `game-ui.tsx:136-196`; no settled stamp on any crop-desk reading |
| History tab: every event with cause and magnitude | partial | no | no | Rotation timeline lists seasons and yield only `crop-desk.tsx:1917-2031`; field history rows `crop-plan.ts:1018-1087` |
| Year-boundary persistence visible | partial | partial | no | Prior seasons `crop-plan.ts:1018-1087`; soybean rotation note `crop-plan.ts:523-527`; no credit carry line |

## Gaps

- No N-credit ledger: `nitrogen_credit_lb_ac` (40, `soybean.json:63`) is shown nowhere; the only soybean-specific copy is one sentence when the previous crop was soybean (`crop-plan.ts:523-527`), and the timeline explicitly says "the legume N credit ledger is not published in this view" (`crop-desk.tsx:2023-2027`).
- No food-grade identity gate: the sale gate has no identity, premium or fallback row (`sale-estimate.ts:188-298`), so a food-grade promise is invisible until a buyer refuses the lot.
- Shatter is computed but unread: the harvest explain block calibrates soybean shatter in bushels (`observe-views.ts:3120-3133`) and pushes a `shatter-loss` limiter (`observe-views.ts:3188-3192`), while `harvestReadiness` reads only `qualitySplit.moisturePct` (`crop-plan.ts:787-791`).
- The harvest window and frost/sprout risk are not on the field page: `harvestWindow` is in the crop slice (`observation.ts:4892`) and the frost gate lives in the harvest tool (`registry-work-order-harvest.ts:508-570`), but the desk shows neither before the form.
- Combine speed is not a guided control: harvest exposes `machine_id` and `operator` (`action-catalog.ts:260-268`); there is no mph slider, advisory speed, or shatter estimate updating as it moves.
- The pollination card stops at the chip: `requiredHivesPerAcre` and `enablingTool` are published (`observe-alerts.ts:4066-4069`) but `fieldRisk` renders neither (`crop-plan.ts:266-287`), and there is no hive-booking date or cost.
- No per-field soybean event history with cause and magnitude; the journal line records cash and counts, not the pod loss or the credit status (`feedback.ts:13-21`).
- The crop-desk bin strip carries moisture, holding and heating only (`crop-plan.ts:963-988`); the mycotoxin index and days held exist only in the lot passport on another desk (`lot-quality.ts:375-541`).

## Proposed UX

- **Entry:** Crops desk -> Soybean group -> field card -> the existing active-field panel, keeping the catalog and inputs cards below it.
- **Field header:** crop badge and acres, a stage line with GDD accrued over the 1,200 C-day target, stand, pod-fill soil water against field capacity, a pollination band, and one N chip reading soil N against the reference.
- **Rotation-credit card (one owner of the credit):** "Successor: Corn F-3 · 40 lb/ac N + 2% quality · pending" with the source field, the successor field, the status as pending, posted or void, and a link to the single ledger line. A void state names the cause ("stand failed - credit void") instead of showing a silent zero.
- **Pollination card:** exposure as a band, not a yes/no ("light sensitivity · 68% set · 12% shortfall"), hives required per acre, and the bloom-spray warning as icon plus text with a "book hives / adjust spray" action. A missing hive distance reads "hive distance not published", never 0.
- **Harvest card:** the existing moisture gauge plus the Sep 25-Nov 15 window with days left, a shatter estimate at the chosen speed, and a cracked-seed risk chip. The combine speed is a bounded slider labelled in mph with the field's advisory speed as its default and the shatter estimate updating before Confirm.
- **Food-grade gate inside the sale wizard:** identity requirements as rows (clean, dry, on-type), the current lot's pass/fail, the fallback crush price beside the specialty quote, and one plain refusal sentence with the next valid outlet.
- **Bin card:** per lot - moisture against the safe line, heat, mycotoxin index, days held - with Dry and Aerate buttons prefilled from the lot.
- **Primary flow:** field page shows a late window and sprout risk -> harvest card prices shatter at two speeds -> confirm -> receipt keeps the lot, grade, moisture, shatter line and credit status -> the successor's card next season shows the credit posted or void.
- **Empty state:** "No soybean field yet. Plant beans from the Crops desk; the next crop will thank you."

## Data and server needs

- Project the N-credit ledger entry (source field, successor field, lb/ac N, quality bonus, pending/posted/void, void reason) into the rotation verdict or field-history block (`crop-plan.ts:1018-1087` reads only seasons and one verdict today).
- Carry the soybean shatter bushels estimate and the advisory combine speed into the harvest explain block or the harvest action preview, and publish the header's speed band (`observe-views.ts:3120-3133` computes the loss but only as a limiter).
- Add harvest-window days and frost/sprout flags to the field harvest projection (`observe-views.ts:3060-3120` publishes moisture, test weight, damage and pollination).
- Add identity/food-grade rows and the fallback quote to `grainSaleGate` (`sale-estimate.ts:188-298`) - the engine "identity gates and settlement" are named as out of scope in the prompt.
- Include the mycotoxin index and holding days in the crop-desk bin strip, not just the sale lot (`protocol.ts:1079` has the index on the sale row).
- Pollination: read `requiredHivesPerAcre` and `enablingTool` (`observe-alerts.ts:4066-4069`); publish a hive-distance readout or say "not published".

## Accessibility

- Keyboard path: Crops desk -> field button (`crop-desk.tsx:1829-1836`, already `aria-pressed`) -> card -> action -> confirm.
- Pollination, food grade and credit status are icon plus text; the chip tones already pair words with colour (`crop-desk.tsx:162-216`).
- Numbers in bu/ac, lb/ac of N, %, ¢/bu and bu, tabular; the credit is shown in lb/ac, never as a vague bonus.
- Estimates keep the `est.` text tag, not only the dotted underline (`game-ui.tsx:178-185`); settled values get an explicit stamp.
- The combine-speed slider needs a visible label "Combine speed" matching its accessible name, with `aria-valuetext` in mph and the shatter estimate.
- Reduced motion freezes the pod-fill and count-up animations; sound stays opt-in.
- At 360 px the credit card and harvest dialog hold without horizontal overflow; the slider and outlet rows keep 44 px targets (`action-inputs.tsx:597-607`); axe is serious/critical clean with the harvest dialog open.
- Escape from the harvest dialog returns focus to the harvest card with the draft intact (`action-dialog.tsx:217-222`).

## Player mental model and learnability

- **Prerequisites:** beans fix nitrogen and leave a credit; pollination is light but real; a fast combine loses grain.
- **Likely misconception:** "the credit is automatic." The successor card must show pending, posted or void, tied to this field's outcome, or the player will double-count it.
- **First success:** harvesting a clean lot and seeing the credit post on next year's corn card.
- **Teaching order:** plant window -> pollination -> combine speed and shatter -> moisture and storage -> food-grade gate -> rotation credit -> consecutive-bean pressure.
- **Safe practice:** Practice mode; a food-grade lot can be routed to crush without a penalty beyond the price.

## Usability risks

- **The credit is assumed and double-counted** - prevention: one card owns the credit and shows its source field; recovery: the history reconciles it to a single line.
- **A wet lot is relabelled food grade** - prevention: the gate reads moisture, grade and identity together; recovery: every outlet refuses or discounts the same lot.
- **Combine speed is hidden in a submenu** - prevention: the harvest card exposes the shatter trade-off; recovery: the ticket itemises the loss.
- **Pollination looks binary** - prevention: the card shows exposure as a band; recovery: the hive booking explains the change.
- **The harvest dialog traps the player** - prevention: Escape closes it with a discard guard and focus returns to the harvest card; recovery: the draft is kept and "resume preview" is offered.
- **A drydown estimate is read as the settled moisture** - prevention: the bin page labels it an estimate and shows the measured value on receipt; recovery: the receipt reconciles the estimate with the moisture and shrink charged.

## Emotional experience and pacing

- **Before:** quiet confidence - beans are the reliable rotation crop.
- **During:** attention to pod fill, hives and the combine setting.
- **After:** satisfaction when the credit posts; a sting when food grade is refused.
- **Peak and ending:** the peak is the successor's credit card turning green; the ending is the year-boundary rotation review. Remove complacency, keep the reward.

## Juice and feedback moments

- **Credit posts** (level 3): the successor card fills with 40 lb/ac N and +2%, one clean count-up ending on the settled numbers; reduced motion: final numbers; sound: a low warm tone, opt-in.
- **Hives arrive** (level 2): a small marker moves to the field edge and the pollination band lifts; reduced motion: static marker; sound: soft buzz, opt-in.
- **Food-grade ticket** (level 3): the premium and the deductions settle on one ticket; reduced motion: final ticket; sound: one bright chime, opt-in.

## Open questions

- Should the N credit be shown on this year's card or only on the successor's?
- How much combine-speed detail is teachable before it feels like tuning a spreadsheet?
- Does a food-grade refusal teach identity preservation better than the premium does?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The rotation card shows the 40 lb/ac credit and +2% quality as pending, posted or void, with source and successor fields.
- [ ] The harvest card shows the shatter trade-off before the combine speed is committed.
- [ ] A bloom spray near hives shows the pollination hazard with its next action.
- [ ] A food-grade lot cannot be relabelled after a moisture or grade failure.
- [ ] The credit and the pathogen pressure survive the year boundary without double-posting.
- [ ] Combine speed is a bounded, mph-labelled slider with a default, and its shatter estimate updates before Confirm.
- [ ] The harvest dialog ends in a receipt that keeps the lot, grade, moisture, shatter line and credit status on screen.
- [ ] A value the engine has not published (drydown, hive distance, an unposted credit) reads "not published" or "pending", never 0.
- [ ] The field page, harvest dialog and sale gate have no horizontal overflow at 360 px and no serious or critical axe violations.
- [ ] Escape from the harvest dialog returns focus to the harvest card with the draft intact.

## Core dependencies (out of scope)

- The N credit, rotation quality and pathogen pressure are engine agronomy; the UI displays them.
- Pollination sensitivity and the bee hazard factor are engine models.
- Food-grade identity gates, grade discounts and settlement are engine and catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
