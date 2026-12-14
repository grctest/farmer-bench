# Curing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-05-curing-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the curing line exists in the engine ($68,000, 90 kg/day, 72% yield, 90-day shelf, $30/kg) and the shared Processing desk can build and run it, but nothing frames it as a craft line: no quality-first lot picker, no `500 kg -> 360 kg` premium preview, no 20/5 aging ladder, no payback caution and no curing-versus-freezing comparison.

## What the prompt asks for

- Make curing feel deliberate: small throughput, 72% yield, 90-day shelf life and a premium price.
- Show the $68,000 capital honestly against the slow payback.
- Let the player inspect quality development, not just kilograms.
- Keep $30/kg market-set and read-only.
- Make a stale or badly timed lot visible and recoverable.
- Encourage choosing curing for the right raw lots - quality over volume.
- Provide the surfaces: Shop -> Processing card, build chore, Holdings line card, "Curing batch ready" / "Stock nearing expiry" Inbox notes, a "This premium lot suits curing" suggestion, a sale card; Manual More Tools -> Value-added processing; and an AI-cockpit readout of capacity, batch age, quality curve, shelf countdown, spoilage risk, sale gate and NAV.
- Reconcile and decide whether the slow line earns its space.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build with $68,000, 90 kg/day, 72%, 90 days, $30/kg stated | partial | partial | no | `build_processing_line` is a Processing-desk quick action (`processing-desk.tsx:158-167`) in the generic form (`action-dialog.tsx:133-211`); the profile is engine-only (`value-added-processing.ts:129-150`); no structures tab in the Shop (`shop-dialog.tsx:8-16`) |
| Line card: capacity, batches, stock age, next action | no | no | partial | The status tool returns capacity and used kg (`registry/value-added-processing.ts:170-240`); the desk slice is counts only (`observe.ts:2841-2848`; `protocol.ts:949`) and nothing renders it |
| Quality-first raw-lot picker ("suits curing") | no | no | no | The wizard lists every lot-like record; grade is shown but not sorted or flagged (`processing-plan.ts:77-109`; `processing-batch-wizard.tsx:117-156`) |
| Batch preview `500 -> 360`, shelf, est. $10,800 gross | partial | partial | no | Preview reads fields off the raw lot, not `yieldRatio` (`processing-plan.ts:112-154`); the note says the engine settles yield later (`processing-batch-wizard.tsx:82`) |
| Line-specific 90 kg/day cap | no | no | no | Capacity is checked only on commit (`value-added-processing.ts:786-800`); the wizard caps at the lot quantity (`processing-batch-wizard.tsx:41-47`) |
| Lot inspector: source, made-on, age, shelf left, kg, grade, value | partial | partial | no | Generic hints (`processing-desk.tsx:95-132`); lineage exists in the observation (`observe.ts:3027-3058`) but is not shown in the lot card |
| Aging amber at 20, red at 5 | no | no | no | Only the shared 7-day expiry alert (`observe-alerts.ts:2110-2190`; `value-added-processing.ts:300,1045`) |
| Spoilage reported with kg and value | partial | partial | no | 60% value loss (`value-added-processing.ts:295,1063,1094`) plus an Inbox alert; no UI beyond prose |
| Sale at read-only $30/kg, premium delta vs commodity, gate explained | partial | partial | no | Register price (`registry/markets.ts:171,915`); sale estimate rows (`sale-estimate.ts:8-44`) but no premium comparison or gate copy on the lot |
| Payback caution and cumulative margin beside capital | no | no | no | No payback view in the Processing desk or the Finance desk (`finance-desk.tsx:225-290` covers NAV only) |
| NAV counts line and stock once | partial | partial | partial | Finance-only NAV (`finance-desk.tsx:225-290`); no link from a cured lot or line |
| Specific, recoverable failures | partial | partial | partial | `outcome-banner.tsx` classifies results, but `language.ts:3-38` has no curing or capacity codes |
| Quality floor duty "run when a premium lot is available" | no | no | no | No processing duty in the automation catalogue (`automation-plan.ts`); no preview of a duty |
| Compare curing with freezing on the same lot | no | no | no | Both profiles exist (`value-added-processing.ts:106-150`) but no surface compares 72%/$30/90d with 97%/$15/180d |
| Tutorial build -> first premium batch -> sell | no | no | no | Objectives stop at plant, tend, harvest, sell, day 7 (`tutorial.ts:70-107`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- Curing has no identity: it is a record kind inside a regex-driven desk (`processing-desk.tsx:13-17`) whose hints show the same seven rows for every line (`95-132`).
- The premium story is untold. Nothing contrasts the 72% small-batch line with the 97% volume line, and the $68,000 against 90 kg/day is never stated as a slow payback (`value-added-processing.ts:129-150`).
- Quality is not a first-class choice. The picker shows grade but does not sort by it or say which lots suit curing (`processing-batch-wizard.tsx:138-142`), so the "quality over volume" lesson has no surface.
- The preview cannot show `500 kg -> 360 kg` or `est. $10,800 gross`; it only echoes fields the lot already carries (`processing-plan.ts:142-147`), and the shelf row can pick an unrelated `days` field (`116-119`).
- The output lot's grade is the line grade `cured` for non-flower inputs (`value-added-processing.ts:944-952`), so the raw lot's quality survives only in the output value; the UI shows neither the source link nor the carried value, so "quality carries through" is invisible.
- The 90-day clock is a single 7-day alert (`observe-alerts.ts:2110-2190`) with no 20/5 ladder, no kg at risk and no "this lot will spoil" sentence.
- The batch cap is invisible until commit (`value-added-processing.ts:786-800`); an over-capacity attempt wastes a round.
- There is no reconciliation of the previewed gross against the sale ticket, which is the prompt's trust requirement.

## Proposed UX

- **Shop -> Processing card**: `Curing line - $68,000. 90 kg/day. Keeps about 72%. 90-day shelf. Sells near $30/kg - a small-batch premium line.` with a payback note: `at 90 kg/day and $30/kg it earns slowly - feed it premium lots`.
- **Build confirm**: capital, included structure, placement, cash before -> after, `n of 6 processing lines`, and the payback caution in one sentence.
- **Holdings -> Curing line card**: `Curing and smoking · 45 / 90 kg today · 1 batch · oldest 12 d · 78 d to expiry`, a capacity bar, `Cumulative margin $4,200 against $68,000 capital`, and `Next best action: cure the A-grade pork lot`.
- **Batch dialog**: line selector defaulting to `Curing line · 90 kg/day · 72% kept`; the raw-lot picker sorted by grade and value with a `suits curing` tag on premium lots and an `est. gross` column so a bulk lot visibly earns less; a kg field and slider capped at `min(lot kg, remaining capacity)`; preview `500 kg pork -> 360 kg cured · shelf 90 d · est. gross $10,800 · cost $Y`, with `estimate` on gross and the exact labour/energy cost.
- **Cured-lot inspector**: `made from LOT-x on day 84`, age, `90 d shelf - 78 left`, kg, grade, `$30/kg` register value, expected revenue, and the cumulative margin of the line.
- **Aging strip**: text plus bar, amber at 20 and red at 5, `86 kg · $2,580 at risk` and a salvage-sale action.
- **Sale panel**: read-only `$30.00/kg`, `premium +$X versus commodity`, net proceeds, gate status, and a ticket that reconciles the batch estimate.
- **Compare strip**: `Curing 72% · $30/kg · 90 d` against `Freezing 97% · $15/kg · 180 d` for the same lot, with `which earns more for this lot?` as a plain sentence.
- **Primary flow:** build -> pick a premium lot -> preview 360 kg and $10,800 -> run -> inspect -> sell at $30 -> read the margin against capital.
- **Empty state:** `No suitable raw lots - curing rewards quality. Harvest a premium lot first.`

## Data and server needs

- `DeskViews.valueAdded` is `unknown` and count-only (`protocol.ts:949`; `observe.ts:2841-2848`); project line kind, capacity, used today, cumulative margin, resale and batch age/shelf from the status tool's data (`registry/value-added-processing.ts:170-240`).
- Expose `yieldRatio`, `shelfLifeDays` and `salePriceCentsPerKg` per line to the client (`value-added-processing.ts:129-150`).
- Require `line_id`, filter the picker by input compatibility and sort by grade/value (`value-added-processing.ts:220-260`).
- Return `processedFromLotId`, source value and output value in the lot view (`value-added-processing.ts:944-1005`; lineage already observed at `observe.ts:3027-3058`).
- Publish expiry deadlines as structured facts (`observe-alerts.ts:2160-2175`).
- Add the register price and premium delta to the saleable-lot quote (`registry/markets.ts:171,915`; `sale-estimate.ts:8-44`).
- Add processing tools to `decision-trace.ts:20-94`; today they fall to `other`.

## Accessibility

- Keyboard path: build -> pick lot -> quantity -> review -> sale; the wizard already supports back/next/confirm by keyboard (`action-dialog.tsx:133-211`).
- Quality and aging are text plus bar, never colour alone: `Grade A`, `12 of 90 days aged`, `amber: 20 days left`.
- Units: `kg`, `kg/day`, `$/kg`, `$`, days; the yield reads "three hundred sixty kilograms cured from five hundred".
- The numeric kg input mirrors the slider, and the lot list is a real list with product, grade, kg and value per row for screen readers (`processing-batch-wizard.tsx:127-156`).
- Reduced motion removes the shed/batch fill; the premium sale count-up ends on the exact value and is skippable (`juice.ts:7-23`; `global.css:216-219`).

## Player mental model and learnability

- **Prerequisites:** the student can read a raw lot (crop, kg, quality, age) and understands that processing turns one lot into another.
- **Likely misconception:** more kilograms in means more money out. The line keeps only 72%, so the preview must show in/out kg beside the premium value - `500 kg -> 360 kg at $30` beats `1,000 kg -> 720 kg at the same price` only if the input was premium.
- **First success:** run one premium raw lot through the line and sell the cured lot at $30/kg with the gross on the ticket.
- **Teaching order:** what quality means -> the 72% yield -> the 90-day shelf -> the premium price -> spoilage timing -> comparing with freezing.
- **Safe practice:** the first batch can be small, the dialog previews before commit, and the line card shows the 90-day clock without penalty until the player sells.

## Usability risks

- **Feeding the line a bulk lot** - prevention: the picker sorts by quality, tags premium lots and shows est. gross per lot; recovery: cancel before commit keeps the lot untouched, and the dialog shows what the premium lot would have earned.
- **Missing the 90-day shelf** - prevention: days-to-expiry on every lot card, amber at 20 and red at 5; recovery: a salvage sale reports kg and value lost, never a silent disappearance.
- **Expecting the $68,000 line to pay back fast** - prevention: the build confirm states the payback caution from 90 kg/day at $30/kg; recovery: the line card keeps cumulative margin beside capital spent.
- **Trusting the estimated gross as final** - prevention: `estimate` on the preview; recovery: the sale ticket reconciles estimate and actual line by line.

## Emotional experience and pacing

- **Before:** patient, craft-minded curiosity - which lot deserves the slow line?
- **During:** deliberate and calm; the small batch makes each choice feel considered.
- **After:** pride when the premium ticket prints; a mild, honest sting when a lot spoils.
- **Peak and ending:** selling the first premium lot is the peak; the season's margin review - did the slow line earn its space? - is the ending. Remove spreadsheet anxiety from that comparison by showing one plain sentence.

## Juice and feedback moments

- **Batch start** (level 2): the curing shed closes over the lot, the batch card fills, and the quality meter holds steady; reduced motion: instant status change; sound: soft fan hum, opt-in.
- **Premium sale** (level 3): the $30/kg ticket counts to the exact value with the premium delta against a commodity lot; reduced motion: final numbers with a highlight; sound: cash chime, opt-in.
- **Shelf-life warning** (level 1): the lot's expiry band turns amber at 20 days with the kg at risk in words; reduced motion: the same static text and colour; sound: none.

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
- [ ] The line's slow payback is shown honestly.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported.
- [ ] Quality carries through.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Quality development during curing, spoilage behaviour, lot minting and ids.
- Sale gates, lien checks and NAV.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - stable record kinds
  - typed manure/value-added/postharvest slices
  - line cards + aging ladder
- **Still open** (this report's own Gaps):
  - Curing has no identity: it is a record kind inside a regex-driven desk (`processing-desk.tsx:13-17`) whose hints show the same seven rows for every line (`95-132`). - _likely addressed - verify_ (wave: "stable record kinds")
  - The premium story is untold. Nothing contrasts the 72% small-batch line with the 97% volume line, and the $68,000 against 90 kg/day is never stated as a slow payback (`value-added-processing.ts:129-150`). - still open
  - Quality is not a first-class choice. The picker shows grade but does not sort by it or say which lots suit curing (`processing-batch-wizard.tsx:138-142`), so the "quality over volume" lesson has no surface. - still open
  - The preview cannot show `500 kg -> 360 kg` or `est. $10,800 gross`; it only echoes fields the lot already carries (`processing-plan.ts:142-147`), and the shelf row can pick an unrelated `days` field (`116-119`). - still open
  - The output lot's grade is the line grade `cured` for non-flower inputs (`value-added-processing.ts:944-952`), so the raw lot's quality survives only in the output value; the UI shows neither the source link nor the carried value, so "quality carries through" is invisible. - still open
  - The 90-day clock is a single 7-day alert (`observe-alerts.ts:2110-2190`) with no 20/5 ladder, no kg at risk and no "this lot will spoil" sentence. - still open
  - The batch cap is invisible until commit (`value-added-processing.ts:786-800`); an over-capacity attempt wastes a round. - still open
  - There is no reconciliation of the previewed gross against the sale ticket, which is the prompt's trust requirement. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
