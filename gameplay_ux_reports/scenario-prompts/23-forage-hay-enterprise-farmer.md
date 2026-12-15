# Forage and hay enterprise farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - mowing, raking, baling and selling exist, and the Equipment desk already shows windrow moisture, quality, rain risk, cure advice and forage lots with heating risk, but there is no Forage card or desk, no lab test surface for RFV, no head-day budget, and the lot's tested RFV never reaches the sale screen.

## What the prompt asks for

- A Forage card on the farmstead map and a Forage desk with Field, Windrows, Lots, Labs, Budget and Sell tabs.
- A header with standing crop, windrows by moisture, lots by RFV, storage used, cover days and a weather-risk chip.
- Establishing a stand from the supported forage set, mowing, raking, and baling at the right maturity.
- A windrow card with moisture, curing state, rain exposure and a "bale now / too wet" chip.
- A lot passport with provenance, quantity, RFV (tested or pending), storage quality and lien.
- Labs: send a sample, see the sent day, expected result day, a pending chip, then the RFV revaluation.
- Budget: head count, daily allowance, cover days, and the lots that could feed the herd.
- A sell ticket with base price, RFV adjustment, fees and net, each line sourced, with the lien gate enforced.
- Warnings for rain on a curing windrow, too-wet baling, full storage, pending tests, low cover days and liens.
- A season view reconciling seed, work, storage, tests, feed and sale proceeds.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forage card on the farmstead map | no | n/a | no | `farm-board.tsx:483-488` draws fields, herds, buildings and one apiary tile only; no forage enterprise tile |
| Forage desk with tabs | no | no | no | No forage desk exists; windrow and lot sections live inside the Equipment desk `equipment-desk.tsx:2559-2698` |
| Forage header (crop, windrows, lots, storage, cover days, weather) | partial | partial | no | Windrow list `equipment-desk.tsx:2569-2663`; lots `2672-2698`; storage capacity `storage-desk.tsx:396-418`; weather strip `weather-strip.tsx:73-99` |
| Establish a supported forage stand | yes | yes | partial | Plant is a normal field action; supported crops are named in the mow copy `action-catalog.ts:279-283` |
| Mow | yes | yes | partial | `mow-forage` `action-catalog.ts:279-287`; cut window `equipment-desk.tsx:2559-2568` |
| Rake | yes | yes | partial | `rake-forage` `action-catalog.ts:291-299`; inline Rake `equipment-desk.tsx:2640-2648` |
| Bale with a wetness refusal | yes | yes | partial | `bale-forage` `action-catalog.ts:302-310`; inline Bale `equipment-desk.tsx:2649-2658`; safe moisture target on the gauge `2614-2637` |
| Windrow card (moisture, curing, rain, bale-ready) | partial | partial | no | Status badge, rain hits, rain-risk days, moisture, days curing, quality, cure advice, bale-window estimate `equipment-desk.tsx:2580-2637`; no explicit "bale now / too wet" word |
| Lot passport with provenance and RFV | partial | partial | no | Storage lot passport `storage-desk.tsx:168-227`, `lot-quality.ts:375-540`; forage lot line `equipment-desk.tsx:2684-2698`; no RFV field |
| Lab test with pending chip and revaluation | no | no | no | Forage tests exist in the engine `engine/forage.ts:202-250,914-943`; no frontend test action or RFV display |
| Head-day budget | partial | partial | no | Herd ration `animals-desk.tsx:464-565`; cover days are explicitly not computed `animals-desk.tsx:2491-2494`; `herd-plan.ts:61` carries an unpublished cover field |
| Feed a lot to the herd | yes | yes | no | Feed action in the Ration card `animals-desk.tsx:476-500`; ration completeness and switch penalty `500-548` |
| Sell with RFV adjustment and lien gate | partial | yes | no | `sell-forage` `action-catalog.ts:1315-1320`; `sell_forage` applies tested RFV and ignores caller price `tools/registry/markets.ts:689-809`; sale gate `grain-sale-wizard.tsx:160` |
| Warnings (rain, wet, storage, test, cover, lien) | partial | partial | no | Windrow rain risk `equipment-desk.tsx:2590-2597`; lot heating/combustion `2679-2698`; storage gates `storage-desk.tsx:294-320`; no cover-day or pending-test warning |
| Season reconciliation | partial | partial | no | Forage reserve row `season-recap.ts:560-573`; no cuttings/tests/feed/sales table |
| AI forage view | no | no | no | Raw log `AIScreen.tsx:790-806`; domain grouping only `decision-trace-panel.tsx:107-155` |
| Keyboard, units, non-colour, reduced motion | partial | partial | n/a | Native buttons and focus trap `action-dialog.tsx:137`; moisture gauge has a target; reduced motion `global.css:216`; charts are text already |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Forage enterprise surface: no map card and no desk. Windrows, lots and the bale verbs sit inside the Equipment desk (`equipment-desk.tsx:2559-2698`), so a haymaker must know to look under machinery.
- No lab flow. The engine models test cost, turnaround, pending tests and RFV revaluation (`engine/forage.ts:202-250,914-943`), and `sell_forage` adjusts the price by tested RFV (`tools/registry/markets.ts:689-809`), but a player can neither send a sample nor see the tested RFV before selling.
- No head-day budget: the Ration card shows the current herd ration, but cover days are explicitly withheld because daily consumption is not published beside the reserve (`animals-desk.tsx:2491-2494`).
- The windrow card has excellent ingredients but no single bale-readiness word: status, moisture against a target, quality, rain hits and cure advice are separate (`equipment-desk.tsx:2580-2637`). The prompt's "bale now / too wet" chip is missing.
- Forage lots show kg, moisture, quality and risk badges (`equipment-desk.tsx:2684-2698`) but no provenance (cutting, field, bale date), no tested/pending RFV, no storage quality and no lien.
- Storage is handled generically (`storage-desk.tsx:229-237` has a forage class and `lot-quality.ts:882-913` has forage guidance), but there is no forage-specific capacity band or storage-cost preview at bale time.
- No season view for cuttings, spoilage, feed used and sale proceeds side by side; `season-recap.ts:560-573` shows only a reserve.
- `glossary.ts:227` explains TMR but not windrow, curing, RFV or head-day.
- No Forage suggestion exists; `suggestions.ts:116-144` only offers generic harvest and plant.
- `manage_forage` (schedule, test, budget, status) is server-only (`tools/registry-work-order-forage.ts:39`), so the test and budget operations are reachable only through the generic specialist fallback, if at all.

