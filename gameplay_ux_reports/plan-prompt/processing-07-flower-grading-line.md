# Flower grading line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-07-flower-grading-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Florist bench already shows the flower grade mix, per-lot vase life and cooler readings, a cull tray, the buyer's cull rule and an enterprise budget (`florist-bench.tsx:53-542`), and a `flower_grading` postharvest line plus bouquet, wreath and dried-flower processing lines exist (`postharvest.ts:96-104`, `value-added-processing.ts:154-218`), but there is no grading table with per-bunch grade reasons, no packing or bouquet recipe flow, no per-grade price board, and no per-batch labour, energy or packaging cost.

## What the prompt asks for

- A complete flower chain: fresh intake, grading, cooling, packing, optional bouquets, pricing and sale to a florist.
- Grades florist A/B/C/cull derived from stems and bunches, never typed by the player or a caller; the reason for each grade shown as text.
- Cooling and packing presented as preserving quality, with the decay each step prevents made visible.
- A trustworthy source-set price per grade; no caller price anywhere.
- Bunch hold life and decay on the line; labour, energy and packaging costs visible per batch.
- The line contributes to NAV and has resale value.
- Honesty about unbuilt pieces: "Coming soon - research in progress", disabled, never a fake success.
- Forms use bunch pickers (crop, grade, stems, age), a whole-number stems/bunches field bounded by batch and cooler capacity with a unit chip, pack-size and recipe selects, and defaults at the first usable grade mix.
- In-dialog receipts with grade stamps and reasons, itemized cost lines and the updated A/B/C/cull summary, "Next step" and "Done".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fresh intake of flower bunches | partial | partial | no | storage flower lots projected (`florist-bench.tsx:64-66`); no intake form |
| Grade A/B/C/cull from persisted quality | partial | partial | no | grade mix bar `164-180`; per-lot `flowerGrade` badge `243`; no reason line |
| Grade reason as text ("long stems, no blemish -> A") | no | no | no | only attribute list `225-238`, `279-286` |
| Grade stamping action | no | no | no | grades are engine-set; no stamp verb |
| Cooler preserves grade, capacity, temperature | partial | partial | no | `381-446`; temperature/RH from lots `89-101` |
| Cooler decay rate shown | no | no | no | `NotPublished` `442-445` |
| Warm-too-long reason ("sat warm 2 days") | partial | partial | no | wilting count `384-389`; no warm days |
| Pack and bouquet with inputs, costs, margin | partial | partial | no | ornamental lines in `value-added-processing.ts:154-218`; compare gross only `457-492`; margins `NotPublished` `536-539` |
| Price board by grade, read-only | partial | partial | no | one market price per product `273-277`; ladder haircuts `NotPublished` `493-498` |
| Buyer acceptance rules (cull never premium) | yes | yes | no | `531-535`; `flowerSaleGate` `flower-plan.ts:27-70` |
| Shelf-life strip per grade, decay curve | partial | partial | no | vase life per lot `247-264`; min per grade `447-456`; no curve |
| Cost panel: labour, energy, packaging per batch | partial | partial | no | enterprise totals only `189-194` |
| Line card: cooler, bunches per grade, oldest age, next action | partial | partial | no | bench header `146-163`; no per-line card |
| Cull honesty and lower outlet | yes | yes | no | cull tray `319-380`; action buttons `345-370` |
| Empty state | no | n/a | n/a | bench returns `null` with no lot and no crop `70-72` |
| Unimplemented step disabled with "Coming soon" | partial | partial | no | `NotPublished` with reasons `442-445`, `493-498`, `536-539`; no disabled step list |
| NAV/resale value shown once | no | no | no | no flower line NAV line |
| AI cockpit: grade distribution, cooler, shelf, cost, margin | partial | no | partial | budget and mix on the bench; no trace row in `decision-trace.ts` |

