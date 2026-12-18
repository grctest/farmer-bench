# Curing line - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/processing-05-curing-line.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the curing-and-smoking profile is published end to end ($68,000, 90 kg/day, 72%, 90-day shelf, $30/kg at `value-added-processing.ts:129-152`) and the Processing desk now carries a real line card with a capacity gauge, oldest-batch age, days to expiry, next action, a 20/5-day aging clock and a read-only sale panel (`processing-desk.tsx:297-397`), while the Shop processing tab lists every line profile with a build button (`shop-dialog.tsx:598-656`). Since the previous report the labour/energy coefficients reached the wire (`protocol.ts:3068-3069`; `observe-alerts.ts:2445-2446`), the curing expiry got its own Night notice (`value-added-processing.ts:1279-1292`), and `ALREADY_GRADED` and `EXPIRED_PRODUCT` got player copy (`language.ts:402`, `580-581`). What has not moved: the batch picker still leads with the lot id and is unsorted (`processing-batch-wizard.tsx:206-234`), the 72% loss still has no premium delta against a commodity lot (`processing-plan.ts:377-400`), the typed quantity still does not limit the batch because `process_value_added_batch` has no quantity argument (`registry/value-added-processing.ts:117-138`; `value-added-processing.ts:971`), the preview shows no cost split and no shelf date (`processing-plan.ts:589-608`), the cured grade is still the line's `cured` rather than the raw lot's quality (`value-added-processing.ts:1120-1125`), and Guided Farm still has no curing suggestion, tutorial beat or quality-floor duty (`suggestions.ts:103-461`; `tutorial.ts:104-174`; `automation-plan.ts`).

## What the prompt asks for

