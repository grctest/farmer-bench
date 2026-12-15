# Freezing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-04-freezing-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the blast-freezer profile ($56,000, 300 kg/day, 97% yield, 180-day shelf, $15/kg) is published in the line catalogue and the Shop card, and the Processing desk already carries a capacity gauge, an idle-capacity nudge, a 30/7-day aging clock and a read-only sale panel (`value-added-processing.ts:105-127`, `shop-dialog.tsx:432-520`, `processing-desk.tsx:296-396`), but the batch dialog has no slider, no cost line and no receipt, the engine ignores the typed quantity, and Guided Farm has no idle-freezer alert, suggestion or tutorial.

## What the prompt asks for

- Make freezing the throughput champion legible: 300 kg/day, 97% kept, $56,000 capital, 180-day shelf, $15/kg market price.
- Show the trade-off before build: capital, throughput, yield and expected value, with an honest payback.
- Encourage planning volume rather than one-off batches; an idle freezer is wasted capital.
- Batch dialog: raw-lot picker by crop/kg/grade (never a lot id), whole-kg field with a slider bounded by the lot and today's remaining 300 kg, unit chip "kg", default at the maximum, read-only $/kg.
- Preview the deal before commit: kg in, 97% kg out, shelf date, estimated gross, cash effect, with the gross labelled "estimate".
- Line card: throughput gauge, batches, stock age, days to expiry, "line is idle - feed it".
- Lot inspector and sale panel; $15/kg read-only with the gate explained.
- 180-day clock with amber at 30 days and red at 7, kg at risk, spoilage reported with kg and value.
- In-dialog receipt with settled kg, shelf date, human lot label, "Start another" / "Done"; sale receipt with net cash.
- Guided hooks: Inbox "Freezer idle"/"Stock aging", suggestion "You have 400 kg ready - freeze it", tutorial build -> busy three days -> sell, six-line cap.
- Optional duty "Keep the freezer fed when idle" with preview and a minimum-stock guard; no auto-sell.
- Specific, recoverable failures: no cash, line cap, no raw lot, over capacity, stale, lien, duplicate, no price field.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: $56,000, 300 kg/day, 97%, 180 d, $15/kg, payback | yes | yes | no | `shop-dialog.tsx:432-520`; payback math `452-461`; "cannot be undone quickly" `498-501` |
| Build confirm with capital, included assets, placement | partial | partial | no | generic `action-dialog.tsx` form for `build_processing_line`; field `action-fields.ts:714-716` |
| Line card: throughput gauge used/total today | yes | yes | no | `processing-desk.tsx:338-346`; `MetricGauge` from `common/game-ui.tsx:136` |
| Idle-capacity nudge "idle capacity costs you" | yes | yes | no | `processing-desk.tsx:347-350` |
| Batches, oldest age, days to expiry | partial | partial | no | `processing-desk.tsx:351-357`; batches are finished lots, nothing in progress |
| Batch dialog: lot picker, kg bound, default at max | partial | partial | no | `processing-batch-wizard.tsx:192-239`, `320-345`; number input only, no slider |
| Quantity actually limits the batch | no | no | no | `process_value_added_batch` has no quantity argument; wizard refuses to prefill one `processing-batch-wizard.tsx:149-154` |
| Preview kg in -> 97% out, shelf, est. gross | yes | yes | no | `processing-plan.ts:586-608`; `processing-batch-wizard.tsx:241-286` |
| Cost before commit (labour + energy) | no | no | no | preview says "posted by the engine" `processing-plan.ts:609-613`; rates published `observe-alerts.ts:2403-2422` |
| $15/kg read-only | yes | yes | no | `processing-desk.tsx:236-245` |
| Lot inspector: kg, grade, age, shelf left, value | yes | yes | partial | `processing-desk.tsx:371-385`; fields `protocol.ts:2554-2572` |
| Aging amber 30 / red 7 with kg at risk | yes | yes | partial | `processing-plan.ts:231`, `246-293`; `processing-desk.tsx:365-367` |
| Spoilage reported with kg and value, salvage | partial | partial | partial | salvage note `processing-desk.tsx:246-251`; Night notice only at 7 days `value-added-processing.ts:300` |
| Sale gate and lien release | yes | yes | no | `processing-desk.tsx:252-279` |
| Duplicate batch refused with a specific message | no | no | no | source consumption is the only guard; no `ALREADY_INSTALLED`/`EXPIRED_PRODUCT` text in `language.ts:3-38` |
| Empty state names next step | yes | yes | n/a | `processing-desk.tsx:764-768` |
| Inbox "Freezer idle" / "Stock aging" | partial | n/a | n/a | generic batch-expiry notice only; no idle alert |
| Suggestion "400 kg ready - freeze it" | no | n/a | n/a | `suggestions.ts:100-461` has no processing branch |
| Compare freezing with canning on one lot | partial | partial | no | `processing-plan.ts:377-397`; `processing-desk.tsx:783-803` |
| NAV counts line and stock once | partial | partial | partial | no processing NAV line in any desk; program NAV only `programs-desk.tsx:376-426` |
| Keep-the-freezer-fed duty | no | no | no | no processing duty in `automation-plan.ts` |
| Six-line cap visible | yes | yes | no | `processing-desk.tsx:504-506`; `value-added-processing.ts:289` |