## Proposed UX

- **Forage card:** a map tile beside the apiary tile showing standing forage acres, windrows curing with the wettest moisture, lots on hand, cover days and a weather-risk chip. It opens the Forage desk.
- **Forage desk header:** standing crop, windrows by moisture, lots by RFV state, storage used against capacity, cover days, and a weather chip that opens the strip. One primary next action on the right.
- **Windrows tab:** one card per windrow with a moisture gauge against the safe band, a single bale-readiness chip ("Bale now" / "Too wet - 34%, wait"), days curing, rain hits and forecast risk, quality, and Rake/Bale verbs inline.
- **Lots tab:** lot passport rows - provenance (field, cutting, bale day), kg, moisture, quality, RFV with a pending chip or tested value, storage structure, lien chip. Selecting a lot shows storage guidance and the feed/sell choices.
- **Labs tab:** each test with sent day, expected day, pending or result, and the revaluation line when it lands. A "Send sample" verb names the cost and turnaround before confirm.
- **Budget tab:** head count, daily allowance, cover days as a bar against a target, and a list of lots that could feed the herd with their estimated days. If consumption is not published, say "Cover days unavailable" rather than computing a guess.
- **Sell tab:** lot picker, base price, the RFV adjustment (tested or "no test - pays base"), fees and net, each sourced, with the lien gate shown before confirm.
- **Season tab:** cuttings side by side with seed, work, storage, tests, feed and sales.
- **Primary flow:** Forage card -> Windrows -> Bale -> Lots -> Test -> Labs pending -> Budget -> Feed or Sell -> journal line -> Season.
- **Empty state:** "No forage yet. Plant a forage crop, then mow when it is ready."

## Data and server needs