- Make curing feel deliberate: 90 kg/day, 72% yield, 90-day shelf, $30/kg premium, $68,000 capital with an honest payback caution.
- Let the player inspect quality development, not only kilograms; encourage choosing curing for the right raw lots.
- Batch dialog: lot picker with crop, kg, quality and age (no lot ids), sorted by quality; whole-kg field with a slider bounded by the lot and today's remaining 90 kg; unit chip; default at max; $30/kg read-only.
- Preview kg in, 72% kg out, shelf date, estimated gross and the premium delta against a commodity lot, with the gross labelled "estimate".
- Line card: capacity, batches, stock age, days to expiry, next action; empty state "No suitable raw lots - curing rewards quality".
- Aging amber at 20 days, red at 5, kg at risk; spoilage reported with kg and value, never silent.
- In-dialog receipt with kg cured, shelf date and quality carried, "Start another" / "Done"; the sale receipt reconciles estimate with settled $30/kg proceeds.
- Guided hooks: "Build curing line" chore, Inbox "Curing batch ready" / "Stock nearing expiry", suggestion "This premium lot suits curing".
- Optional duty "Run a curing batch when a premium lot is available" with a quality floor and preview; no auto-sell.
- Failures specific and recoverable: no cash, line cap, no raw lot, over capacity, stale, lien-blocked, duplicate, no price field.
- Later: compare curing with freezing on the same raw lot; share the six-line cap.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: $68,000, 90 kg/day, 72%, 90 d, $30/kg | yes | yes | no | `shop-dialog.tsx:598-635`; profile `value-added-processing.ts:129-152` |
| Payback caution specific to the slow line | partial | partial | no | gross-only payback `shop-dialog.tsx:599-607`, caveated "before labour, energy and grade" `630-635`; no net payback band |
| Build confirm: capital, placement, payback caution | partial | partial | no | generic form `action-fields.ts:741-743`; cash line and build button `shop-dialog.tsx:636-653` |
| Line card: capacity gauge used/total | yes | yes | no | `processing-desk.tsx:318-351` |
| Batches, oldest age, days to expiry, next action | partial | partial | no | `processing-desk.tsx:328-333`, `352-371` (oldest batch only) |
| Lot picker shows crop, kg, quality, age, no ids | partial | partial | no | `processing-batch-wizard.tsx:206-234`: id leads `214`, then product, grade, kg, days held, value |
| Picker sorts by quality, tags "suits curing" | no | no | no | `processing-batch-wizard.tsx:57-60`, `205-235`: context order, no tag, incompatible lots filtered out |
| kg whole-number field + slider, bounded by lot and 90 kg/day, default max | partial | partial | no | bound/default `processing-batch-wizard.tsx:75-82`, `129-137`; number input `326-335` is `step="any"`, no slider |
| Quantity actually limits the batch | no | no | no | engine consumes `min(lot, remaining)` `value-added-processing.ts:971`; registry declares no quantity `registry/value-added-processing.ts:117-138`; confirm drops it `processing-batch-wizard.tsx:148-153` |
| Preview 500 kg -> 360 kg, shelf, est. gross | partial | partial | no | `processing-plan.ts:559-603`; `processing-batch-wizard.tsx:240-285`; shelf shown as days `595`, no date |
| Premium delta against a commodity lot | no | no | no | `compareStrip` compares processing lines only `processing-plan.ts:377-400` |
| Quality carried into the cured lot | no | no | no | output grade is `profile.grade` unless the source is a flower `value-added-processing.ts:1120-1125` |
| Quality read-only, never typed | yes | yes | no | lot grade shown `processing-batch-wizard.tsx:216-218`; grade/price args ignored `registry/value-added-processing.ts:159-164` |
| $30/kg read-only sale panel | yes | yes | no | `processing-desk.tsx:237-246`; no price field anywhere |
| Aging amber 20 / red 5 with kg at risk | yes | yes | partial | thresholds `processing-plan.ts:226-238`, `246-294`; clock `processing-desk.tsx:159-196`, `366-368` |
| Spoilage reported with kg and value | partial | partial | partial | salvage in sale panel `processing-desk.tsx:247-252`; spoiled count `359-365`; notices `value-added-processing.ts:1293-1303` carry no kg/value |
| In-dialog receipt | partial | partial | no | action-dialog receipt `action-dialog.tsx:1043-1132`; receipt lines keep only settlement-shaped keys `settlement-preview.ts:37-50`, `63-65` |
| Empty state "curing rewards quality" | no | no | n/a | generic `processing-desk.tsx:762-771`; wizard `processing-batch-wizard.tsx:198-203` |
| Inbox "Curing batch ready" / "Stock nearing expiry" | partial | n/a | n/a | cure-specific deadline notice `value-added-processing.ts:1279-1292`; expired notice `1295-1303`; no batch-ready notice |
| Suggestion "This premium lot suits curing" | no | n/a | n/a | `suggestions.ts:103-461` has no processing branch |
| Compare curing with freezing on one lot | no | no | no | `compareStrip` filters by input `processing-plan.ts:377-400`; freezing accepts produce only `value-added-processing.ts:106-127`, curing accepts meat `129-152` |
| Quality-floor duty with preview | no | no | no | `automation-plan.ts` (733 lines) has no processing duty |
| NAV counts line and stock once, visibly | partial | partial | partial | generic NAV buckets `finance-plan.ts:399-431`; no processing line or stock row in any desk |

