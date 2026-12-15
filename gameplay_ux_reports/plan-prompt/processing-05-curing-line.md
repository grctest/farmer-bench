# Curing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-05-curing-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the curing-and-smoking profile ($68,000, 90 kg/day, 72%, 90-day shelf, $30/kg) is published and the Processing desk shows a capacity gauge, a 20/5-day aging clock, a lot picker that displays grade and a read-only sale panel (`value-added-processing.ts:128-153`, `processing-desk.tsx:296-396`), but nothing helps the player pick a premium lot over a bulk one, the 72% output has no premium delta against a commodity lot, and the slow payback is shown only as an optimistic gross estimate on the Shop card.

## What the prompt asks for

- Make curing feel deliberate: 90 kg/day, 72% yield, 90-day shelf, $30/kg premium, $68,000 capital with an honest payback caution.
- Let the player inspect quality development, not only kilograms; encourage choosing curing for the right raw lots.
- Batch dialog: lot picker with crop, kg, quality and age (no lot ids) sorted by quality; whole-kg field with a slider bounded by the lot and today's remaining 90 kg; unit chip; default at max; $30/kg read-only.
- Preview kg in, 72% kg out, shelf date, estimated gross, and the premium delta against a commodity lot - gross labelled "estimate".
- Line card: capacity, batches, stock age, days to expiry, next action; empty state "No suitable raw lots - curing rewards quality".
- Aging amber at 20 days, red at 5, kg at risk; spoilage reported with kg and value, never silent.
- In-dialog receipt with kg cured, shelf date and quality carried, "Start another" / "Done"; sale receipt reconciles estimate with settled $30/kg.
- Guided hooks: "Build curing line" chore, Inbox "Curing batch ready"/"Stock nearing expiry", suggestion "This premium lot suits curing".
- Optional duty "Run a curing batch when a premium lot is available" with a quality floor and preview; no auto-sell.
- Failures: no cash, line cap, no raw lot, over capacity, stale, lien-blocked, duplicate, no price field - each specific and recoverable.
- Compare curing with freezing on the same raw lot later; six-line cap.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: $68,000, 90 kg/day, 72%, 90 d, $30/kg | yes | yes | no | `shop-dialog.tsx:432-520`; profile `value-added-processing.ts:128-153` |
| Payback caution specific to the slow line | partial | partial | no | gross-only payback `shop-dialog.tsx:452-461`, caveated "before labour, energy and grade"; no payback band |
| Build confirm: capital, placement, payback caution | partial | partial | no | generic action form; field `action-fields.ts:714-716` |
| Line card: capacity gauge used/total | yes | yes | no | `processing-desk.tsx:338-346` |
| Batches, oldest age, days to expiry, next action | partial | partial | no | `processing-desk.tsx:351-370` |
| Lot picker shows crop, kg, quality, age, no ids | partial | partial | no | `processing-batch-wizard.tsx:206-236` shows product, grade, kg, days held, value - but the lot id is the first token `215` |
| Picker sorts by quality, tags "suits curing" | no | no | no | `processing-batch-wizard.tsx:206-236` keeps context order; no tag |
| kg slider bounded by lot and 90 kg/day, default max | partial | partial | no | number input `327-336`; default max `130-138`; no slider |
| Quantity actually limits the batch | no | no | no | `process_value_added_batch` has no quantity argument; `processing-batch-wizard.tsx:149-154` |
| Preview 500 kg -> 360 kg, shelf, est. gross | yes | yes | no | `processing-plan.ts:586-608`; `processing-batch-wizard.tsx:241-286` |
| Premium delta against a commodity lot | no | no | no | `compareStrip` compares lines only `processing-plan.ts:377-397` |
| Quality carried into the cured lot | no | no | no | output grade is `profile.grade` `value-added-processing.ts:1035-1043` |
| Quality read-only, never typed | yes | yes | no | lot grade shown `processing-batch-wizard.tsx:217-219`; grade/price args ignored `registry/value-added-processing.ts:154-160` |
| $30/kg read-only sale panel | yes | yes | no | `processing-desk.tsx:236-245` |
| Aging amber 20 / red 5 with kg at risk | yes | yes | partial | `processing-plan.ts:232`, `246-293` |
| Spoilage reported with kg and value | partial | partial | partial | salvage `processing-desk.tsx:246-251`; Night notice 7 days `value-added-processing.ts:300` |
| In-dialog receipt | no | no | no | wizard closes into the action dialog `processing-batch-wizard.tsx:155-156` |
| Empty state "curing rewards quality" | no | no | n/a | generic `processing-desk.tsx:764-768` |
| Inbox "Curing batch ready" / "Stock nearing expiry" | partial | n/a | n/a | generic batch expiry only |
| Suggestion "This premium lot suits curing" | no | n/a | n/a | `suggestions.ts:100-461` has no processing branch |
| Compare curing with freezing on one lot | partial | partial | no | `processing-desk.tsx:783-803` |
| Quality-floor duty with preview | no | no | no | no processing duty in `automation-plan.ts` |
| NAV counts line and stock once | partial | partial | partial | no processing NAV line in any desk |

