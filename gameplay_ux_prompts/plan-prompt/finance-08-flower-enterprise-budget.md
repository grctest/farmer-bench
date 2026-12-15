# Flower enterprise budget - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-08-flower-enterprise-budget.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You run a small flower business, not a grain elevator with petals. You cut stems, grade bunches, keep them cool, pack them, sell what the market will actually buy, and see at the end of the week whether the enterprise made money. The goal is the "oh, that's why grade C loses money" moment: a per-bunch margin you can read, trust and improve.

## Goals

- Teach the difference between gross revenue and net margin, one bunch at a time.
- Make every cost of a cut visible: seed and plugs, fertility, cutter hire, per-cut labour, cooler nights, grading and packing, packaging and cull.
- Respect demand: the florist can only buy so many bunches, and unsold bunches still cost money.
- Show what a flower enterprise owns - the cooler, the grading line - and how those assets count in NAV.
- Reward stewardship: better grades, less cull, smarter cutting and cooler discipline all improve the bottom line.

## Where it appears

- **Guided Farm:** a `Flower enterprise` card with three tabs - `This week`, `Season to date`, `Per crop`. The card is also a chore group: `Plan a cut`, `Harvest flowers`, `Grade and pack`, `Sell bunches`. Margin changes appear in the `Journal` and a weekly `Enterprise report` in the `Inbox`.
- **Manual:** `More tools` -> `Crops` / `Markets` -> flower actions, using schema forms with crop, field, grade and bunch-count pickers. The `Enterprise` view is read-only and links to each contributing ledger line.
- **AI cockpit:** an `Enterprise analyst` panel with per-cut revenue, costs, cull share, demand headroom and net margin, plus a replay of the model's decisions that changed them.

## Core loop

1. The player sees `Flowers: 120 bunches ready - demand headroom 80 - last week margin 12%`.
2. They open the card and check the demand meter and the cost stack before cutting.
3. They choose `Plan a cut` (how many stems, which field, which cooler slot), confirm the labour and cooler cost preview.
4. After harvest they `Grade and pack`; the game assigns grades A, B, C and cull and shows the split.
5. They `Sell bunches`; the ticket shows grade prices, demand cap, packaging and net.
6. The weekly report shows the margin bridge: revenue - seed - fertility - labour - cooler - packing - cull = net. Next week they act on it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plan a cut | Flower enterprise > `Plan a cut` | Crop, field strip, stem count, crew | Preview of expected yield, labour hours, cooler space; confirms a harvest work order |
| Harvest flowers | Chore group or work order | Cut id, crew | Produces graded lots and books per-cut labour |
| Grade and pack | Chore group | Lot, grade mix, packaging | Books packing cost and moves lots to the cooler |
| Sell bunches | Flower enterprise or Market > florist | Lot, grade, buyer, quantity | Demand-capped ticket with net proceeds |
| Buy cooler capacity | Enterprise > Assets | Size, install | Adds cooler asset and capacity; affects NAV |
| Schedule cooler nights | Enterprise > Assets | Nights, temperature band | Books cooler operating cost and protects quality |
| Review margin bridge | Enterprise report | Week or season | Visual bridge with `Why?` on every bar |
| Set demand alert | Demand meter | Threshold | Inbox warning before cutting into a full market |

- Stem count is bounded by standing stems and defaults to what demand and cooler space can take, and the grade mix is a bounded set of percentages that must sum to 100; field strip, cooler slot and buyer are named pickers, never ids.

## Screens and panels