Legend: **yes** = the surface exposes the requirement with real state end to end; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The build card is not a decision sheet: it shows gross payback only (`shop-dialog.tsx:452-461`). At full capacity freezing grosses $4,365/day but pays $1,890/day in labour and energy (`value-added-processing.ts:404`, `939-942`), so the honest payback is ~23 days, not the 13 the card implies.
- The batch preview cannot state the cost it will charge, although every coefficient is already projected (`observe-alerts.ts:2403-2422`).
- The quantity step is a promise the engine ignores: the wizard asks "How much of ... goes into the batch?" (`processing-batch-wizard.tsx:322-324`) then drops the value for `process_value_added_batch` (`149-154`), and the kg control is a bare number input (`327-336`) with no slider, 44 px stepping or single labelled group.
- There is no in-dialog receipt: the wizard closes and hands to the action dialog (`155-156`), so the deal, the commit and the settled figures live in two different shells.
- Packaging (+7 days shelf, 3c/kg) is accepted by the tool (`registry/value-added-processing.ts:126`; `value-added-processing.ts:296-297`) but has no control anywhere in `src/_astro`.
- Spoilage is discovered, not prevented: the Night notice fires at 7 days (`value-added-processing.ts:300`) while the line card red band is also 7 days; there is no 30-day Inbox card with kg at risk.
- Guided Farm never mentions processing: no suggestion branch in `suggestions.ts`, no processing objective in `tutorial.ts:120-173`, no processing term in `glossary.ts` beyond generic entries.
- Failure text is generic or missing: `CAPACITY_EXCEEDED` maps to an owner-hours sentence (`language.ts:162-163`), and expired/duplicate product codes have no entry at all.
- The line card has no Hold or Sell verb (the aging decision is implicit in the sale panel `processing-desk.tsx:197-294`), and the AI cockpit has no value-added trace row - `decision-trace.ts` groups tool calls by domain only, so a batch is not replayable as kg in/out, cost split and shelf deadline.

## Proposed UX

