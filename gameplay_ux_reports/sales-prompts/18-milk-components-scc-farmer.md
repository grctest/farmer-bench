# Milk components and SCC - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/18-milk-components-scc-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Dairy desk shows a tank-temperature gauge, cooler status, dump share and the withdrawal clock, and a `milk_test` tool returns fat, protein and SCC, but no milk check exists: SCC and components never reach the desk, and cold-chain hours, spoilage share and the milk-versus-block choice have no surface.

## What the prompt asks for

- A legible milk check: volume, butterfat, protein, other solids, SCC tier, grade and price per hundredweight.
- SCC taught as a herd-health signal with a price consequence, not a random tax.
- A tangible cold chain: tank temperature, hours out of range and the spoilage share that follows.
- Daily levers: milking hygiene, cow comfort, cooling, vet calls and culling.
- The two real outlets compared: sell raw milk versus make a storable block product.
- Every deduction on the statement, and a spoiled load that can never silently pay full price.
- A Dairy desk card, a bulk-tank card, a morning milk check preview and a cold-chain alert in the journal.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bulk tank card with temperature | partial | partial | partial | `HerdMilkRoom` gauge with band label (`components/game/dairy-desk.tsx:143-162`); bands are display-only (`game/dairy-plan.ts:3-41`); herd observation carries `tankTempC` (`observe.ts:1255-1310`). |
| Hours out of range | no | no | no | Only the instantaneous temperature is shown; no excursion clock. |
| Spoilage share | partial | no | no | `dumpShare` as a sentence (`dairy-desk.tsx:53-58,164-168`); not tied to hours or temperature. |
| SCC tier and value | no | partial | no | `scc` is returned by `milk_test` (`tools/registry/observability.ts:1570-1665`) but `DairyHerdRow` never reads it (`dairy-plan.ts:74-88`); glossary defines SCC (`game/glossary.ts:207-212`). |
| Milk check preview with components | no | partial | no | `milk_test` returns fat, protein, SCC and residue as tool output; no statement build-up or `$/cwt`. |
| Grade multiplier | no | no | no | Engine `milkGrade` (premium/standard/utility) (`engine/dairy-operations.ts:757-780`); never projected. |
| Price per cwt | no | no | no | Engine component pricing (`dairy-operations.ts:1232-1300`); no UI. |
| Herd health card with SCC trend | no | no | no | No SCC trend; mastitis treatment exists as a `manage_dairy` action (`animal-care.ts:1903-2100`). |
| Cold-chain alert | no | no | no | No journal alert for temperature excursions; tank gauge only. |
| Milk versus block comparison | no | no | no | Processing batches exist (`processing-desk.tsx`), no dairy comparison. |
| Buyer card | no | no | no | Counterparties appear generically (`market-depth.tsx:252-379`); no dairy buyer terms. |
| Withdrawal block shown | yes | partial | partial | Badge and sentence (`dairy-desk.tsx:60-77,131-140,197-203`); `blocked` from the herd observation (`dairy-plan.ts:43-67`). |
| Dump / spoiled-load guard | partial | partial | no | `dumpShare` displayed; the engine blocks sale at high SCC or warm tank (`dairy-operations.ts:782-840`); no explicit dump action or loss preview. |
| Empty state | yes | n/a | n/a | "No milking herd yet..." (`dairy-desk.tsx:17-18,277-278`). |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview or transcript covers part of it; no = nothing in that mode.

## Gaps

