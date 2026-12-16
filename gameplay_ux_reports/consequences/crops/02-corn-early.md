# Corn (early hybrid) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/02-corn-early.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk does publish a per-crop variety table with maturity offset, yield potential, disease resistance and seed-cost premium, plus field stress chips, harvest moisture and a labelled sale estimate, but there is no hybrid chooser, no frost-escape meter, no ceiling or harvest window on the crop card, no identity-preserved sale surface, and the plant form's variety is a free-text field.

## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/02-corn-early.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 222 s · Guided Farm, slot 2

| Test | Outcome | Evidence |
|---|---|---|
| Guided Farm reads as plain language | verified | criterion passed end to end |
| Expensive action previews before confirm | verified | criterion passed end to end |
| Turn result visible in the journal | verified | criterion passed end to end |
| Hybrid chooser shows ceiling, disease rating, seed premium | UNEXPECTED FAIL | welcome dialog never appeared after Start farming; a rerun reached the chooser assertions, so this is a startup flake |
| Frost-escape meter shows when the advantage is spent | gap holds | `text /frost escape/i` never renders; the desk does show 'Corn (early hybrid)' and '1250d' |
| Chill or disease event names cause and remaining action | gap holds | `text /chill event/i` not found; only the empty 'Loss explanations' surface renders |
| IP refusal consumes the same identity truth | gap holds | `text /identity gate/i` not found; 'Harvest readiness' renders |
| Seed premium and lower ceiling survive the year boundary | gap holds | `text /year boundary/i` not found; 'Rotation timeline' renders |
| Chooser shows GDD, ceiling, rating, price, window | gap holds | both variety rows render; `region /hybrid chooser/i` not found |
| Plant preview shows escape left, date bounded | gap holds | Target F-001, the Crop combobox and 'Whole number · 0 or more' render; no `/escape/i` text and no plant-date control in the dialog |
| IP sale preview shows IP and spot price, identity gates | gap holds | `text /IP price/i` not found; 'Harvest readiness' renders |
| 360 px: no overflow, 44 px targets | gap holds | no horizontal overflow, but 77 visible buttons measure 26-28 px |
| Axe clean with hybrid chooser and sale dialogs | gap holds | axe is clean on the plant dialog; there is no hybrid or sale dialog to open |

- **New truth** - the 360 px audit finds 77 visible targets under 44 px, some as short as 26 px, so the shortfall is broader than the 28 px `size="sm"` buttons named in the Accessibility section.
- **New truth** - the variety table already prints both hybrids' disease ratings (55% / 45%) and signed seed deltas (-4% / +6%) side by side, so the missing part of the chooser is the ceiling, GDD and window, not the comparison itself.

## What the prompt asks for

- Baseline: hybrid identity (95RM), 1,250 GDD, the Sep 5-Oct 15 harvest window, the 195 bu/ac ceiling, the 55% disease rating, the seed premium paid, and the field's frost-pocket exposure.
- Trigger: planted after May 5 so the escape is spent, a chill or frost before VT, an unmanaged disease event, no harvest by Oct 15, or a damp bin.
- Immediate damage: stand loss or chill stunt, rising infection pressure, compaction, or a lot that inherits corn's moisture profile.
- Delayed degradation: earlier-window yield loss, frost and crusting, heat and drought, the 55% disease loss, shatter and lodging, night spoilage - under visible bounds.
- Spread: pressure reaching the neighbouring full-season corn, the shared combine, the bin and the IP corn buyer.
- Persistence: stand failure, seedbank, pathogen pressure, a wet lot and the seed premium survive the year boundary.
- Observation: the lost frost escape, chill risk, disease pressure, drydown forecast or wet bin, with the action that still helps.
- Recovery: replant, spray, drying and aeration priced once, with the lower ceiling and residual damage kept visible.
- Refusal and valuation: the lot at 460¢/bu through every outlet, including the IP buyer, with sample-grade and off-type refusals.
- Settlement: seed premium, inputs, fuel, drying, inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hybrid identity: 95RM, GDD, window, ceiling, disease rating, premium | partial | partial | no | Variety table `crop-desk.tsx:1078-1180` from `varietyCatalog` `input-plan.ts:946-990`; crop card shows maturity, seed rate, stand life only `crop-desk.tsx:384-458` |
| Frost-escape countdown from the plant date | no | no | no | `plantingWindows` only in the season wizard `season-plan.ts:106-126`; late tiers only counted `farm-desk.tsx:96-112` |
| Hybrid chooser: two comparison cards, field values read-only | no | partial | no | Variety is a free-text optional input `action-fields.ts:521-524`; no picker or comparison |
| Disease card: 55% rating, current pressure, spray window | partial | partial | no | Pest pressure chip with threshold `crop-plan.ts:205-241`; resistance chip `crop-plan.ts:243-264`; no hybrid rating join |
| Field header: stage, GDD, stand, disease, moisture, Oct 15 deadline | partial | partial | no | Stress chips `crop-plan.ts:71-174`; stand card `field-stand-card.tsx:438`; no harvest deadline |
| Grain bin page: moisture, heat, mycotoxin, days held | partial | partial | no | Bins strip `crop-plan.ts:963-988`; Storage desk `storage-desk.tsx:252-312` |
| IP sale gate: 460¢/bu, eligibility, identity checks, refusals | no | no | no | No identity-preserved surface in the frontend; the engine side is `specialty-contracts.ts:220-360` |
| Replant with full cost preview | partial | yes | no | Replant is a plant-family action; the stand card recommends it `field-stand-card.tsx:297-440` |
| Warnings name the cause and the remaining action | partial | partial | partial | Loss explanations `crop-plan.ts:928-952`; journal delta counts only `feedback.ts:13-21` |
| Estimates labelled, settled values stamped | partial | partial | no | Moisture estimate label `crop-desk.tsx:2083-2092`; sale note `grain-sale-wizard.tsx:152-155` |
| Missing is not zero | partial | partial | no | Unscouted field shows no pest chip rather than "not observed" `crop-plan.ts:205-241` |
| Year-boundary persistence visible | partial | partial | no | Prior seasons `crop-plan.ts:1018-1087`; no seed-premium or pathogen carry line |

