# Forage-and-hay enterprise farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md`. Focus: the Guided Farm experience of a hay and forage enterprise over a full season.

## Player fantasy

You make hay while the sun actually shines. The whole enterprise is a race between curing and weather: cut, rake, watch the sky, and bale at the right moisture - or lose quality to rain. You want to feel like a haymaker who reads windrows and lab sheets: proud of a sweet-smelling lot, honest about spoilage, and able to budget a winter of feed in head-days.

## Goals

- **Read the forage status**: eligible crops, storage bands, current windrows and lots, cure advice and capacity before anything is cut.
- **Establish the stand**: order seed and plant a forage crop from the supported set.
- **Cut and cure**: mow and rake, then watch moisture and weather - rain on a curing windrow is a real loss.
- **Bale and store**: bale at the right maturity, pay for storage, and receive both a provenance lot and an ordinary hay lot.
- **Test and budget**: send a sample, read the delayed RFV result, and set a head-day budget for the small home herd.
- **Feed or sell**: feed a lot to the herd, or sell hay or silage with the tested RFV adjustment, the lien gate and the settled price.
- **Repeat and reconcile**: a second cutting, and a season view of seed, work, storage, tests, spoilage, feed and sale proceeds.

## Where it appears

- **Guided Farm:** a Forage card on the farmstead map; a Forage desk with Field, Windrows, Lots, Labs, Budget and Sell tabs; the weather strip; suggestion cards ("Rain in 2 days - bale the curing windrow"); journal lines and inbox results.
- **Manual:** the forage tools (`manage_forage` with `schedule`, `test`, `budget`, `status`, and `sell_forage`) with lot and field pickers - brief here.
- **AI cockpit:** a forage job view showing calls, windrow and lot state, and rejected-call codes - brief here.

## Core loop

1. **Notice** the Forage card: standing crop, windrows by moisture, lots by RFV, storage capacity, cover days, and the weather risk.
2. **Choose** the next move: mow, rake, bale, test, budget, feed, sell.
3. **Confirm** after a preview of cost, the moisture and weather window, storage cost, and the expected net.
4. **See** the result: a windrow, a minted lot, a pending test, a revaluation, feed consumed, cash.
5. **Plan** the next cutting - or the winter feed budget - from what this one taught.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check status | Forage desk | - | Shows windrows, cure advice, lots, storage and alerts |
| Plant forage | Field > Plant | Crop, seed rate | Establishes a supported forage crop |
| Mow | Windrows > Mow | Field, date | Creates a windrow with a moisture reading |
| Rake | Windrows > Rake | Windrow, date | Evens the windrow so it cures more quickly |
| Bale | Windrows > Bale | Windrow, date | Mints a provenance lot and a hay lot, and posts storage cost |
| Test a lot | Labs > Test | Lot | Sends a sample; the RFV result returns after the turnaround |
| Set a budget | Budget | Head count, days | Shows the cover days the herd can be fed |
| Feed | Budget > Feed | Herd, lot, amount | Consumes hay against the daily allowance |
| Sell | Sell | Lot, quantity, outlet | Applies the RFV adjustment, the lien gate and the settled price |

- Field, windrow and lot are pickers with their moisture or RFV shown inline, so the choice is made on identity and state, not a typed id; feed amount is bounded by the herd's daily allowance and defaults to it.
- Seed rate carries its unit (lb/ac) and defaults from the forage species; bale quantity shows tons and the storage remaining as its maximum.

## Screens and panels

- **Forage header (always visible):** standing crop, windrows with moisture, lots with RFV state, storage used, cover days, and a weather-risk chip.
- **Windrow card:** moisture, curing state, rain exposure, and a bale-ready chip that says "bale now" or "too wet".
- **Lot passport:** provenance, quantity, RFV (tested or pending), storage quality, and any lien.
- **Labs:** each test with its sent day, expected result day, and the result when it arrives - a pending chip until then.
- **Budget:** head count, daily allowance, cover days, and the lots that could feed the herd.
- **Sell ticket:** quantity, base price, the RFV adjustment, fees and net - each line sourced.
- **Season:** cuttings, spoilage, feed used and sale proceeds side by side.
- **Empty state:** "No forage yet. Plant a forage crop, then mow when it is ready."