Legend: **yes** = the surface exposes the requirement with real state end to end; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The picker rewards volume, not craft: rows keep context order, the id leads the row, and there is no quality sort or "suits curing" tag (`processing-batch-wizard.tsx:206-234`), so the prompt's central choice - which lot deserves the slow line - is left to guesswork.
- The 72% loss is shown as a kg figure but never as a trade: no premium delta against a commodity lot, no margin preview (`processing-plan.ts:377-400`, `589-608`).
- The payback on the Shop card is gross-only. At full capacity curing grosses $1,944/day but costs $981/day in labour and energy (90 kg x (22 min x 25 c + 540 c); `value-added-processing.ts:133-134`, `398`, `1019-1028`), so the honest payback is ~71 days, not the ~35 the card implies (`shop-dialog.tsx:599-607`); no line card keeps cumulative margin beside capital.
- Quality is not carried: the finished meat lot's grade is always `cured` (`value-added-processing.ts:1120-1125`), so any UI sentence promising quality development would be false.
- (partially fixed) The batch dialog still has no curing-specific receipt. The action dialog now has a receipt stage with "Do another" (`action-dialog.tsx:1043-1132`), but its lines come from `receiptLinesFromDetails`, which keeps only cents/quantity/premium-shaped keys (`settlement-preview.ts:37-50`, `63-65`), so kg cured, shelf date and quality never appear together.
- (partially fixed) Spoilage is now announced with a curing-specific deadline notice (`value-added-processing.ts:1279-1292`) and an expired-batch notice (`1295-1303`), but neither carries the kg or value lost, and the amber band starts at 20 days (`processing-plan.ts:233`) while the Inbox notice only fires at 7 (`value-added-processing.ts:299`).
- An unavailable lot does not explain itself; the picker filters to accepted lots (`processing-batch-wizard.tsx:57-60`), so a lost lot looks like it vanished.
- Guided Farm never mentions curing: no suggestion branch, no tutorial objective (`suggestions.ts:103-461`; `tutorial.ts:104-174`), no curing glossary entry.
- (partially fixed) Failure text: `EXPIRED_PRODUCT` and `ALREADY_GRADED` now have copy (`language.ts:402`, `580-581`), but `CAPACITY_EXCEEDED` still reads as owner-hours (`language.ts:167-168`) and `RECORD_CAP_EXCEEDED` is the generic record-limit sentence (`language.ts:61`).
- The optional quality-floor duty exists only as an engine duty id; `automation-plan.ts` exposes no processing duty.
- (new) Trust: the quantity step previews from the typed kg (`processing-batch-wizard.tsx:89-95`, `319-343`), but the engine consumes `min(lot, remaining capacity)` whatever was typed (`value-added-processing.ts:971`) and the confirm drops the quantity for this tool (`processing-batch-wizard.tsx:148-153`). A player who types 10 kg sees a 10 kg estimate and gets a full-capacity run.
- (new) The prompt's "500 kg -> 360 kg" example cannot occur in one batch: 500 kg is capped at the remaining 90 kg/day (`processing-plan.ts:571-584`), so the preview reads 90 -> 64.8 kg. A test naming 500 -> 360 would encode the un-capped math.
- (new) The line card promises `N spoiled batches - salvage value is shown before the sale` (`processing-desk.tsx:359-365`), but `oldest` excludes spoiled batches (`310-317`) and the sale panel reads only that batch's output lot (`387-394`), so a spoiled lot's salvage cannot appear on this card.
- (new) The prompt's **Hold** verb has no player action: the only lot gate control is `Release the lien` in the sale panel (`processing-desk.tsx:228-280`); inventory simply ages.
- (corrected) The previous report called the curing-vs-freezing comparison "partial" because a compare strip exists (`processing-desk.tsx:786-806`); `compareStrip` filters by `lineAccepts` (`processing-plan.ts:377-400`) and the two lines' input gates are disjoint (`value-added-processing.ts:106-152`), so the same raw lot can never appear on both.

## Proposed UX

- **Line card as a craft card**: `Today 0 / 90 kg`, `2 batches · 36 kg in stock · oldest 61 d · 29 d to shelf`, `At full capacity: $1,944 gross - $981 cost = $963 net`, and the verbs **Run a batch**, **Sell**, **Hold**, **Inspect**, plus a quiet `Slow line, premium price - feed it the best lot.`
- **Build decision sheet**: capital and what it buys (90 kg/day, 72 kg per 100 kg, 90-day shelf, $30/kg), `At full capacity: ~$1,944/day gross, ~$981/day cost, ~$963/day net`, `Payback ~71 days at full capacity` (estimate), and `The slow line earns its space only when the lot is premium.` beside a **Not enough cash** state that names the shortfall.
- **Batch dialog, quality-first**: step 1 the raw lot as a sorted table (`pork · 500 kg · prime · 12 d old`) with a `Suits curing` tag on high-quality rows and unavailable rows kept with a reason; step 2 `Batch size, kg` as one labelled slider + number group capped at the lesser of the lot and today's 90 kg, defaulted to that maximum; step 3 review `90 kg -> 64.8 kg cured`, 90-day shelf with a date, `Labour $495.00 + energy $486.00 = cost $981.00` (estimate, from the published coefficients), `Est. gross at $30/kg: $1,944.00`, `Premium over a commodity lot: +$X` (estimate), `Quality carried: not modelled yet - the cured grade is set by the line`.
- **In-dialog receipt**: `64.8 kg cured meat`, source lot and remaining kg, shelf date, cost, `Quality: line-set grade`, `Start another` / `Done`; the sale receipt reconciles the estimated gross with the settled $30/kg proceeds.
- **Aging panel**: `61 of 90 days used`, amber at 20, red at 5, `29 days left - 36 kg at risk ($1,080 at register)`, and a **Sell now** primary when red.
- **Empty state that teaches the strategy**: `No suitable raw lots - curing rewards quality. A premium carcass turns $30/kg; a bulk lot just fills the shelf.`
- **Guided hooks**: suggestion `This premium pork lot suits curing better than freezing - see the comparison?`, Inbox card `Curing batch ready - 64.8 kg at $30/kg`, and a tutorial beat after the first slaughter: build -> premium batch -> sell.
- **Primary flow**: Shop -> Processing -> decision sheet -> confirm -> line card -> Run a batch -> quality-sorted lot -> amount -> review with premium delta -> confirm -> receipt -> aging clock -> Sell -> ticket.
- **AI cockpit** gets a curing trace row: lot quality in, kg out, cost split, shelf deadline and the register price, so a premium decision is reviewable.

