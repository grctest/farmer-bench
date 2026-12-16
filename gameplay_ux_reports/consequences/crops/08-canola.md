# Canola - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/08-canola.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - canola's 5.5 lb/ac seed rate appears on the crop card, crust loss is a field chip and a stand-card row, the pollination chip and bin-heating flags exist, and the rotation hint already says an oilseed after soybeans "fixes no nitrogen of its own"; but the 0.65 expected stand is never stated as normal, the no-legume-credit lesson is conditional and buried, the hive bloom deadline is missing, pod shatter is computed but unread, the small-seed self-heating page is thin, and the Jul 25-Aug 15 harvest window is unread.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/08-canola.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 239 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The 5.5 lb/ac seed rate and 0.65 expected stand are shown, not replaced by row-crop… | gap holds | gap: the engine applies the 0.65 final stand at planting and publishes it as the replant target, but it is not projected to the card, so the card cannot say it is normal for canola [assertion: Error: expect(locator).toBeVisible() failed] |
| A legume predecessor grants no N credit or rotation bonus, and the card says so | gap holds | gap: the engine excludes both the legume N credit and the +2% rotation bonus for canola, but the lesson is conditional on the previous crop being soybean and buried in one sentence; the credit block shows a silent legume 0 instead of "no legume credit - canola is not a legume" [assertion: Error: expect(locator).toBeVisible() failed] |
| Hives show a boost and a bloom deadline | gap holds | gap: K5 - the hive surface is a pollination chip only: no hive count, boost or bloom deadline is shown on the crop page, and pollination settles only as a price factor absent from the harvest report [assertion: Error: expect(locator).toBeVisible() failed] |
| Crusting and pod shatter are visible before they become a sale discount | gap holds | gap: K3 - pod shatter is computed as a harvest limiter but never read, and the generic and canola-specific shatter curves compose without a pinned product; crust has no resolving action or recovery band on the row. [assertion: Error: expect(locator).toBeVisible() failed] |
| A damp lot shows self-heating risk before the sale | gap holds | gap: K2 - the bin strip shows moisture, holding and heat flags, but not the oilseed 8-10% safe band or the rapid self-heating note before the sale; storage risk thresholds ignore the catalog band [assertion: Error: expect(locator).toBeVisible() failed] |
| The seed field is bounded to stock, defaults to 5.5 lb/ac and labels pounds, not an… | gap holds | gap: the seed field is a generic bounded input: no stock bound, no 5.5 lb/ac default and no pound unit on the field. [assertion: Error: expect(locator).toBeVisible() failed] |
| The rotation row states "no legume credit" with its reason in text, never a silent zero | gap holds | gap: the engine never mints a legume credit for canola, but the rotation timeline says the credit ledger is not published; there is no explicit "no legume credit" row with the reason canola is not a legume [assertion: Error: expect(locator).toBeVisible() failed] |
| The crust-break receipt shows the recovered stand before the next action | gap holds | gap: Gate 6 (Functional) gives crust/replant an alert with a deadline and an enabling tool, but the crust row is read-only - the roll pass exists in the catalog but is not linked, and no receipt reports a recovered stand [assertion: Error: expect(locator).toBeVisible() failed] |
| Shatter and self-heating estimates are labelled as estimates and replaced by settled… | gap holds | gap: K2/K3 - no shatter or self-heating estimate is surfaced, let alone labelled, and no settled discount replaces it on a ticket. [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the crust card and sale dialog do not overflow and axe reports no serious or… | gap holds | gap: there is no crust card and no canola sale dialog on the Crops desk to open. [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline: field id, stand stage and GDD, seed rate debited, the previous crop's legume status, hive arrangement, soil crust and compaction, weed seedbank, N sufficiency and opening NAV.
- Trigger in the player's words: an early frost or crusted seedbed, no hives, drought or heat at flowering, no harvest by Aug 15, pod shatter, or a damp small-seed bin.
- Immediate damage: stand loss or crust failure, pollination shortfall, infection pressure, or a lot graded on the oilseed profile.
- Delayed degradation under visible bounds: stand and Ky yield loss, shatter and seed drop, self-heating spoilage and grade decay.
- Spread: pressure on neighbouring fields, the hired hive, shared machines and header, bins, specialty-oil buyers and the following rotation crop.
- Persistence across the year boundary: failed stands, seedbank, pathogen pressure, lot condition and debts - and no phantom legume credit.
- Observation: crust or frost risk, drought, a pollination opportunity, shatter risk or a self-heating bin, each with the resolving action.
- Recovery priced once: replant, hive booking, spray, drying and aeration, with residual damage kept and no phantom credit.
- Refusal and valuation: shatter-damaged, damp and off-type lots at 1,050¢/bu through every outlet.
- Settlement: seed, N with no credit, hives, fuel, drying, inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD to 1,100, stand, moisture, N, weeds | partial | partial | no | Stress chips `crop-plan.ts:71-174`; risk strip `crop-plan.ts:201-433`; GDD only as a percent `crop-plan.ts:111-119`; N planner `crop-desk.tsx:1245-1374` |
| Fine-seed card: 5.5 lb/ac and the expected 0.65 stand | partial | partial | no | Seed rate on the crop card `crop-desk.tsx:427-435`; the 0.65 typical stand in `canola.json` is projected nowhere; stand card shows emerged versus target `field-stand-card.tsx:504-538` |
| Crust card: severity, break action, expected recovery band | partial | partial | no | Crust chip `crop-plan.ts:90-96`; stand-card crust row `field-stand-card.tsx:481-499`; the roll pass exists `action-catalog.ts:186-197` but is not linked from the crust row |
| Hive card: bloom date, hives booked, pollination band | partial | partial | no | Pollination chip `crop-plan.ts:266-287` from `observe-alerts.ts:4059-4073`; apiary rows `apiary-desk.tsx:670-705`; required hives unread |
| Rotation-credit card: previous crop and "no legume credit" in plain language | partial | partial | no | One sentence only when the previous crop was soybean `crop-plan.ts:523-527`; the timeline says the credit ledger is not published `crop-desk.tsx:2023-2027` |
| Shatter card: pod condition, wind risk, Jul 25-Aug 15 window | no | no | no | Shatter is a harvest limiter `observe-views.ts:3133`, `observe-views.ts:3188-3192`; the window `observation.ts:4892` is unread for grain |
| Bin page: moisture, self-heating risk, days held | partial | partial | no | Bin strip `crop-plan.ts:963-988`; lot passport `lot-quality.ts:375-541`; the oilseed profile notes rapid self-heating `grain-handling.json:138-157` |
| Sale gate: 1,050¢/bu, grade, shatter and self-heating discounts | partial | yes | yes | Estimate `sale-estimate.ts:35-143`; gate `sale-estimate.ts:188-298`; moisture gate applies to bu lots `sale-estimate.ts:235-277` |
| Warnings: frost on seedlings, crust forming, no hives at bloom, ripe and windy pods, bin heat | partial | partial | partial | Crust chip `crop-plan.ts:90-96`; pollination chip `crop-plan.ts:266-287`; frost suggestion `suggestions.ts:180-198`; no shatter warning |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; no settled stamp |
| History: events with cause and magnitude | partial | no | no | Rotation timeline seasons only `crop-desk.tsx:1917-2031` |
| Year-boundary persistence | partial | partial | no | Prior seasons `crop-plan.ts:1018-1087`; no rotation-interval or legume-credit line |

## Gaps

- The 0.65 expected stand is invisible as "normal": `typical_final_stand_fraction: 0.65` (`canola.json`) is not projected, and the stand card only compares emerged plants with the engine target (`field-stand-card.tsx:504-538`), so a healthy canola field can read as a failure.
- The no-legume-credit lesson is conditional: the only copy appears when the previous crop was soybean (`crop-plan.ts:523-527`), and the nitrogen credits block (`crop-desk.tsx:930-949`) shows "legume 0" as a plain number rather than "no legume credit - canola is not a legume".
- Crust has no resolving action on the row: the roll pass exists (`action-catalog.ts:186-197`) with establishment-bonus copy, but the crust chip and the stand-card row (`field-stand-card.tsx:481-499`) never link to it or show an expected recovery band.
- Pod shatter is computed but unread: the harvest explain block applies `shatterLossFactor` (`observe-views.ts:3133`) and pushes a `shatter-loss` limiter (`observe-views.ts:3188-3192`), while `harvestReadiness` reads only `qualitySplit.moisturePct` (`crop-plan.ts:787-791`).
- No hive bloom deadline: `requiredHivesPerAcre` and `enablingTool` are published (`observe-alerts.ts:4066-4069`) but unread; there is no hive date picker constrained around bloom and no cost preview on the crop page.
- The harvest window has no card: `harvestWindow` is in the crop slice (`observation.ts:4892`) and read only for produce (`crop-desk.tsx:296-353`).
- Small-seed storage is thin: the bin strip shows moisture, holding and heat (`crop-plan.ts:963-988`), but the oilseed-specific 8-10% safe band and "self-heats rapidly" note (`grain-handling.json:138-157`) are not on the bin card.
- No canola-specific glossary entries for crusting, shatter or self-heating; the glossary covers stand, emergence, harvest window, mycotoxin and moisture only (`glossary.ts:19-1002`).
- The seed is a generic bounded input (`action-inputs.ts:35-45`); the expected stand is not recomputed as the rate changes despite the prompt's control spec.

## Proposed UX

- **Entry:** Crops desk -> Canola group -> field card -> active-field panel.
- **Fine-seed card:** "Seed 5.5 lb/ac · expected stand 0.65 (normal for canola) · shallow planting" with the seed stepper, the stock left and the cost; the expected stand updates as the rate moves and is labelled an estimate.
- **Crust card:** severity band, the break action with its implement picker, and "expected recovery: 40-70% of the lost stand" as an estimate; after the pass, the receipt shows the recovered stand before the next action.
- **Hive card:** bloom date, hives booked against hives required, the pollination band, the cost, and a conflict line when a spray is planned inside bloom.
- **Rotation-credit card (always on):** "Previous crop: Soybean · No legume credit - canola is not a legume" with one plain sentence of why, and the N plan showing the full requirement rather than a zero credit.
- **Shatter card:** pod condition, wind risk, the Jul 25-Aug 15 window with days left, and a "harvest now" action that trades higher moisture against shatter.
- **Bin page:** moisture against the 8-10% oilseed band, self-heating risk with its source moisture, days held, and Aerate.
- **Primary flow:** plant with the stand estimate -> crust row -> break the crust -> book hives -> harvest in the window -> dry a damp lot -> sale gate itemises shatter and heating discounts.
- **Empty state:** "No canola yet. Plant the tiny-seeded oilseed from the Crops desk; it needs a fine seedbed."

## Data and server needs

- Project `typical_final_stand_fraction` and the expected stand range for the crop into the crop slice so the card can say "normal" (`observation.ts:4873-4945`).
- Link the crust observation to the roll action and publish an expected recovery band from the engine (`field-stand-card.tsx:481-499` reads only the loss today).
- Carry the shatter limiter and harvest window into the field harvest projection (`observe-views.ts:3188-3192`, `observation.ts:4892`).
- Read `requiredHivesPerAcre` and the enabling tool (`observe-alerts.ts:4066-4069`), and publish a bloom date and hive-booking cost.
- Publish the previous crop's legume status and an explicit "no credit" reason in the rotation or N advisory projection (`crop-plan.ts:491-532`).
- Publish the oilseed safe-storage band and holding profile on the bin rows (`crop-plan.ts:963-988`).
- Add a seed-rate-to-stand preview to the plant action schema.

## Accessibility

- Keyboard path: Crops desk -> canola field -> action -> confirm.
- Crust, pollination and self-heating are icon plus text, never colour alone.
- Numbers in lb/ac of seed, bu/ac, %, ¢/bu and bu, tabular; the tiny seed rate is always shown in lb, not implied.
- Reduced motion freezes the emergence animation; sound is opt-in.
- The seed stepper and hive date controls are 44 px targets; the accessible name states the unit ("Seed rate, pounds per acre").
- At 360 px the fine-seed card, crust card and bin page fit without horizontal overflow; axe is serious/critical clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** small seed needs a fine seedbed; canola is an oilseed, not a legume; hives improve set.
- **Likely misconception:** "following soybeans gives canola the nitrogen credit." The rotation card must say no in plain words, with the reason.
- **First success:** an even emergence from a fine seedbed despite the low 0.65 stand.
- **Teaching order:** fine seedbed -> crust -> hives -> shatter -> small-seed storage -> specialty sale -> rotation interval.
- **Safe practice:** Practice mode with a legume predecessor and a crust event, so both lessons can be seen without a real loss.

## Usability risks

- **A legume credit is assumed from the rotation** - prevention: the credit card reads "none" for canola and names the predecessor; recovery: the N plan shows the full requirement.
- **The 0.65 stand is read as a failure** - prevention: the card labels it the expected stand, not a loss; recovery: the comparison with other crops explains it.
- **The 0.65 stand is read as a missing value** - prevention: the card says "expected stand 0.65" with the crop's normal range; recovery: the field header shows the measured stand beside it.
- **Shatter is invisible until the lot shrinks** - prevention: the pod card shows shatter risk before harvest; recovery: the ticket itemises the loss.
- **Self-heating is discovered at sale** - prevention: the bin page shows heat risk and the airflow action; recovery: dry and keep the discount visible.
- **The no-credit row is read as a zero credit** - prevention: the rotation card reads "no legume credit - canola is not a legume", not a silent 0; recovery: the N plan shows the full requirement.

## Emotional experience and pacing

- **Before:** precision anxiety - everything about this crop is small and exact.
- **During:** careful emergence checks, then bloom and pod watch.
- **After:** relief at a clean lot, or a wince at the shatter discount.
- **Peak and ending:** the peak is a perfect emergence from tiny seed; the ending is the oilseed ticket. Remove fiddliness without removing precision.

## Juice and feedback moments

- **Fine seed pours** (level 1): the seed counter ticks down 5.5 lb/ac; reduced motion: final number; sound: none.
- **Hives at bloom** (level 2): a hive marker settles at the edge and the pollination band lifts; reduced motion: static marker; sound: soft buzz, opt-in.
- **Shatter warning** (level 2): pods flicker once and the card turns amber with the harvest action; reduced motion: static amber card; sound: one dry rattle, opt-in.

## Open questions

- How can the "no legume credit" rule be taught without a lecture?
- Should crust-breaking be a distinct tool or a replant variant?
- Is the tiny seed rate better understood through the seed tile or through the planting animation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The 5.5 lb/ac seed rate and 0.65 expected stand are shown, not replaced by row-crop defaults.
- [ ] A legume predecessor grants no N credit or rotation bonus, and the card says so.
- [ ] Hives show a boost and a bloom deadline.
- [ ] Crusting and pod shatter are visible before they become a sale discount.
- [ ] A damp lot shows self-heating risk before the sale.
- [ ] The seed field is bounded to stock, defaults to 5.5 lb/ac and labels pounds, not an implied row-crop rate.
- [ ] The rotation row states "no legume credit" with its reason in text, never a silent zero.
- [ ] The crust-break receipt shows the recovered stand before the next action.
- [ ] Shatter and self-heating estimates are labelled as estimates and replaced by settled discounts on the ticket.
- [ ] At 360 px the crust card and sale dialog do not overflow and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- The seed rate, stand fraction, oilseed profile and rotation interval are catalog truth.
- Pollination sensitivity, crusting and storage-heating models are engine calibration.
- The legume-credit predicate, grade discounts and settlement are engine truth; the UI displays them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