- Expose the existing forage test operation and pending-test projection in the frontend action catalog; the engine already owns cost, turnaround and RFV (`engine/forage.ts:202-250,914-943`).
- Publish RFV (tested or pending), provenance and lien on the forage lot line that `equipment-desk.tsx:2684-2698` renders today.
- Publish a bale-readiness verdict beside moisture and the safe target instead of making the UI re-derive it from `safeMoistureMaxPct` (`equipment-desk.tsx:2614-2637`).
- Publish daily forage consumption or a cover-day estimate per herd so the Budget tab can be honest; currently the desk says it is unavailable (`animals-desk.tsx:2491-2494`).
- Surface storage cost and capacity band in the bale preview from `StorageDeskView` (`protocol.ts:1420-1478`).
- Keep `redactSeeds`; moisture, RFV and prices must survive redaction.

## Accessibility

- Keyboard path: map -> Forage card -> tablist (arrow keys) -> windrow or lot -> dialog -> confirm; focus trapped and restored (`action-dialog.tsx:137`, `hooks/use-focus-trap.ts:38-41`).
- Curing, bale-ready, pending, spoilage and lien each carry an icon and a word, never colour alone.
- Units everywhere with tabular figures: t, kg, %, moisture, RFV, $/t, head-days.
- Moisture and RFV history need text summaries and table toggles; the current gauges are already numeric, not chart-only.
- Reduced motion (`global.css:216`) removes the bale and count-up effects; final values remain.
- 8th-grade copy; add windrow, curing, RFV and head-day to the glossary beside TMR (`glossary.ts:227`).

## Player mental model and learnability

- **Prerequisites:** hay must cure before baling; moisture and rain change quality; RFV measures feed value; a head-day budget plans winter feed.
- **Likely misconception:** "Bale as soon as it is cut." The windrow card must show the bale-ready band as a word, not just a number, and the confirm must repeat the moisture risk.
- **First success:** baling the first lot and seeing it appear in the lots list.
- **Teaching order:** plant, mow, rake, bale, test, budget, then sell or feed.
- **Safe practice:** practice mode; baling is previewed with its moisture warning; a sale is previewed with the RFV-adjusted net.

## Usability risks

- **Wet hay is baled and spoils** - prevention: the moisture band, the bale-ready chip and a warning in the confirm; recovery: the spoilage line names the cause and the lot history shows it.
- **A pending RFV is read as final** - prevention: a pending chip with the expected day; recovery: the revaluation journal line when it lands.
- **The lot's crop is mistyped at sale** - prevention: no crop-id field; the lot picker carries its own identity and certification; recovery: certification reads the lot, not the player.
- **Trust risk: spoilage silently eats quantity** - prevention: storage losses appear as a line with a cause and a date; recovery: the lot passport history.
- **A bale action is disabled with an invisible reason** - prevention: the Bale button reads "too wet (34%)" or "storage full" on its face; recovery: the windrow card offers the cure countdown or a sell action.

## Emotional experience and pacing

- **Before:** weather-watching alertness - the sky is part of the plan.
- **During:** the rhythm of cut, rake, bale, with a real decision at each moisture reading.
- **After:** satisfaction at a sweet-smelling lot; acceptance when rain wins.
- **Peak and ending:** the first tested bale is the peak; the winter feed budget is the ending. Remove the feeling that a lot lost value for no visible reason.

## Juice and feedback moments

- **Bale minted** (level 2): the windrow becomes a lot and the stack grows in storage; reduced motion: the final stack; sound: a bale thump, opt-in.
- **Lab result** (level 2): the RFV chip flips from pending to a value and the lot revalues; reduced motion: static chip; sound: none.
- **Rain on a windrow** (level 1): a calm amber card with the windrow and the action; reduced motion: static card; sound: one low note, opt-in.
- **Season reconciliation** (level 3): cuttings settle side by side with feed and sales; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- Should the player see RFV before selling, or is the test an optional cost some players will skip?
- How many head-days of cover should a first-year player be expected to carry?
- Is the bale-ready band best shown as a gauge or as a plain "bale now" chip?
- Should the Forage desk live beside the Equipment desk or replace the forage sections inside it?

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

## Core dependencies (out of scope)

- Curing, rain damage and spoilage are engine models advanced at Night (`engine/forage.ts`).
- `FORAGE_CROPS`, storage bands and the forage-test turnaround are catalog and engine truth (`engine/forage.ts:80-109,202-250`).
- RFV revaluation and the daily forage allowance are engine authority.
- Hay pricing and the lien gate are engine and catalog truth (`tools/registry/markets.ts:689-809`).
- Certification coverage must read the lot's persisted crop identity; the UI must not offer a crop-id field.