Legend: **yes** = the surface exposes the requirement with real state end to end; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The picker rewards volume, not craft: rows are ordered as the context lists them, the id leads the row, and there is no quality sort or "suits curing" tag (`processing-batch-wizard.tsx:206-236`), so the prompt's central choice - which lot deserves the slow line - is left to guesswork.
- The 72% loss is shown as a kg figure but never as a trade: there is no premium delta against a commodity lot and no margin preview, although the same lot is already priced across lines (`processing-plan.ts:377-397`).
- The payback on the Shop card is gross-only. At full capacity curing grosses $1,944/day but costs $981/day in labour and energy (`value-added-processing.ts:404`, `939-942`), so the honest payback is ~71 days, not the ~35 the card implies; the line card keeps no cumulative margin beside the capital.
- Quality is not carried: the finished lot's grade is always `cured` (`value-added-processing.ts:1035-1043`), so any UI sentence promising quality development would be false.
- The batch dialog ends without a receipt and the settled kg, shelf date and quality statement are never shown together (`processing-batch-wizard.tsx:155-156`).
- Spoilage is discovered late: the Night notice fires at 7 days (`value-added-processing.ts:300`) while the red band is 5 days (`processing-plan.ts:232`).
- An unavailable lot does not explain itself; the picker simply filters to accepted lots (`processing-batch-wizard.tsx:58-62`), so a lost lot looks like it vanished.
- Guided Farm never mentions curing: no suggestion branch, no tutorial objective (`tutorial.ts:120-173`), no curing glossary entry.
- Failure text is generic or missing: `CAPACITY_EXCEEDED` reads as owner-hours (`language.ts:162-163`); expired product and duplicate-mint codes have no entry.
- The optional quality-floor duty exists only as an engine duty id; `automation-plan.ts` exposes no processing duty.

## Proposed UX

- **Line card as a craft card**: `Today 0 / 90 kg`, `2 batches · 36 kg in stock · oldest 61 d · 29 d to shelf`, `last sale $1,080 - cost $981`, and the verbs **Run a batch**, **Sell**, **Hold**, **Inspect**, plus a quiet `Slow line, premium price - feed it the best lot.`
- **Build decision sheet**: capital and what it buys (90 kg/day, 72 kg per 100 kg, 90-day shelf, $30/kg), `At full capacity: ~$1,944/day gross, ~$981/day cost, ~$963/day net`, `Payback ~71 days at full capacity` (estimate), and `The slow line earns its space only when the lot is premium.` beside a **Not enough cash** state that names the shortfall.
- **Batch dialog, quality-first**: step 1 the raw lot as a sorted table (`pork · 500 kg · prime · 12 d old`) with a `Suits curing` tag on high-quality rows and unavailable rows kept with a reason; step 2 `Batch size, kg` as one labelled slider + number group capped at the lesser of the lot and today's 90 kg, defaulted to that maximum; step 3 review `500 kg -> 360 kg cured`, 90-day shelf, `Labour $275.00 + energy $270.00 = cost $545.00` (estimate), `Est. gross at $30/kg: $10,800.00`, `Premium over a commodity lot: +$X` (estimate), `Quality carried: not modelled yet - the cured grade is set by the line`.
- **In-dialog receipt**: `360 kg cured meat`, source lot and remaining kg, shelf date, cost, `Quality: line-set grade`, `Start another` / `Done`; the sale receipt reconciles the estimated gross with the settled $30/kg proceeds.
- **Aging panel**: `61 of 90 days used`, amber at 20, red at 5, `29 days left - 36 kg at risk ($1,080 at register)`, and a **Sell now** primary when red.
- **Empty state that teaches the strategy**: `No suitable raw lots - curing rewards quality. A premium carcass turns $30/kg; a bulk lot just fills the shelf.`
- **Guided hooks**: suggestion `This premium pork lot suits curing better than freezing - see the comparison?`, Inbox card `Curing batch ready - 360 kg at $30/kg`, and a tutorial beat after the first slaughter: build -> premium batch -> sell.
- **Primary flow**: Shop -> Processing -> decision sheet -> confirm -> line card -> Run a batch -> quality-sorted lot -> amount -> review with premium delta -> confirm -> receipt -> aging clock -> Sell -> ticket.
- **AI cockpit** gets a curing trace row: lot quality in, kg out, cost split, shelf deadline and the register price, so a premium decision is reviewable.