- **Enterprise header:** `Net margin this week`, `Season to date`, `Bunches sold`, `Cull share`, each with a small trend arrow.
- **Bunch flow strip:** cut -> graded -> cooled -> packed -> sold, with counts at each step so losses are visible.
- **Grade board:** A, B, C and cull with colour, name, count and price. Clicking a grade shows what makes that grade and what it can be used for.
- **Cost stack:** horizontal bars for seed/plugs, fertility, cutter hire, per-cut labour, cooler nights, grading/packing/packaging and cull. Each bar has an amount and a `% of revenue`.
- **Demand meter:** `Florist demand left this week: 80 bunches`. Turns amber near the cap and red at it, with a note that unsold bunches still cost cooling and may be culled.
- **Margin bridge:** revenue at the top, each cost as a step down, net at the bottom; the bridge itself is the lesson.
- **Per-crop tab:** one row per flower crop with bunches, grade mix, margin per bunch and margin per acre.
- **Assets panel:** cooler and grading line with value, condition and `Counts in NAV` label.
- **Weekly report:** a printable card with a short written summary, three `What helped` and three `What hurt` bullets.
- **Empty state:** "No flower enterprise yet. Flowers sell by the bunch, need cooling and grading, and have their own costs. Start a flower enterprise."

## Feedback and consequences

- **Before a cut:** expected stems, expected grade mix, labour hours, cooler space needed, estimated cost and estimated net at three price points. The demand headroom is always in the preview.
- **After harvest:** per-cut labour and hire post once, and the lot enters the flow strip with its grade split.
- **After packing:** packaging and cooler costs post, and the grade board updates.
- **After sale:** the ticket shows gross, demand cap, packaging, any grade discount and net. Cash or receivable posts once.
- **Unsold or over-capacity:** a clear line - "20 bunches had no buyer; cooling cost $X; they were culled at $Y loss" - never a silent disappearance.
- **Cull:** cull is a cost or lost revenue, never booked as grade A. A cull bunch has its own row and a short tip on reducing it.
- **NAV:** the cooler and grading line appear once as assets; proceeds and assets are never double counted, and a `Reconcile` note explains the NAV line.
- **Lien:** a pledged lot or asset is blocked with the release path.
- **Receipt, in the dialog:** the cut, pack and sale each leave a receipt in the card - stems, grade split, costs posted, net - and the weekly report is the standing receipt; nothing settles into a toast.
- **Deal visible before commitment:** the cut preview shows expected yield as an estimate, labour hours, cooler space after and estimated net at three price points before the work order confirms.

## Progression and unlocks

- Unlocks when the player first grows cut flowers or chooses the `Flower grower` scenario.
- Tutorial 1: sell one bunch and read the ticket. Tutorial 2: read the margin bridge. Tutorial 3: see demand cap and cull.
- Later: multiple crops, cooler upgrades, value-added bouquets, contracts and a `Flower planner` suggestion that proposes a cut plan but never executes it.
- Mastery badge: "Positive flower enterprise margin for a full season" and "Cull share under 10%".

## Failure and recovery

- `No cooler space.` Offers `Sell now at a lower grade`, `Expand cooler` or `Reduce the cut`.
- `Demand cap reached.` Explains that extra bunches will not sell, offers `Hold in cooler` (with cost) or `Cut fewer next time`.
- `This lot is pledged.` Names the lien and links to release.
- `A sale for this lot already posted.` The lot is read-only and links to the receipt.
- `Warm storage reduced the grade.` Shows the temperature band, the lost grade and the cooler action that prevents it.
- `Cull cannot be sold as grade A.` Explains the grade rule and the correct outlet.
- A rejected action changes no cash, inventory or NAV and always shows the next valid step.

## Workers and automation

- A `flower crew` with a `cutter` role performs cuts; hours and wages appear in the preview and the post-cut receipt.
- A `packer` duty handles grading and packing; skill affects throughput, not hidden quality.
- A cooler automation can hold a temperature band and alert on a warm night, but a cost is always posted and shown.
- The `florist` buyer has a demand personality visible in the buyer directory.
- The AI cockpit can compare the model's cut plan with the realized margin and replay the bridge.

## Accessibility and comfort