Legend: **yes** = the surface exposes the requirement with real state end to end; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- There is no grading table: lots are a flat list with a grade badge and an attribute sentence (`florist-bench.tsx:222-286`), so a bunch never shows why it is A rather than B, and no stamp action exists.
- The price ladder is largely withheld: one market price per product (`273-277`) and `Price ladder` marked not published (`493-498`), so the player cannot see what an A bunch is worth over a C one.
- Packing and bouquet economics stop at gross: the compare strip excludes wrapper and labour (`486-489`) and the margin block is not published (`536-539`).
- Cooler decay is invisible: the decay rate is not projected (`442-445`) and a wilting bunch shows no "sat warm" explanation, only a count (`384-389`).
- The enterprise budget aggregates labour, cooler, packing and cull loss (`189-194`) but no per-batch cost line exists, so a single bouquet's margin cannot be checked.
- No intake step: bunches arrive from harvest with no freshness check surface and no "only fresh bunches accepted" rule.
- The `flower_grading` postharvest line has no line card of its own; if built it appears only as a row in the Packhouse list (`processing-desk.tsx:519-535`).
- There is no NAV or resale line for the flower line or cooler.
- Guided Farm never offers a flower-processing suggestion, Inbox card or tutorial beat; `suggestions.ts:100-461` has no flower branch.
- The honest-unimplemented pattern is a reason sentence (`NotPublished`), not a disabled action that keeps its place and lists what works today.
- No grading or packing crew duty exists in `automation-plan.ts`.

## Proposed UX

- **Line card at the top of the bench**: `120 bunches in · A 46 · B 38 · C 24 · cull 12`, cooler `4 °C · 92% RH · holding`, oldest bunch `6 days old`, `Labour $X/day · energy $Y/day`, and a next-action sentence.
- **Grading table as a list**: one row per bunch or bunch group - `A [shape] · 40 stems · 45 cm · turgor 88% · no blemish` with the reason as a sentence (`long stems, no blemish -> A`), a stamp button, and a running A/B/C/cull summary bar that ticks when a stamp lands.
- **Cooler panel**: temperature, capacity, hold life, `Cooling slows decay - it never upgrades grade`, the decay the cooler prevented today as a number, and a warm warning naming days warm and grades lost.
- **Price board**: `A $X/bunch · B $Y · C $Z · cull $W` read-only, with the buyer's rule in plain words and the source of each price (`market register`, `settlement input`).
- **Packing and bouquet bench**: pack-size and recipe selects (never free text), inputs by grade, wrapper cost, labour, and `Est. margin` labelled estimate; disabled recipes say why (`needs 12 A-grade stems, you have 8`).
- **Shelf-life strip**: per grade, days remaining and the decay curve as a simple descending line with text values.
- **Cost panel**: per-batch labour, cooling energy and packaging itemized, with the total reconciled after the run.
- **Cull tray**: already good - keep it and add `why cull` beside each row.
- **Honest unbuilt steps**: a disabled row `Bouquet brand margin - coming soon, research in progress` that stays visible and links to what works today.
- **NAV chip**: `Line and cooler on the books: $X · resale $Y` shown once.
- **Guided hooks**: Inbox `Bunches are wilting - cool them now`, suggestion `Florist A bunch - sell premium`, tutorial intake -> grade -> cool -> sell one bunch.
- **Primary flow**: harvest -> bench -> grade list -> stamp -> cooler -> price board -> sell to florist -> receipt; then pack, then bouquet.
- **AI cockpit** gets a flower trace row: bunches in, grade distribution, cooler state, cost split, sale gate and margin.

## Data and server needs

- Publish the grade reason inputs per lot (stem length, bloom count, turgor, damage already exist) as a derived reason or a documented rule table so the UI can explain a grade without inventing it.
- Project the cooler decay rate and days-warm per lot (`florist-bench.tsx:442-445`).
- Project per-grade settled prices and the ladder haircuts (`493-498`), or state the source of the single market price.
- Project bouquet and packing recipes (inputs by grade, wrapper cost, output grade and value) so a margin can be shown.
- Project per-batch labour, energy and packaging costs, not only enterprise totals.
- Add a flower-line NAV and resale contribution.
- Add a disabled-step projection so unbuilt steps keep their place with a reason.
- Add flower-specific language entries and a grading/packing duty in `automation-plan.ts`.

## Accessibility

- The grading-table list view is the keyboard path: each bunch row is focusable with grade and reason read aloud, stamp actions are Enter/Space, and Escape closes any step dialog with focus returned to its row.
- Grades use letters plus shapes plus colour, never colour alone; the summary bar has a text equivalent.
- Units always written: bunches, $/bunch, $, days, °C; tabular numerals on every count.
- All decay and cost changes are announced as text; reduced motion turns wilting animation into static text and the bouquet settle into a final card.
- At 360 px the table collapses to the list view with no horizontal overflow; stamp and cooler controls are 44 px; axe is clean on the line card, grading table and sale panel; accessible names match visible grade letters and price text.