## Data and server needs

- Project the raw lot's quality score or grade band and a comparable commodity price so the premium delta can be computed honestly (`protocol.ts:2554-2572` has grade but no quality score).
- Add `costCents` (labour/energy split) to the batch preview, or let the client use the published coefficients (`observe-alerts.ts:2403-2422`).
- Decide and publish whether quality affects cured output grade; today `profile.grade` overwrites it (`value-added-processing.ts:1035-1043`).
- Project per-line stock kg, oldest age, kg at risk and `navContributionCents`.
- Add curing-specific language entries for capacity, duplicate and expired product, and an Inbox "batch ready" event.
- Add a quality-floor duty to `automation-plan.ts` if the optional duty is to be player-visible.

## Accessibility

- Keyboard path: Shop -> Processing -> build -> line card -> batch dialog -> sale; Escape closes and returns focus to the line that opened it.
- The lot picker is a list of buttons with `aria-pressed`; each row's accessible name begins with the lot's human label, not the id.
- The kg slider and number field form one labelled spinbutton/slider group; arrow keys step whole kg; the max is announced as `of 90 kg today`.
- Units are written everywhere: kg, kg/day, $/kg, $, days; tabular numerals on every figure.
- Aging and quality bands are text plus colour, never colour alone; the premium delta is a signed number with a word (`premium`, `discount`).
- Reduced motion: the batch receipt and sale count-up become final values with a static highlight; sound is opt-in with a text twin.
- At 360 px the dialog stacks picker, quality note, slider and deal block with no horizontal overflow; targets are 44 px; axe is clean with the dialog open; visible labels and accessible names match (`Start batch`, `Sell`).

## Player mental model and learnability

- **Prerequisites:** the student can read a raw lot (crop, kg, quality, age) and understands that processing turns one lot into another.
- **Likely misconception:** more kilograms in means more money out. The line keeps only 72%, so 500 kg becomes 360 kg; the review must show in/out kg beside the premium value.
- **First success:** run one premium raw lot through the curing line and sell the cured lot at $30/kg with the gross on the ticket.
- **Teaching order:** what quality means, the 72% yield, the 90-day shelf, the premium price, then spoilage timing and the comparison with freezing.
- **Safe practice:** the first batch can be small, the review previews output before commit, and the shelf clock penalizes nothing until the player sells.

## Usability risks

- **Feeding the line a bulk lot** - prevention: the picker sorts by quality and tags premium lots; recovery: cancel before commit and show the gross the premium lot would have earned.
- **Missing the 90-day shelf** - prevention: days-to-expiry on every lot card, amber at 20 and red at 5; recovery: a salvage sale that reports kg and value lost, never a silent disappearance.
- **Expecting the $68,000 line to pay back fast** - prevention: the decision sheet shows net payback and the line card keeps cumulative margin beside capital; recovery: the comparison with freezing on the same lot.
- **Trusting the estimated gross as final** - prevention: `Est. gross` is labelled estimate; recovery: the sale ticket reconciles estimate and actual.
- **A low-quality lot looking identical to a premium one** - prevention: quality per row, a `suits curing` tag, and an unavailable row that states why ("no capacity today", "still aging") instead of vanishing; recovery: the row links to the lot inspector.
- **An unknown grade or shelf date reading as zero** - prevention: "not graded" and "unknown", never 0 kg or $0; recovery: the inspector offers grading or salvage.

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
- What makes a student choose curing over freezing for the same raw lot?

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
- [ ] At 360 px the batch dialog has no horizontal overflow, targets are 44 px, axe is clean, and a test names the 500 kg -> 360 kg preview.
- [ ] The picker never hides a lot silently: an unavailable row states its reason, and unknown grade or shelf date reads "not graded" / "unknown", never zero.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Quality development during curing, spoilage behaviour, lot minting and ids.
- Sale gates, lien checks and NAV computation.
- Whether cured output grade should derive from raw quality at all (`value-added-processing.ts:1035-1043`).