- Grade identity uses a letter, a name and a pattern, not colour alone.
- The margin bridge has a table alternative with the same numbers.
- Bars include exact values in text.
- Keyboard path through tab to card to action to preview to confirm.
- Numbers use currency, units and separators; `per bunch` and `per acre` are always labelled.
- Reduced motion removes bar animation but keeps the final values.
- At 360 px the tabs, cost stack and margin bridge stack in one column with 44 px tab and stepper targets and no horizontal overflow; the bridge's table alternative is the 360 px view.
- Axe serious/critical clean on the enterprise card and weekly report; grade chips carry letter + name + pattern matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers sell by the bunch and that a business has revenue and costs.
- **Likely misconception:** revenue is profit. The margin bridge must show each cost step from revenue down to net, with cull as its own loss.
- **First success:** sell one bunch, read the ticket, and find the same number in the margin bridge.
- **Teaching order:** the ticket, the cost stack, the demand meter, grade and cull, the margin bridge, cooler and NAV.
- **Safe practice:** a small flower block with a local florist demand cap high enough for the first sale.

## Usability risks

- **Cutting past demand** - prevention: the demand meter shows headroom before the cut and turns amber near the cap; recovery: "Hold in cooler" with its cost or "Cut fewer next time".
- **Reading cull as grade A revenue** - prevention: the grade board gives cull its own row and a zero price; recovery: the cull tip explains the outlet.
- **Leaving bunches warm** - prevention: the cooler band shows on the schedule; recovery: the warm-storage line names the lost grade and the cooler action.
- **Double-counting the cooler in NAV** - prevention: the assets panel labels `Counts in NAV` once; recovery: the reconcile note explains the line.
- **A disabled `Sell bunches` with no reason** - prevention: the button names the block (no buyer demand, pledged lot, warm storage); recovery: each links to hold, release or the cooler action.
- **A missing price read as $0 revenue** - prevention: an unpublished grade price shows "not published" and the bunch stays unsold rather than selling for zero; recovery: the ticket explains the held line.

## Emotional experience and pacing

- **Before:** entrepreneurial curiosity.
- **During:** busy coordination - cut, grade, cool, sell.
- **After:** the "oh, that's why grade C loses money" insight.
- **Peak and ending:** the margin bridge is the peak; the weekly report is the ending.

## Juice and feedback moments

- **Sale ticket** (level 2): grade prices and net line settle into the card; reduced motion: instant ticket; sound: register, opt-in.
- **Grade board update** (level 2): A, B, C and cull counts shift with names and patterns; reduced motion: instant counts; sound: none.
- **Margin bridge** (level 1): each cost bar steps down from revenue to net; reduced motion: same; sound: none.
- **Demand cap** (level 1): the meter turns amber with the unsold-cost note; reduced motion: same; sound: none.

## Open questions

- Is one bunch enough to teach gross versus net, or does it need a whole cut?
- Which grade mix makes the cull lesson land without feeling unfair?
- Does the demand meter read as a market force or as an arbitrary cap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between gross bunch revenue and net margin.
- [ ] Every cost in the stack is traceable to a ledger line or a lost-revenue explanation.
- [ ] Demand headroom is visible before the player commits to a cut.
- [ ] Cull is never counted as first-grade revenue and unsold bunches still show their cost.
- [ ] The cooler and grading assets count once in NAV.
- [ ] The AI cockpit can replay the model's cut-to-sale choices and the resulting margin bridge.
- [ ] No raw tool name, JSON or lot id appears on the enterprise card, ticket or report; grades read A/B/C/cull as words.
- [ ] Every number is bounded and unit-labelled (stems, bunches, $, %, nights), with per-bunch and per-acre always named.
- [ ] The cost stack and margin bridge reconcile to ledger lines, and the assets count once in NAV.
- [ ] The cut preview shows demand headroom and cooler space before commitment, and the sale ends in a ticket receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is serious/critical clean.
- [ ] A test names the cull-not-grade-A rule and the demand-cap fallback.

## Core dependencies (out of scope)

- Per-bunch pricing, grade discounts, demand capacity and cull rules are engine and catalog owned.
- A flower enterprise economic view with per-cut revenue, cost stack and provenance is needed; the UI cannot assemble a trustworthy margin from raw tool output alone.
- Per-cut labour, cutter hire, cooler nights and packing costs must reach the enterprise ledger as real postings.
- The demand cap and unsold-lot fallback must be an engine rule, not a UI guess.
- Cooler and grading assets need a NAV treatment that the UI can read and reconcile.