## Data and server needs

- Project the raw lot's quality score or grade band and a comparable commodity price so the premium delta can be computed honestly; `StorageLotView` has `grade`/`flowerGrade` but no quality score (`protocol.ts:1550-1592`).
- The labour/energy coefficients are now published (`protocol.ts:3058-3070`; `observe-alerts.ts:2435-2447`), so the client can show the cost split without a server change; packaging is a flat 3 cents/kg in the engine (`value-added-processing.ts:295`).
- Decide and publish whether quality affects cured output grade; today `profile.grade` overwrites it for non-flower lots (`value-added-processing.ts:1120-1125`).
- Project per-line stock kg, oldest age, kg at risk and a NAV contribution; `ValueAddedDeskView` carries none of them (`protocol.ts:3073-3084`).
- Add curing-specific language entries for capacity (`language.ts:167-168`) and the line cap (`language.ts:61`).
- Give `process_value_added_batch` an optional quantity argument (or remove the quantity field) so the preview and the engine agree (`registry/value-added-processing.ts:117-138`).
- Add a quality-floor duty to `automation-plan.ts` if the optional duty is to become player-visible.

## Accessibility

- Keyboard path: Shop -> Processing -> build -> line card -> batch dialog -> sale. The wizard's controls follow DOM order line -> lot -> quantity -> review, but neither `ChoreWizard` nor `ActionWizard` has an Escape handler or focus return (`chore-wizard.tsx:25-76`; `game-flows.tsx:262-276`), so the prompt's "Escape closes with focus returned to the line card's Process button" is unmet. The action dialog is the only surface with a focus trap and Escape handling (`action-dialog.tsx:166`, `262-271`).
- The kg input's accessible name is "Batch quantity" (`processing-batch-wizard.tsx:331`), not "Batch size, kg"; there is no slider, and `step="any"` allows fractions (`326-335`).
- Lot rows are buttons with `aria-pressed` (`processing-batch-wizard.tsx:206-232`), but their names begin with the lot id (`214`).
- Units are written everywhere: kg, kg/day, $/kg, $, days (`processing-desk.tsx:339-341`, `352-357`; `processing-plan.ts:590-603`); figures use `tabular-nums`.
- Aging and quality bands are text plus gauge, never colour alone (`processing-desk.tsx:159-196`).
- 44 px targets are not met: the desk's buttons use `size="sm"` (h-7 = 28 px; `button.tsx:25`; e.g. `processing-desk.tsx:262-266`, `664-675`, `753-755`) and the wizard's lot rows use `py-1` (`processing-batch-wizard.tsx:212`).
- 360 px overflow and axe-clean could not be verified statically; no layout or axe test for this dialog was found, and the preview test only covers capping math (`processing-plan.test.ts:135-152`).

## Player mental model and learnability

- **Prerequisites:** the student can read a raw lot (crop, kg, quality, age) and understands that processing turns one lot into another.
- **Likely misconception:** more kilograms in means more money out. The line keeps only 72%, so 500 kg becomes 360 kg; the review must show in/out kg beside the premium value.
- **First success:** run one premium raw lot through the curing line and sell the cured lot at $30/kg with the gross on the ticket.
- **Teaching order:** what quality means, the 72% yield, the 90-day shelf, the premium price, then spoilage timing and the comparison with freezing.
- **Safe practice:** the first raw lot can be small, the review previews output before commit, and the aging clock plus the salvage receipt make a spoiled first batch visible - the 60% Night write-down happens at expiry whether or not the player sells (`value-added-processing.ts:294`, `1196-1305`).