## Feedback and consequences

- **Before commitment:** mow and bale cost, the moisture and weather window, storage cost, the test turnaround, and the expected sale net.
- **After commitment:** a windrow appears, a lot is minted, an RFV posts and revalues the lot, feed is consumed, cash posts.
- **Warnings:** rain on a curing windrow, a windrow too wet to bale, storage full, a test still pending, cover days below target, and a lien on a lot.
- **Never hide:** whether RFV is pending or settled, that a price is adjusted by RFV, or where a spoilage loss came from.
- **In-dialog receipt:** baling and selling end on a receipt inside the dialog - the minted lots with ids, storage cost, and for a sale the base price, RFV adjustment, lien gate and net - staying until dismissed, with "Bale the next windrow" or "Sell another lot".
- **Deal visible before commitment:** the bale and sale dialogs show moisture against the bale-ready band (or the RFV used), storage after, and cash before -> after beside the confirm button.

## Progression and unlocks

- **New player:** one field, one cut - "Mow your first windrow" -> "Bale a lot" -> "Test and sell".
- **Mid game:** the home herd budget, a second cutting, and storage management.
- **Later:** selling silage, comparing cuttings, and a multi-season feed plan.

## Failure and recovery

- "This windrow is too wet to bale (34%). It will spoil. Wait for it to cure below 20%." -> the windrow card keeps the countdown.
- "Rain is forecast before this windrow cures. Cover it or bale now." -> two actions, both previewed.
- "Storage is full (120 of 120 tons)." -> sell a lot or expand storage.
- "The lab result is pending; expected on day 143." -> the Labs tab shows the expected day.
- "This lot is under a lien and cannot be sold until the lender releases it." -> the lien chip names the release path.
- "The buyer will not take that price. The settled RFV-adjusted price is $182/ton." -> accept or cancel.
- "This crop is not a supported forage crop. Supported: ..." -> the list is shown in the picker.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Mowing, raking and baling are work orders: the player picks machine and crew, and the queue shows when each will run.
- Weather-triggered pauses appear on the queue with the reason and the next dry window - the player never guesses why work stopped.
- The home herd's feeding is a daily allowance; automation, if owned, shows its last run and always leaves a manual option.

## Accessibility and comfort

- Full keyboard path: map -> Forage card -> tabs -> windrow or lot -> dialog -> confirm, with focus trapped and restored.
- No color-only state: curing, bale-ready, pending, spoilage and lien each carry an icon and a word.
- Units everywhere: tons, %, moisture, RFV, $/ton, head-days, with tabular figures.
- Charts (moisture, RFV, cover days) have text summaries and table toggles.
- Reduced motion removes the bale and count-up animations; the final values remain.
- 8th-grade copy; "windrow", "curing", "RFV" and "head-day" are explained on first use.
- At 360px the Forage desk tabs scroll as a row above the content and the windrow card stacks moisture above the bale-ready chip; no table forces horizontal overflow, and mow/rake/bale targets are at least 44px.
- Axe is clean on the Forage desk and with the sale dialog open; each lot control's name includes its lot and RFV state, matching the visible text, and the moisture gauge is not the only carrier.

## Player mental model and learnability

- **Prerequisites:** hay must cure before baling; moisture and rain change quality; RFV measures feed value; a head-day budget plans winter feed.
- **Likely misconception:** "Bale as soon as it is cut." Moisture and curing decide - the windrow card must show the bale-ready band, not just a number.
- **First success:** baling the first lot and seeing the stack appear in storage.
- **Teaching order:** plant, mow, rake, bale, test, budget, then sell or feed.
- **Safe practice:** practice mode; baling is previewed with its moisture warning; a sale is previewed with the RFV-adjusted net.

