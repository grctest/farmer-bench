# Canning line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-03-canning-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the canning line exists with $32,000 capital, 90% retention, a 365-day shelf and $12/kg, and the shared guided batch wizard can reach it, but there is no first-line tutorial, no yield or shelf preview, no long-clock aging guidance and no dependable sale quote, so the "approachable first processing line" story is not told.

## What the prompt asks for

- Make canning the approachable first processing line: modest capital, high yield, long shelf life.
- Show 90% yield and 365-day shelf life as the reasons to choose it.
- Keep the $12/kg price honest and market-set.
- Let the player batch real raw lots and inspect outputs.
- Make raw-quality carry-through visible even though the price is lower.
- Warn that even a 365-day shelf life is a clock, not forever.
- Keep failures specific and recoverable.
- Provide a Shop card, build confirm, line card, batch dialog with `1,000 kg -> 900 kg canned, 365-day shelf, est. $10,800 gross`, lot inspector, sale panel, gentle amber 45 / red 10 aging, and NAV counted once.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build with $32,000, yield and shelf stated | partial | partial | no | `build_processing_line` is a Processing-desk quick action (`processing-desk.tsx:158-167`) into the generic form (`action-dialog.tsx:133-211`); Shop has no processing tab (`shop-dialog.tsx:8-16`) |
| 90% yield and 365-day shelf visible before commit | no | no | no | Constants live in the engine (`value-added-processing.ts:83-103`); the preview shows output only if the raw lot reports it (`processing-plan.ts:142-147`) |
| Canning as the recommended first line | no | no | no | No processing step exists in the tutorial objectives (`tutorial.ts:70-107`: plant, tend, harvest, sell, day 7) |
| Batch dialog with lot picker and kg control | partial | partial | no | Picker lists every lot-like record without product compatibility (`processing-plan.ts:42-109`; `processing-batch-wizard.tsx:117-156`); incompatible lots fail later with `UNKNOWN_PRODUCT` (`value-added-processing.ts:760-768`) |
| Selects the canning line | no | no | no | The wizard takes the first available process action (`processing-batch-wizard.tsx:33-35`) and never prefills `line_id` (`61-72`) |
| Inspect canned lot (kg, grade, age, shelf, value) | partial | partial | no | Generic record fields and hints (`processing-desk.tsx:95-132, 242-275`); no 12-month countdown, source lot or expected revenue |
| Sale at read-only $12/kg | partial | partial | no | Settlement uses the register (`markets.ts:171, 905-930`), while the Market desk quote reads `market.pricesCents` (`observe-views.ts:868-883`), where `processed_canning` has no row |
| Long-clock aging guidance (amber 45, red 10) | no | no | no | Only the shared 7-day Inbox alert (`observe-alerts.ts:2111-2174`); no clock, no thresholds, no "still a clock" copy |
| Spoilage warned and reported | partial | partial | no | Spoiled-batch alert (`observe-alerts.ts:2136-2155`) and 40% salvage (`value-added-processing.ts:295, 1063`); UI shows Inbox prose only |
| Use canning to smooth seasonal cash | no | no | no | No season curve, storage-versus-sale advice for canned goods, or winter-sale concept in the UI |
| Compare canning with freezing | no | no | no | Both lines exist (`value-added-processing.ts:83-130`) but nothing compares 90% at $12 with 97% at $15 and 180 days |
| NAV once | partial | partial | no | NAV is Finance-only (`finance-desk.tsx:225-283`); no link from a canned lot or line |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The "recommended first line" framing has no home: nothing in the tutorial, the Processing desk or the Shop says canning is the forgiving entry point (`tutorial.ts:70-107`; `processing-desk.tsx`).
- 90% and 365 days are invisible. The batch preview cannot compute `1,000 kg -> 900 kg` (`processing-plan.ts:142-147`) and the shelf line reads the raw lot's fields, not the 365-day clock (`processing-plan.ts:116-119`).
- The $32,000, $12/kg and 240 kg/day figures never appear together before the build; the generic dialog shows only the `kind` input (`action-dialog.tsx:133-211`).
- The wizard cannot pick the canning line: with cheese, butter and canning owned, the first available process action wins (`processing-batch-wizard.tsx:33-35`) and `line_id` is left empty (`61-72`).
- The lot picker lists finished goods and unrelated lots because it matches record kinds broadly (`processing-plan.ts:42-109`); the refusal is a generic `UNKNOWN_PRODUCT` after commitment (`value-added-processing.ts:760-768`).
- The 365-day clock is treated like the 45-day one: a single 7-day alert (`observe-alerts.ts:2111-2133`) instead of the gentle amber-45/red-10 design, and nothing says "a year is still a clock".
- The sale quote can disagree with the settlement price (`observe-views.ts:874-883` versus `markets.ts:171`), the worst case for a low-margin line where a one-cent quote would look like a loss.
- No hold-versus-sell advice for canned stock, and no way to see that canning turns a glut into winter cash; the market `store or sell` card only covers futures curves (`market-desk.tsx:337-433`).
- Quality carry-through is invisible: the engine books consumed value plus cost into the output (`value-added-processing.ts:930-950`) but the lot card shows raw fields with no `made from` link.
- The canning-versus-freezing choice, which the prompt's open questions call the real lesson, has no comparison surface at all.