## Gaps

- The early hybrid is two engine objects that no surface joins: the `corn_early_95rm` variety belongs to crop `corn` with -8 maturity, 96% yield, 55% disease and -4% seed cost (`varieties.json:5-14`), while the 1,250 GDD, 195 bu/ac ceiling and Sep 5-Oct 15 window belong to the separate `corn_early` crop (`corn_early.json:2-52`). The prompt mixes them, and so would a student.
- The prompt calls the -4% line a "seed premium" and says the hybrid costs more per bag; the catalog value is -4% (`varieties.json:11`), a discount. The UI must print the sign and the word "discount" or "premium" from the sign, never assume.
- The hybrid chooser does not exist: the plant form's `variety` is an optional text input with a hint (`action-fields.ts:521-524`), and the variety table is read-only (`crop-desk.tsx:1078-1180`).
- The varieties table itself states that variety performance is not published because seed and harvest lots carry no crop or variety binding (`crop-desk.tsx:1176-1180`), so the premium paid can never be traced to a lot.
- The season wizard's planting window, optimum and soil-temp gauge render only when the field already carries the crop (`crop-season-wizard.tsx:40-52`, `season-plan.ts:106-126`); at plant time the field is bare, so the one card that could show the window shows nothing.
- No frost-escape meter exists; `lateTiers` with `lossPerDay` and `replantTool` (`observe.ts:2092-2100`) are only counted as a tier number (`farm-desk.tsx:96-112`).
- The 195 ceiling, 1,250 GDD and the harvest window are on no player surface: the crop card shows seed rate, maturity days and stand life only (`crop-desk.tsx:384-458`).
- The 55% disease rating is a catalog cell in a table (`crop-desk.tsx:1155-1163`), not a pressure band the field can cross.
- There is no identity-preserved sale or refusal surface; `specialty-contracts.ts` is engine-only and the lot wizard's gate has no IP row (`sale-estimate.ts:188-298`).
- An unscouted field shows no pest chip at all, so silence reads as healthy (`crop-plan.ts:205-241`).

## Proposed UX

- **Entry:** Crops desk -> Plant (or the season wizard) -> the hybrid step; the field page keeps a "Hybrid" chip that reopens the comparison.
- **Hybrid chooser:** two cards side by side, each with the same six rows - GDD, yield ceiling, disease rating, seed price delta, harvest window, frost escape at today's date - and a "this one" button. Early is badged "shorter season, lower ceiling, weaker disease rating"; full is badged "longer season, higher ceiling". The values are engine/catalog and read-only after the choice.
- **Field page hybrid chip:** hybrid name, GDD target, ceiling labelled a cap, disease rating, premium paid with its sign, and the harvest-window edge.
- **Frost-escape meter:** days of escape left, computed from the plant date against the early optimum, with the edge date named; it turns amber and says "escape spent" in words before the plant commits.
- **Disease card:** the 55% rating beside current pressure on one band, with the labelled spray window and the resistance note.
- **IP sale card:** on a lot bound to a contract, the identity gates (variety, non-GMO declaration, sample grade, off-type) each with passed or failed, the IP price against spot, and the refusal reason with the next valid outlet.
- **Primary flow:** chooser compares the two hybrids at today's date -> choose early -> the escape meter shows 12 days -> plant -> a chill at V5 posts a journal line with the stand loss -> the disease card crosses the rating -> spray -> harvest inside the window -> an IP lot settles with the premium and deductions on one ticket.
- **Empty state:** "No early-hybrid field yet. Pick the 95RM seed at the Crops desk; it costs less per bag and yields less."

## Data and server needs