- The milk check does not exist. `milk_test` (`observability.ts:1570-1665`) returns `bulkScc`, `milkFatPct`, `milkProteinPct`, residue screen, tank and dumped pounds - and the Dairy desk ignores every component because `DairyHerdRow` only reads tank, dump share, cooler, lactation, calving, product units and health (`dairy-plan.ts:74-88`).
- SCC has thresholds and a price effect in the engine (`MILK_SCC_THRESHOLDS` 200/250/400 at `dairy-operations.ts:1172-1176`, applied in `milkSettlementMultiplier` `:1232-1290`), but SCC is never shown as a tier or a trend, so the student cannot connect mastitis to money.
- The tank gauge is honest about its limits (`dairy-desk.tsx:156-160` says the engine's dump and sale rules remain the authority) but it shows no hours out of range, no capacity, no overflow warning and no spoilage share by excursion.
- `bulkTankOccupancyLitres` and the 2,000 L capacity exist in the engine (`dairy-operations.ts:524,557-590`) but are not projected, so the tank cannot warn before it overflows.
- Withdrawal is the best-handled part of the feature (badge, sentence, blocked sale), but there is no countdown calendar and no link from the block to the treatment that caused it.
- Mastitis is an action button; there is no herd-health card with high-SCC cows, treatment, cull and the expected price effect.
- The milk-versus-block route has no comparison, no processing time or fee preview, and no storage risk for the block.
- A cold-chain break produces no alert: the journal has no temperature incident entry, and the day recap tracks only cash, inbox, alerts and deadlines (`feedback.ts:8-18`).

## Proposed UX

- **Bulk tank card** (Holdings and Dairy desk): volume / capacity in litres, temperature gauge with the safe band and a numeric value, hours out of range, grade chip, and `Sell` / `Dump` actions. A warm tank shows the spoilage share estimate beside the temperature, not after it.
- **Milk check preview** (Dairy desk, morning): a build-up in ledger form - pounds of milk x base price, butterfat +/-, protein +/-, other solids, SCC adjustment with tier, grade multiplier, hauling, net per cwt and total - each line with its unit and an `estimate` tag until pickup settles it.
- **SCC trend**: a simple chart with the tier bands (elevated, mastitis, limit), the herd events that moved it, and a `Treat`/`Cull` button that opens the herd action with the expected price effect.
- **Cold-chain alert card** in the journal: a timeline of excursions with the estimated spoilage share and two actions, `Dump` or `Sell at a discount`, each with the loss previewed.
- **Herd health card**: cows with high SCC, a treatment option with cost and withdrawal, a cull option with the price effect, and a link to the vet service.
- **Milk versus block**: two columns, immediate milk value versus block value after processing time and fees, with the storage risk noted; the block action previews the same numbers.
- **Buyer card**: co-op or processor, standing, pickup schedule and contract terms, with the next pickup window.
- **Statement after pickup**: the same build-up with settled values, the spoilage/dump line if any, and a note on which component or penalty moved versus the preview.
- **Empty state**: "No milk in the tank. Milk the herd or check the milking schedule."

Primary flow: morning tank card -> milk check preview (components, SCC tier, grade, net/cwt) -> fix cooling or treat a cow or decide to sell, make block or dump -> confirm with the loss or gain preview -> statement with each line -> journal entry and next pickup.

## Data and server needs

- Project dairy herd components and SCC into the herd observation or a dairy desk slice: `scc`, `milkFatPct`, `milkProteinPct`, tank capacity and occupancy, hours out of range. The engine already computes them (`dairy-operations.ts:1160-1300`, `observe-views.ts:4705`).
- Add a `milkCheckPreview` projection with the component lines, SCC adjustment, grade multiplier, hauling and net - built from the single settlement multiplier so the preview and the statement cannot diverge.
- Expose the SCC tier thresholds and the price effect as labelled fields, not raw multipliers.
- Project a cold-chain excursion record (start, end, max temperature, estimated spoilage share) and post it as an alert.
- Project tank occupancy and capacity for the overflow warning (`dairy-operations.ts:557-590`).
- Add block processing economics to the dairy slice (time, fees, storage risk).
- Keep component prices, grade rules and SCC tables server-side.

## Accessibility

- The temperature gauge has a numeric value and a text status; it is a native progress element with `aria-valuetext` (`game-ui.tsx:77-85`).
- Components always show units (`%`, `lb`, `$/cwt`) and the same precision.
- SCC tiers are words plus numbers ("elevated, 340k"), not a colour band alone.
- The statement is a real table with headers and a keyboard path; each line is announced.
- Reduced motion disables the gauge animation; the numbers remain.
- The heat/cold chain state is text, never a colour-only badge.

## Player mental model and learnability

- **Prerequisites:** the student milks a herd and knows milk goes to a bulk tank.
- **Likely misconception:** volume alone sets the price, or the milk is fine if it looks fine. The check preview must itemize components and SCC, and the tank card must show temperature and hours out of range.
- **First success:** read a milk check preview line by line, then fix a cooling excursion before pickup and watch the spoilage estimate drop.
- **Teaching order:** tank and pickup -> the check build-up -> SCC tier -> cold-chain alert -> milk versus block. The block route appears only after a clean check.
- **Safe practice:** the check preview is read-only, a dump decision shows the loss before confirmation, and a `Practice, unranked` run lets the student dump a load and see the statement without a ranked loss.

## Usability risks

- **Letting the tank warm past the safe band** - prevention: the tank card shows temperature, hours out of range and the grade effect; recovery: repair or cool, or choose dump versus discounted sale with the loss itemized.
- **Reading SCC as a random tax** - prevention: the SCC trend ties tiers to herd events and the check preview shows the adjustment line; recovery: treat or cull from the herd card with the expected price effect.
- **Assuming a spoiled load still pays** - prevention: the cold-chain alert posts the spoilage share immediately; recovery: the statement cannot pay full price for a spoiled load - the deduction line appears.
- **Trust risk - the preview and the statement disagree** - prevention: one component/SCC multiplier feeds both, and the preview is labelled an estimate with its assumptions; recovery: the statement shows the settled lines and the delta from the preview, attributed.

## Emotional experience and pacing

- **Before:** the morning routine - tank, cows, pickup.
- **During:** attentiveness; the cold chain is a real-world worry made legible, not a jump scare.
- **After:** relief at a clean check, or a clear loss with a cause.
- **Peak and ending:** the milk check preview is the peak; the statement after pickup is the ending. Remove shame - a penalty is attributed to SCC or temperature, not to the player.

## Juice and feedback moments

- **Tank gauge** (level 1): temperature with the safe band and the numeric value; reduced motion: number only; sound: none.
- **Cold-chain alert** (level 2): the timeline shows the excursion and the spoilage share with two actions; reduced motion: static alert; sound: one soft alarm, opt-in.
- **Milk check settled** (level 2, level 3 at the first premium grade): the statement lines reveal in order to the net, and a grade chip lands; reduced motion: full statement; sound: none.
- **AI cockpit dairy decision** (level 0-1): the model reading components, SCC and temperature and choosing sell, block, dump or vet appears as static chips with the `AI` autonomy label; no mascot, no celebration; sound: none.

## Open questions

- Do students connect SCC to mastitis without a named cow event?
- Is making block ever the right call in the first dairy year?
- How much tank detail is useful before it becomes a dashboard?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The milk check preview itemizes components, SCC, grade, hauling and net.
- [ ] A cold-chain break shows the spoilage estimate before the player sells or dumps.
- [ ] SCC changes show a cause and a trend, not just a number.
- [ ] Milk and block are both presented as saleable routes with their costs.
- [ ] A spoiled load cannot silently pay full price.
- [ ] The same seed produces the same components, SCC and settlement.

## Core dependencies (out of scope)

- The component pricing, grade multiplier and SCC price adjustment reaching the live sale.
- The spoilage share from cold-chain breaks and whether it reduces settled cash.
- Herd-health and milk-production models that set components and SCC.
- Block processing economics and storage.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The milk check does not exist. `milk_test` (`observability.ts:1570-1665`) returns `bulkScc`, `milkFatPct`, `milkProteinPct`, residue screen, tank and dumped pounds - and the Dairy desk ignores every component because `DairyHerdRow` only reads tank, dump share, cooler, lactation, calving, product units and health (`dairy-plan.ts:74-88`).
  - SCC has thresholds and a price effect in the engine (`MILK_SCC_THRESHOLDS` 200/250/400 at `dairy-operations.ts:1172-1176`, applied in `milkSettlementMultiplier` `:1232-1290`), but SCC is never shown as a tier or a trend, so the student cannot connect mastitis to money.
  - The tank gauge is honest about its limits (`dairy-desk.tsx:156-160` says the engine's dump and sale rules remain the authority) but it shows no hours out of range, no capacity, no overflow warning and no spoilage share by excursion.
  - `bulkTankOccupancyLitres` and the 2,000 L capacity exist in the engine (`dairy-operations.ts:524,557-590`) but are not projected, so the tank cannot warn before it overflows.
  - Withdrawal is the best-handled part of the feature (badge, sentence, blocked sale), but there is no countdown calendar and no link from the block to the treatment that caused it.
  - Mastitis is an action button; there is no herd-health card with high-SCC cows, treatment, cull and the expected price effect.
  - The milk-versus-block route has no comparison, no processing time or fee preview, and no storage risk for the block.
  - A cold-chain break produces no alert: the journal has no temperature incident entry, and the day recap tracks only cash, inbox, alerts and deadlines (`feedback.ts:8-18`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