## Proposed UX

- **Shop -> Processing card**: `Canning line - $32,000. 240 kg/day. Keeps about 90% of the input. Jars last a year. Sells near $12/kg - a steady, low-waste line.` with a `Start here` badge.
- **Build confirm**: capital, included assets, placement, cash before -> after, `5 of 6 processing lines` when relevant, and the line cap explained.
- **Line card**: `Canning line · 0 / 240 kg today · 3 batches · oldest 120 d · 245 d to expiry`, a capacity bar and `Next best action: can this potato glut`.
- **Batch dialog**: line selector `Canning line · 240 kg/day · 90% kept`, lot picker showing product, grade and value with incompatible lots greyed and a reason, kg field plus slider capped by remaining capacity, and the preview `1,000 kg potato -> 900 kg canned · shelf 365 d · est. gross $10,800` with `estimate` labels and `cost $Y`.
- **Lot inspector**: source lot, made-on, age, `365 d shelf - 245 left`, kg, grade and `$12/kg` register value, with the expected revenue.
- **Aging clock**: text plus bar, amber at 45, red at 10, with kg at risk and the sentence `A long shelf is still a clock`.
- **Sale panel**: read-only `$12.00/kg`, buyers, net proceeds, gate status and a hold-versus-sell line using the season.
- **Compare strip**: `Canning 90% · $12/kg · 365 d` against `Freezing 97% · $15/kg · 180 d` on the same lot.
- **Primary flow:** build -> pick a surplus or low-grade lot -> preview 900 kg -> run -> inspect -> store without panic -> sell in winter or at demand -> reconcile.
- **Empty state:** `No raw lots - harvest something first.`

## Data and server needs

- The `valueAdded` desk slice is `unknown` (`protocol.ts:949`) and unused by the frontend; project lines, batches and finished lots with price and expected revenue.
- Publish the canning constants for the Shop card and preview (`value-added-processing.ts:83-103`).
- Prefill or require `line_id`; filter the lot picker by line input compatibility (`value-added-processing.ts:744-768`).
- Expose remaining daily capacity per line (`value-added-processing.ts:786-810`).
- Use the finished-good register for the saleable-lot quote (`observe-views.ts:874-883`).
- Publish expiry deadlines as structured lot facts (`observe-alerts.ts:2146-2173`).
- Add a seasonal price curve for processed goods if hold-versus-sell is to be taught; the market desk has futures curves only (`market-desk.tsx:337-433`).
- Give processing tools a trace domain; today they fall through to `other` (`decision-trace.ts:20-94`).

## Accessibility

- Keyboard path: Shop -> confirm -> batch -> sell; numeric kg field mirrors the slider.
- The clock is text plus bar (`245 days left`) and the amber/red states change wording too, not colour alone.
- Units always: `kg`, `$/kg`, `$`, days; the yield is read as "nine hundred kilograms canned from one thousand".
- The compare strip is a real two-column table with captions, not colour chips.
- Reduced motion removes the jar-fill animation; the sale count-up ends on the settled value.

## Player mental model and learnability