- Publish the planted hybrid identity and its GDD target, ceiling, disease rating and seed premium on the field or stand block (`observe.ts:1095-1106`) so the field page can show read-only values.
- Publish the frost date estimate and the escape days from the engine's calibration, rather than a client date subtraction.
- Bind seed lots and harvest lots to a variety (the frontend table says this binding is missing, `crop-desk.tsx:1176-1180`).
- Add an identity-preserved contract offer and gate result from `specialty-contracts.ts:228-360` into the contract book and the sale gate.
- Carry the hybrid's pathogen carry-over into the next year's field history (`crop-plan.ts:1018-1087` reads seasons only).

## Accessibility

- Keyboard path: Crops desk -> hybrid chooser -> field -> action -> confirm; the two cards are radio-like buttons with `aria-pressed` and one tab stop each.
- Each card's accessible name includes its GDD, ceiling and rating, matching the visible text (`crop-desk.tsx` variety rows as the seed pattern).
- The escape meter carries days as text, not only an amber bar; the rating is icon plus text.
- Numbers in bu/ac, GDD, %, ¢/bu and dollars, tabular; estimates differ from settled values by label and style.
- Reduced motion stops the escape countdown animation; sound is opt-in.
- At 360 px the two cards stack while keeping their comparison labels; Plant and Sell are 44 px targets.
- Axe clean on the chooser with the hybrid dialog open and no serious/critical violations in the sale dialog.

## Player mental model and learnability

- **Prerequisites:** a shorter-season crop escapes frost but yields less; a lower ceiling and weaker disease rating are real trade-offs.
- **Likely misconception:** "early hybrid means planting date is optional." The escape meter must show that a late planting gives the advantage away.
- **First success:** harvesting before the first frost while full-season corn is still green.
- **Teaching order:** hybrid choice -> plant date and escape -> chill and frost -> disease -> harvest window -> IP sale -> year-boundary pressure.
- **Safe practice:** practice mode with both hybrids side by side under the same weather seed.

## Usability risks

- **The hybrid is treated as strictly better than corn** - prevention: the chooser shows the lower ceiling, the 55% rating and the price delta; recovery: the comparison stays reachable from the field page.
- **The escape is spent without a warning** - prevention: the meter turns amber and says "escape spent" before the plant commits; recovery: replant full-season with the cost shown.
- **The 195 ceiling is read as a forecast** - prevention: label it a cap, not an estimate; recovery: the settled harvest replaces it.
- **Trust risk: the seed premium is assumed to be a markup** - prevention: print the sign and derive the word from it; recovery: the receipt shows the actual seed charge.
- **An IP refusal looks arbitrary** - prevention: the sale gate lists the identity gates and the release action; recovery: the lot history shows the failed gate.
- **A chill at V5 is missed** - prevention: a field-level chill chip names the stage and the stand loss; recovery: scout and replant.

## Emotional experience and pacing

- **Before:** a gambler's confidence - the premium should pay for itself.
- **During:** attention to the escape meter and the disease card.
- **After:** either vindication or the specific ache of a bet that did not pay.
- **Peak and ending:** the peak is the frost that spares the hybrid while it takes the neighbour's corn; the ending is the year-boundary pathogen review. Remove smugness, keep the lesson.

## Juice and feedback moments

- **Escape meter closes** (level 2): the meter slides to amber with the days counting down; reduced motion: static amber meter; sound: none.
- **Frost passes over** (level 3): the field card shows the neighbour frosted and the hybrid standing; reduced motion: static comparison; sound: soft wind, opt-in.
- **IP lot settles** (level 3): the ticket shows the premium and the deductions separately; reduced motion: final ticket; sound: one clean chime, opt-in.
- **Disease crosses the rating** (level 2): a calm card with the rating, the pressure and the spray action; reduced motion: static card; sound: one low note.

## Open questions

- Should the hybrid comparison be a permanent card or only a planting-time dialog?
- How harsh should the 55% disease rating feel before students stop choosing the hybrid?
- Does the IP premium teach identity preservation better than the refusal does, given no lot is bound to a variety yet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The hybrid chooser shows the 195 bu/ac ceiling, the 55% disease rating and the seed price delta (with its sign) beside full-season corn.
- [ ] The frost-escape meter shows when the hybrid's advantage is spent, in words.
- [ ] A chill or disease event names the cause and the remaining action.
- [ ] An IP refusal consumes the same identity truth at every outlet.
- [ ] The seed premium and the lower ceiling survive the year boundary.
- [ ] The chooser shows GDD, ceiling, disease rating, seed price and harvest window for both hybrids, and the field values are read-only after the choice.
- [ ] The plant preview shows the escape left (or "escape spent") before commit, and the date is bounded to the window.
- [ ] The IP sale preview shows the IP and spot price and the identity gates; a refusal receipt names the failed gate.
- [ ] The chooser at 360 px has no horizontal overflow and 44 px targets.
- [ ] Axe reports no serious/critical violations with the hybrid chooser and the sale dialogs open.

## Core dependencies (out of scope)

- The hybrid's GDD, disease rating, ceiling and alias targets are catalog and engine truth; the UI displays them.
- The calibrated planting window and frost model are engine calibration.
- IP settlement and contract fallback are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
