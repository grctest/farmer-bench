# Flower grading line - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/processing-07-flower-grading-line.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Florist bench already shows the flower grade mix, per-lot vase life, attribute sentence, cooler readings, a cull tray with real actions, the buyer's cull rule and an enterprise budget (`florist-bench.tsx:55-538`), the florist grade ladder with its haircuts is now projected and rendered when present (`flower-enterprise.ts:948-951`; `protocol.ts:3569-3573`, `3612-3617`; `florist-bench.tsx:489-526`), and a `flower_grading` postharvest line plus bouquet, wreath and dried-flower processing lines exist (`postharvest.ts:91-101`; `value-added-processing.ts:157-195`). What is still missing: a grading table with a reason per bunch and a stamp action, an intake step, a packing/bouquet recipe flow with itemized costs, per-grade settled prices, per-batch labour/energy/packaging lines, a line card, NAV/resale, disabled "Coming soon" steps and Guided hooks.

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
| Fresh intake of flower bunches | partial | partial | no | storage flower lots listed `florist-bench.tsx:64-68`; no intake form; the cooler hold exists as `manage_storage action=hold_flowers` (`action-fields.ts:194`; `storage.ts:1758`) and is only named in `flower-enterprise.ts:966` |
| Grade A/B/C/cull from persisted quality | partial | partial | no | mix `florist-bench.tsx:78-83`, `160-176`; per-lot badge `239`; rule is engine-only `flower-quality.ts:56-80` |
| Grade reason as text ("long stems, no blemish -> A") | no | no | no | attribute list only `florist-bench.tsx:221-234`, `275-282` |
| Grade stamping action | no | no | no | grades are engine-set; no stamp verb in the bench; the `flower_grading` line is a packhouse row only `processing-desk.tsx:520-536` |
| Cooler preserves grade, capacity, temperature | partial | partial | no | `florist-bench.tsx:377-442`; temperature/RH from lots `90-99` |
| Cooler decay rate shown | no | no | no | `NotPublished` `florist-bench.tsx:438-441`; no decay field in `protocol.ts` |
| Warm-too-long reason ("sat warm 2 days") | partial | partial | no | wilting count `florist-bench.tsx:84-89`, `380-385`; no warm days |
| Pack and bouquet with inputs, costs, margin | partial | partial | no | ornamental lines `value-added-processing.ts:157-195`; gross compare `florist-bench.tsx:453-488`; margins `NotPublished` `532-535` |
| Price board by grade, read-only | partial | partial | no | one market price per product `florist-bench.tsx:269-273`; haircut ladder `489-526`; no per-grade dollar price |
| Buyer acceptance rules (cull never premium) | yes | yes | no | `florist-bench.tsx:527-531`; `flower-plan.ts:28-116`; engine cull handling `market-channels.ts:709-739`, `763-795` |
| Shelf-life strip per grade, decay curve | partial | partial | no | vase life per lot `florist-bench.tsx:243-260`; min per grade `121-130`, `443-452`; no curve |
| Cost panel: labour, energy, packaging per batch | partial | partial | no | enterprise totals only `florist-bench.tsx:177-215` |
| Line card: cooler, bunches per grade, oldest age, next action | partial | partial | no | bench header `142-159`; no per-line card; `flower_grading` row only `processing-desk.tsx:520-536` |
| Cull honesty and lower outlet | yes | yes | no | cull tray `florist-bench.tsx:315-376`; `flower-cull-tray.ts:49-79`, `121-141` |
| Empty state | no | n/a | n/a | bench returns `null` with no lot and no crop rows `florist-bench.tsx:72-74` |
| Unimplemented step disabled with "Coming soon" | partial | partial | no | `NotPublished` with reasons `florist-bench.tsx:438-441`, `489-494`, `532-535`; no disabled step list |
| NAV/resale value shown once | no | no | no | no flower line NAV line; NAV is a generic global figure `finance-plan.ts:399-431` |
| AI cockpit: grade distribution, cooler, shelf, cost, margin | partial | no | partial | budget and mix on the bench; `decision-trace.ts:94-101`, `175-246` groups by domain only |