## Usability risks

- **Wet hay is baled and spoils** - prevention: the moisture band and bale-ready chip, plus a warning in the confirm; recovery: the spoilage report names the cause and the lot history shows it.
- **A pending RFV is read as final** - prevention: a pending chip with the expected day; recovery: the revaluation journal line when it lands.
- **The lot's crop is mistyped at sale** - prevention: no crop-id field; the lot picker carries its own identity and certification; recovery: the certification check reads the lot, not the player.
- **Trust risk: spoilage silently eats quantity** - prevention: storage losses appear as a line with a cause and a date; recovery: the lot history.
- **A pending RFV is shown as a number, not a wait** - prevention: the lot chip reads "pending - day 143" and the sell ticket refuses to quote an adjusted price until it lands; recovery: the Labs tab shows the expected day.
- **A bale action is disabled with an invisible reason** - prevention: the Bale button reads "too wet (34%)" or "storage full" on its face; recovery: the windrow card offers the cure countdown or a sell action.

## Emotional experience and pacing

- **Before:** weather-watching alertness - the sky is part of the plan.
- **During:** the rhythm of cut, rake, bale, with a real decision at each moisture reading.
- **After:** satisfaction at a good-smelling lot; acceptance when rain wins.
- **Peak and ending:** the first tested bale is the peak; the winter feed budget is the ending. Remove the feeling that a lot lost value for no visible reason.

## Juice and feedback moments

- **Bale minted** (level 2): the windrow becomes a lot and the stack grows in storage; reduced motion: the final stack; sound: a bale thump, opt-in.
- **Lab result** (level 2): the RFV chip flips from pending to a value and the lot revalues; reduced motion: static chip; sound: none.
- **Rain on a windrow** (level 1): a calm amber card with the windrow and the action; reduced motion: static card; sound: one low note, opt-in.
- **Season reconciliation** (level 3): cuttings settle side by side with feed and sales; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- Should the player see RFV before selling, or is the test an optional cost that some players will skip?
- How many head-days of cover should a first-year player be expected to carry?
- Is the bale-ready band best shown as a gauge or as a plain "bale now" chip?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Forage crops are limited to the supported set, and an unsupported id is refused with the supported list.
- [ ] A windrow shows moisture and a bale-ready state, and baling too wet warns before confirm.
- [ ] Baling creates both the provenance lot and the ordinary hay lot with unique ids.
- [ ] A test shows pending with the expected day, then the RFV and the revaluation.
- [ ] The budget shows head count, daily allowance and cover days.
- [ ] Sale uses the lot's identity, applies the RFV adjustment, enforces the lien and rejects a caller price.
- [ ] Spoilage appears as a visible loss with a cause.
- [ ] The season view reconciles seed, work, storage, tests, feed and sales.
- [ ] No raw lot, windrow or tool id is shown on the Forage desk; ids live only in the lot passport disclosure.
- [ ] Moisture, seed rate, feed amount and quantity are bounded, unit-labelled and defaulted where safe.
- [ ] The bale and sell dialogs show the current band or RFV state and cash before -> after, and end on an in-dialog receipt with a repeat action.
- [ ] The Forage desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the windrow or lot that opened the dialog.
- [ ] A test names the behaviour: a pending RFV never renders an adjusted sale price.

## Core dependencies (out of scope)

- Curing, rain damage and spoilage are engine models advanced at Night.
- `FORAGE_CROPS`, storage bands and the forage-test turnaround are catalog and engine truth.
- RFV revaluation and the daily forage allowance are engine authority.
- Hay pricing and the lien gate are engine and catalog truth.
- Certification coverage must read the lot's persisted crop identity; the UI must not offer a crop-id field.