## Usability risks

- **Feeding the line a bulk lot** - prevention: the picker sorts by quality and tags premium lots; recovery: cancel before commit and show the gross the premium lot would have earned.
- **Missing the 90-day shelf** - prevention: days-to-expiry on every batch, amber at 20 and red at 5; recovery: a salvage sale that reports kg and value lost, never a silent disappearance.
- **Expecting the $68,000 line to pay back fast** - prevention: the decision sheet shows net payback and the line card keeps cumulative margin beside capital; recovery: the comparison with freezing on the same lot.
- **Trusting the estimated gross as final** - prevention: `Est. gross` is labelled estimate; recovery: the sale ticket reconciles estimate and actual.
- **A low-quality lot looking identical to a premium one** - prevention: quality per row, a `suits curing` tag, and an unavailable row that states why ("no capacity today", "still aging") instead of vanishing; recovery: the row links to the lot inspector.
- **An unknown grade or shelf date reading as zero** - prevention: "not graded" and "unknown", never 0 kg or $0; recovery: the inspector offers grading or salvage.
- **Typing a small batch and getting a full one** - prevention: make the quantity bind (or label it a plan only); recovery: show the engine's consumed kg and remaining capacity in the receipt.

## Emotional experience and pacing

- **Before:** patient, craft-minded curiosity - which lot deserves the slow line?
- **During:** deliberate and calm; the small batch makes each choice feel considered.
- **After:** pride when the premium ticket prints; a mild, honest sting when a lot spoils.
- **Peak and ending:** selling the first premium lot is the peak; the season's margin review - did the slow line earn its space? - is the ending. Remove spreadsheet anxiety from the comparison.

## Juice and feedback moments

- **Batch start** (level 2): the shed closes over the lot, the batch card fills, and the quality meter holds steady; reduced motion: instant status change; sound: soft fan hum, opt-in.
- **Premium sale** (level 3): the $30/kg ticket counts to the exact value with the premium delta beside it; reduced motion: final numbers with a highlight; sound: cash chime, opt-in.
- **Shelf-life warning** (level 1): the lot's expiry band turns amber at 20 days with a plain sentence; reduced motion: same static text and colour; sound: none.

## Open questions

- Is a $30/kg premium enough for a student to feel the quality-over-volume trade without a spreadsheet?
- Should the curing line show quality developing during the batch, or only at the end?
- What makes a student choose curing over freezing for the same raw lot, when the two lines cannot even take the same input?
- Should the batch quantity be a real control or a read-only plan, given the engine consumes up to capacity?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, batch and sell cured goods without JSON.
- [ ] 72% yield, 90 kg/day, 90-day shelf and $30/kg are visible before commitment.
- [ ] The slow payback is shown honestly, with net rather than gross alone.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported with kg and value.
- [ ] Quality is carried into the finished lot or explicitly not claimed.
- [ ] NAV counts line and stock once and visibly.
- [ ] Failures are specific and recoverable.
- [ ] The batch dialog previews kg in, 72% kg out, shelf date, estimated gross and premium delta before confirm, and the gross is labelled "estimate".
- [ ] The batch kg is whole, bounded by the lot and 90 kg/day, unit-labelled and defaulted; the $30/kg price and the quality are read-only, never typed.
- [ ] The build confirm, batch dialog and sale receipt share one shell and end in an in-dialog receipt with a next step.
- [ ] At 360 px the batch dialog has no horizontal overflow, targets are 44 px, axe is clean, and a test names the 500 kg -> 360 kg preview (or the cap-correct 90 kg -> 64.8 kg one).
- [ ] The picker never hides a lot silently: an unavailable row states its reason, and unknown grade or shelf date reads "not graded" / "unknown", never zero.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables (`value-added-processing.ts:129-152`).
- Quality development during curing, spoilage behaviour, lot minting and ids (`value-added-processing.ts:1050-1130`, `1196-1305`).
- Sale gates, lien checks and NAV computation (`gradedLotSaleGate`/`finishedGoodSaleGate`, `value-added-processing.ts:481-512`, `625-666`).
- Whether cured output grade should derive from raw quality at all (`value-added-processing.ts:1120-1125`).