## Player mental model and learnability

- **Prerequisites:** the student knows a lot can carry a grade, that a price can depend on it, and that cut flowers are perishable.
- **Likely misconception:** a grade is a label you can set. Grades come from stem quality, so the table shows the reason and never offers a grade field.
- **First success:** grade one bunch, cool it, and sell it at the florist A price with the grade reason visible.
- **Teaching order:** intake freshness, grade reasons, cooling, packing, bouquet making, then the price board and buyer rules.
- **Safe practice:** the first harvest is small and the cooler slows decay, so a beginner loses at most one grade while learning.

## Usability risks

- **Leaving bunches warm** - prevention: the wilting warning and the cooler panel state the decay cost in grades; recovery: cool now and report how many grades were lost.
- **Expecting cull to sell at premium** - prevention: the price board shows buyer acceptance by grade; recovery: a lower outlet or compost, with the reason explained.
- **Reading "Coming soon" as a bug** - prevention: the step stays disabled with `Coming soon - research in progress` and points at the available steps; recovery: the line card lists what can be done today.
- **Treating the bouquet margin preview as final** - prevention: label it estimate and itemize labour, energy and wrapper cost; recovery: the receipt reconciles each cost line.
- **A wilting bunch with no visible reason** - prevention: the hold-life strip shows days remaining and `sat warm 2 days` as text, not colour alone; recovery: cool now and report the grades lost.
- **A missing price read as zero** - prevention: an unpriced grade shows `price not published`, never $0; recovery: the board names where the price will come from.

## Emotional experience and pacing

- **Before:** tactile delight - a grading table full of colour.
- **During:** focused sorting; each grade stamp is a small judgment.
- **After:** pride in the A-grade share; honest disappointment in the cull pile.
- **Peak and ending:** the first bouquet sale is the peak; the weekly grade-mix and waste review is the ending. Remove the tedium of handling every stem one by one.

## Juice and feedback moments

- **Grade stamp** (level 2): the stamp lands on the bunch with its reason line and the A/B/C/cull summary ticks; reduced motion: instant stamp and text; sound: soft stamp, opt-in.
- **Cooler engage** (level 1): the temperature ticks down and the decay note visibly slows; reduced motion: static values; sound: none.
- **Bouquet completed** (level 3): stems gather into the wrap and the margin settles on its final value; reduced motion: the finished bouquet card appears; sound: ribbon pull, opt-in.
- **Wilting warning** (level 1): a bunch's hold-life strip shrinks with a text reason; reduced motion: text only; sound: none.

## Open questions

- Should grading be automatic with an inspection option, or manual for every bunch?
- Which bouquet recipe teaches margin without demanding a spreadsheet?
- How do we make cull feel fair rather than punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can take fresh bunches through grading, cooling, packing and sale without JSON.
- [ ] Grades A/B/C/cull come from stem quality and are explained, never typed in.
- [ ] No screen offers a price input; every price is read-only.
- [ ] Cooling slows decay; packing preserves grade.
- [ ] Bouquet economics show inputs, costs and output value.
- [ ] Labour, energy and packaging costs are itemized.
- [ ] The line has resale/NAV value shown once.
- [ ] Unimplemented steps are honestly disabled, not faked.
- [ ] Cull cannot reach the premium florist outlet.
- [ ] Packing and bouquet dialogs preview the grade mix, costs and estimated margin before confirm, labelled "estimate".
- [ ] Each step ends in an in-dialog receipt with itemized costs and the updated grade mix, in one shell across intake, grading, cooler and sale.
- [ ] At 360 px the list view has no horizontal overflow, targets are 44 px, axe is clean, and a test names the cull-to-premium rejection.
- [ ] An unimplemented step stays visible, disabled with `Coming soon - research in progress`, and a wilting bunch shows its days and warm-days reason as text.

## Core dependencies (out of scope)

- Stem-quality derivation, grade rules, decay rates and the per-grade price table.
- Bouquet, wreath and dried-flower recipe economics and output values.
- Labour/energy/packaging cost model, NAV/resale, and the florist buyer outlet.