Legend: **yes** = the surface exposes the requirement with real state end to end; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- There is no grading table: lots are a flat list with a grade badge and an attribute sentence (`florist-bench.tsx:222-286`), so a bunch never shows why it is A rather than B, and no stamp action exists.
- (partially fixed) The price ladder is no longer wholly withheld: the engine publishes each grade's haircut (`flower-enterprise.ts:948-951`), the protocol declares it (`protocol.ts:3569-3573`, `3612-3617`), and the bench renders a table when present (`florist-bench.tsx:489-526`). But it carries no per-grade dollar price, the lot row still shows one product-level market quote (`269-273`), and the sale gate still reports settlement price as not published (`flower-plan.ts:97-103`).
- Packing and bouquet economics stop at gross: the compare strip excludes wrapper and labour (`florist-bench.tsx:482-485`) and the margin block is not published (`532-535`).
- Cooler decay is invisible: the decay rate is not projected (`florist-bench.tsx:438-441`) and a wilting bunch shows no "sat warm" explanation, only a count (`380-385`).
- The enterprise budget aggregates labour, cooler, packing and cull loss (`florist-bench.tsx:177-215`) but no per-batch cost line exists, so a single bouquet's margin cannot be checked.
- No intake step: bunches arrive from harvest with no freshness check surface and no "only fresh bunches accepted" rule.
- The `flower_grading` postharvest line has no line card of its own; if built it appears only as a row in the Packhouse list (`processing-desk.tsx:520-536`).
- There is no NAV or resale line for the flower line or cooler.
- Guided Farm never offers a flower-processing suggestion, Inbox card or tutorial beat (`suggestions.ts:103-461`; `tutorial.ts:104-174`); a flower expiry Night notice does exist (`flower-enterprise.ts:972`, `1007-1018`).
- The honest-unimplemented pattern is a reason sentence (`NotPublished`), not a disabled action that keeps its place and lists what works today.
- No grading or packing crew duty exists in `automation-plan.ts`.
- (new) The "Packing lines · 100 kg of flower input" strip is a fixed 100 kg hypothetical, not the selected lot (`florist-bench.tsx:453-458`), so it never shows what the player's actual bunch lot would earn.
- (new) The per-lot price is a generic market quote keyed by product (`florist-bench.tsx:75-77`, `220`, `269-273`), not the grade-adjusted price, so an A lot and a cull lot can print the same figure beside different grade badges.
- (new) The sale gate treats cull as a `warn` (`flower-plan.ts:77-83`) while the buyer rule says the sale is refused (`florist-bench.tsx:527-531`) and the engine force-disposes a cull lot sent to a non-cull outlet (`market-channels.ts:709-739`, `763-795`); a warning understates a hard, lot-removing outcome.
- (new) The bench hides entirely when there are no flower lots and no enterprise crop rows (`florist-bench.tsx:72-74`), so a player who just built the flower line or cooler gets no card and no explanation.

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

- Publish the grade reason inputs per lot (stem length, bloom count, turgor, damage already exist) as a derived reason or a documented rule table so the UI can explain a grade without inventing it; the thresholds live only in `flower-quality.ts:56-80`.
- Project the cooler decay rate and days-warm per lot (`florist-bench.tsx:438-441`).
- Project per-grade settled prices; the haircuts now exist (`protocol.ts:3569-3573`, `3612-3617`) but not the dollar prices.
- Project bouquet and packing recipes (inputs by grade, wrapper cost, output grade and value) so a margin can be shown.
- Project per-batch labour, energy and packaging costs, not only enterprise totals (`florist-bench.tsx:177-215`).
- Add a flower-line NAV and resale contribution.
- Add a disabled-step projection so unbuilt steps keep their place with a reason.
- Add a grading/packing duty in `automation-plan.ts` and a flower-specific language entry for the hard cull block.

## Accessibility

- The grading table does not exist, so its list-view keyboard path does not exist either: the bench lot list is a plain `ul`/`li` (`florist-bench.tsx:217-314`) with no focusable row; the focusable pieces are the per-lot sale-gate `<details>` summary (`300-309`), the cull buttons (`347-364`) and the cooler/sale buttons (`414-434`).
- Grades use words plus a colour bar, and the text line beside the mix bar repeats the counts (`florist-bench.tsx:163-174`), so colour is not the only carrier.
- Units are written: bunches, `$`/unit, days, °C, % RH (`florist-bench.tsx:240-267`, `448`).
- Reduced motion: the bench has no wilting animation to disable; the `NotPublished` blocks are static.
- 44 px targets are not met: the cull and cooler buttons are `size="sm"` (h-7 = 28 px; `button.tsx:25`; `florist-bench.tsx:349-363`, `414-434`).
- 360 px overflow and axe-clean cannot be verified statically, and no test names the cull-to-premium rejection; the only flower UI test is the cull tray (`flower-cull-tray.test.ts:27-125`).

## Player mental model and learnability

- **Prerequisites:** the student knows a lot can carry a grade, that a price can depend on it, and that cut flowers are perishable.
- **Likely misconception:** a grade is a label you can set. Grades come from stem quality, so the table shows the reason and never offers a grade field.
- **First success:** grade one bunch, cool it, and sell it at the florist A price with the grade reason visible.
- **Teaching order:** intake freshness, grade reasons, cooling, packing, bouquet making, then the price board and buyer rules.
- **Safe practice:** the first harvest is small and the cooler slows decay (`flower-quality.ts:149-210`), so a beginner can learn the chain before a lot is lost.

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
- Is the haircut ladder enough to teach grade value when no per-grade dollar price is shown?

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

- Stem-quality derivation, grade rules, decay rates and the per-grade price table (`flower-quality.ts:56-80`, `149-210`).
- Bouquet, wreath and dried-flower recipe economics and output values (`value-added-processing.ts:157-195`).
- Labour/energy/packaging cost model, NAV/resale, and the florist buyer outlet (`flower-enterprise.ts:927-968`).