- **Prerequisites:** the student has a harvested raw lot and can read a capacity number.
- **Likely misconception:** a long shelf life means no clock; the line card keeps the expiry visible with gentle thresholds even at 365 days.
- **First success:** build the $32,000 line, run one batch of a surplus lot, and sell the canned goods.
- **Teaching order:** the modest capital and high yield, batching, the long shelf, selling, then using canning to smooth seasonal cash.
- **Safe practice:** a duplicate batch is refused without a double mint, and a refused sale keeps the lot intact.

## Usability risks

- **Feeding the line a premium lot** - prevention: the picker shows grade and value and the preview shows estimated gross; recovery: cancel keeps the lot untouched.
- **Ignoring the expiry because it is far away** - prevention: amber at 45, red at 10, with kg at risk; recovery: spoilage is reported with kg and value.
- **Over-capacity batches** - prevention: the slider caps at remaining capacity; recovery: `240 kg today, the rest tomorrow`.
- **Expecting a better price than $12/kg** - prevention: the read-only price is on the Shop card and the sale panel; recovery: hold-versus-sell shows the trade-off.

## Emotional experience and pacing

- **Before:** pragmatism - a glut to turn into something storable.
- **During:** easy rhythm - batch, store, no panic.
- **After:** satisfaction at almost no waste and stock that waits for demand.
- **Peak and ending:** the first sealed jar lot is the peak; a winter sale from stock is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts once; reduced motion: instant; sound: construction thud, opt-in.
- **Batch complete** (level 2): the canned lot mints with its id and the 90% output; reduced motion: static; sound: none.
- **Sale** (level 2): proceeds post once and the ledger settles; reduced motion: final figures; sound: register, opt-in.

## Open questions

- Does a 365-day shelf teach anything if the run is 365 days?
- Is $12/kg low enough that students prefer freezing, and is that the intended lesson?
- Should canning be the default first processing line in the tutorial?

## Acceptance criteria

- [ ] A student can build, batch and sell canned goods without JSON.
- [ ] 90% yield and 365-day shelf are visible before commitment.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported even on the long clock.
- [ ] Quality carries into the finished lot.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behaviour, lot minting and ids.
- Sale gates, lien checks and NAV.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - stable record kinds
  - typed manure/value-added/postharvest slices
  - line cards + aging ladder
  - batch wizard
- **Still open** (this report's own Gaps):
  - The "recommended first line" framing has no home: nothing in the tutorial, the Processing desk or the Shop says canning is the forgiving entry point (`tutorial.ts:70-107`; `processing-desk.tsx`). - still open
  - 90% and 365 days are invisible. The batch preview cannot compute `1,000 kg -> 900 kg` (`processing-plan.ts:142-147`) and the shelf line reads the raw lot's fields, not the 365-day clock (`processing-plan.ts:116-119`). - still open
  - The $32,000, $12/kg and 240 kg/day figures never appear together before the build; the generic dialog shows only the `kind` input (`action-dialog.tsx:133-211`). - still open
  - The wizard cannot pick the canning line: with cheese, butter and canning owned, the first available process action wins (`processing-batch-wizard.tsx:33-35`) and `line_id` is left empty (`61-72`). - still open
  - The lot picker lists finished goods and unrelated lots because it matches record kinds broadly (`processing-plan.ts:42-109`); the refusal is a generic `UNKNOWN_PRODUCT` after commitment (`value-added-processing.ts:760-768`). - _likely addressed - verify_ (wave: "stable record kinds")
  - The 365-day clock is treated like the 45-day one: a single 7-day alert (`observe-alerts.ts:2111-2133`) instead of the gentle amber-45/red-10 design, and nothing says "a year is still a clock". - still open
  - The sale quote can disagree with the settlement price (`observe-views.ts:874-883` versus `markets.ts:171`), the worst case for a low-margin line where a one-cent quote would look like a loss. - still open
  - No hold-versus-sell advice for canned stock, and no way to see that canning turns a glut into winter cash; the market `store or sell` card only covers futures curves (`market-desk.tsx:337-433`). - still open
  - Quality carry-through is invisible: the engine books consumed value plus cost into the output (`value-added-processing.ts:930-950`) but the lot card shows raw fields with no `made from` link. - still open
  - The canning-versus-freezing choice, which the prompt's open questions call the real lesson, has no comparison surface at all. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