- **Line card as a small business card**: name + kind badge, `Today 45 / 300 kg` gauge, `3 batches · 240 kg in stock · oldest 41 d · 139 d to shelf`, one margin line (`last sale $1,122 - cost $981`), and the verb row **Run a batch**, **Sell**, **Hold**, **Inspect**.
- **Build decision sheet** instead of a Shop card click: left column the capital and what it buys (300 kg/day, 97 kg per 100 kg, 180-day shelf, $15/kg); right column `At full capacity: ~$4,365/day gross, ~$1,890/day cost, ~$2,475/day net`, `Payback ~23 days at full capacity` labelled estimate, and `Per 100 kg produce: freezing $1,455 vs canning $1,080 gross` (estimate). A quiet `This cannot be undone quickly.` sits under the numbers.
- **Batch dialog** in four honest steps: line (capacity left today), input lot (crop, kg, grade, days held), amount (`Batch size, kg` slider + number field as one labelled group, capped by the lot and today's remaining 300 kg, defaulted to that maximum, unit chip `kg`), review (`250 kg produce -> 242.5 kg frozen`, shelf 180 d, `Labour $375.00 + energy $1,200.00 = cost $1,575.00` (estimate), `Est. gross at $15/kg: $3,637.50`, `Estimate - grade and settlement can move this`).
- **Post-batch receipt** inside the same dialog: human lot label, `242.5 kg frozen produce`, source lot and its remaining kg, cost, new shelf date, `Start another` and `Done`; the sale receipt repeats `$15/kg (read-only)` and the net cash line.
- **Aging clock panel** on the line card: `41 of 180 days used`, amber at 30 and red at 7, `139 days left - 242.5 kg at risk ($3,637.50 at register)`, plus a **Sell now** primary when red.
- **Hold vs sell**: when a lot is amber, show `Hold 5 more days: no gain modelled, risk of 60% value loss at expiry` rather than implying waiting earns more (`SHELF_LIFE_SPOILAGE_SHARE` `value-added-processing.ts:296-297`).
- **Guided hooks**: suggestion `Your freezer is idle and 400 kg of produce is waiting - freeze it?` (never auto-runs), Inbox card `Frozen stock aging - 30 days left - 242.5 kg worth ~$3,637.50`, and a tutorial beat after the first produce harvest: build -> batch -> sell.
- **Empty states** name the next step: `No produce lots yet - harvest a crop or buy produce at the market.` and `Nothing frozen - run a batch on the blast freezer.`
- **Primary flow**: Shop -> Processing -> decision sheet -> confirm -> line card -> Run a batch -> lot -> amount -> review -> confirm -> receipt -> aging clock -> Sell -> ticket.
- **AI cockpit** gets a value-added trace row per batch: line, kg in/out, cost split, shelf deadline, sale gate and register price, instead of an `other` domain entry.

## Data and server needs

- Add `costCents` with a labour/energy split to the `process_value_added_batch` preview response, or let the client compute it from the published coefficients (`observe-alerts.ts:2403-2422`; labour rate `value-added-processing.ts:404`).
- Make the batch quantity a real argument, or have the preview declare that the engine consumes up to capacity so the dialog stops asking for it.
- Project `packaged` as a form field and a shelf-bonus line if packaging is meant to be a player choice (`value-added-processing.ts:296-297`, `registry/value-added-processing.ts:126`).
- Project per-line `inStockKg`, `oldestAgeDays`, `kgAtRisk` and `navContributionCents` instead of making the client re-derive them from finished lots.
- Add `EXPIRED_PRODUCT` and `ALREADY_INSTALLED` to `language.ts`, and a processing-specific sentence for `CAPACITY_EXCEEDED`.
- Add an idle-line alert (`observe-alerts.ts`) and a processing suggestion source, plus a processing duty id in `automation-plan.ts`.

## Accessibility

- Keyboard path: Shop -> Processing -> build -> confirm -> line card -> batch dialog -> sale panel; Escape closes each layer and focus returns to the line card.
- The kg slider and number field are one labelled group (`Batch size, kg`) reachable by Tab; arrow keys step the slider in whole kg; the lot picker opens with Enter and announces the selected lot.
- The capacity gauge is a `progressbar` with `aria-valuetext="45 of 300 kg today"`; the aging clock is text-first with the bar `aria-hidden`.
- Units are always written: kg, kg/day, $/kg, $, days; tabular numerals keep the clock from jittering.
- The aging band is never colour-only: the sentence changes from `days left` to `plan the sale` to `sell now`.
- Reduced motion turns the batch receipt and sale count-up into final values with a static highlight; sound is opt-in and every sound has a text twin.
- At 360 px the batch dialog stacks picker, slider, preview and footer with no horizontal overflow; thumbs and buttons are 44 px; axe is clean with the dialog open; accessible names match visible labels (`Start batch`, `Sell`).

## Player mental model and learnability

- **Prerequisites:** the student has reliable harvest volume, knows a lot is stock, and has read a capacity gauge before.
- **Likely misconception:** build it and profit follows. The line card shows utilization and says idle capacity costs you, so keeping the freezer fed is the job.
- **First success:** run a large batch (2,000 kg -> 1,940 kg), sell it, and keep the line busy for three days.
- **Teaching order:** capital, throughput and yield, batching, utilization, the 180-day shelf, then comparing with canning.
- **Safe practice:** no auto-sell, a duplicate batch is refused without a double mint, and a capped batch leaves the rest of the lot for tomorrow (`processing-plan.ts:580-585`).

## Usability risks

- **Building the line with nothing to feed it** - prevention: the unlock requires reliable volume and the card shows "line is idle - feed it"; recovery: the empty state points to harvest or buying produce.
- **Ignoring the 180-day shelf** - prevention: amber at 30, red at 7, kg at risk; recovery: spoilage reported with kg and value, salvage sale offered.
- **Over-capacity batches** - prevention: the amount control is capped at today's remaining 300 kg and repeats the cap in the review; recovery: reduce or split, with the remainder named.
- **Treating throughput as automatic** - prevention: the utilization gauge reads "used 45% today"; recovery: an optional duty keeps it fed with a preview and a minimum-stock guard.
- **A greyed lot in the picker with no reason** - prevention: disabled rows state why ("already frozen", "past shelf life", "reserved"); recovery: the row links to inspect or salvage.
- **A missing shelf date or grade read as fine** - prevention: an ungraded lot shows "not graded" and an unknown shelf shows "shelf date unknown", never a blank or zero; recovery: the inspector offers grading or salvage.
- **The batch dialog trapping focus** - prevention: Escape closes with a discard guard and focus returns to **Start batch**; recovery: the draft reopens with the same kg.
- **Reading the estimate as final** - prevention: `Est. gross` carries the estimate chip and the register price says read-only; recovery: the sale ticket reconciles estimate and actual.

## Emotional experience and pacing

- **Before:** industrial ambition - a big freezer and steady income.
- **During:** logistics focus - line up lots, keep utilization high, watch the shelf clock.
- **After:** satisfaction at volume moved without waste; honest sting when a batch spoils.
- **Peak and ending:** a fully utilized day is the peak; the price-dip hold decision is the ending. Remove the dullness of an idle line and the silence around spoilage.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts once; reduced motion: instant; sound: construction thud, opt-in.
- **Big batch complete** (level 2): the 97% output mints with its lot label and the source lot's kg ticks down; reduced motion: static lot card; sound: none.
- **Utilization gauge** (level 1): the gauge fills through the day with a text percentage; reduced motion: static number; sound: none.
- **Sale** (level 3): proceeds count to the exact settled value; reduced motion: final figures with a highlight; sound: register, opt-in.

## Open questions

- Is 300 kg/day too much capacity for the early game, making the line idle by default?
- Does the utilization nudge feel helpful or nagging after the third day?
- Should freezing or canning be the recommended first line for a steady-income strategy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, batch and sell frozen goods without JSON.
- [ ] 97% yield and 300 kg/day are visible before commitment.
- [ ] Idle capacity is surfaced as an economic nudge, and a suggestion or Inbox card offers the next lot.
- [ ] The sale price is read-only and consistent everywhere.
- [ ] Spoilage is warned at 30 and 7 days and reported with kg and value.
- [ ] Quality carries through or is explicitly not claimed.
- [ ] NAV counts the line and its stock exactly once and visibly.
- [ ] Failures are specific and recoverable, with a named reason on every disabled option.
- [ ] The batch dialog shows raw lot, kg in, kg out, shelf date, estimated gross and cash effect before confirm, with the gross labelled "estimate".
- [ ] The batch kg is whole, bounded by the lot and today's 300 kg, unit-labelled and defaulted; the $15/kg price is read-only text.
- [ ] The line card, batch dialog and sale receipt share one shell and end in an in-dialog receipt with a next step.
- [ ] At 360 px the batch dialog has no horizontal overflow, targets are 44 px, axe is clean, and a test names the 97% in/out preview.
- [ ] A disabled lot in the picker shows its reason, and a missing grade or shelf date reads "not graded" / "unknown", never zero.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behaviour, lot minting and id formats.
- Sale gates, lien checks and NAV computation.
- Whether raw quality should affect finished grade at all - today it does not (`value-added-processing.ts:1035-1043`).
