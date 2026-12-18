# Forage-and-hay enterprise farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and stronger than the old report assumed: curing windrows and baled lots are real, live readouts in the Equipment desk, with moisture, days curing, a quality gauge, a moisture gauge against a safe band, rain hits/risk, cure advice and an estimated bale window, plus Rake and Bale buttons (`src/_astro/src/components/game/equipment-desk.tsx:2728-2843`); forage lots show kg, moisture, quality Q, heating/combustion risk, unsaleable state and value (`:2845-2881`). Root/forage-specific storage guidance warns when bale moisture exceeds the safe band (`src/_astro/src/game/lot-quality.ts:893-931`), and the sale wizard uses an estimate with grade/moisture/dockage gates (`grain-sale-wizard.tsx:124-166`, `sale-estimate.ts:149-290`). What is missing is a Forage desk: there is no Labs tab with pending RFV and expected result day, no head-day budget view, no windrow lot-passport disclosure for ids, and no season reconciliation of cuttings/spoilage/feed/sales.

## What the prompt asks for

- A Forage card on the farmstead map and a Forage desk with Field, Windrows, Lots, Labs, Budget and Sell tabs.
- Reading eligible crops, storage bands, current windrows/lots, cure advice and capacity before cutting.
- Establishing a stand and cutting/curing with weather risk visible.
- Baling at the right maturity into both a provenance lot and an ordinary hay lot, with storage cost posted.
- Sending a sample and reading a delayed RFV result; setting a head-day budget for the home herd.
- Feeding or selling hay/silage with RFV adjustment, lien gate and settled price.
- A second cutting and a season view of seed, work, storage, tests, spoilage, feed and sale proceeds.
- In-dialog receipts for baling and selling with repeat actions, ids only in a lot-passport disclosure.
- Warnings: rain on a curing windrow, too wet to bale, storage full, test pending, cover days below target, lien.
- Accessibility: keyboard tabs, word-only states, units (tons, %, RFV, $/ton, head-days), reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the forage frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forage card and Forage desk with six tabs | no | n/a | partial | No Forage desk in `office-dialog.tsx:76-242`; windrows/lots live under Equipment (`:2728-2881`). |
| Read forage status before cutting | yes | yes | partial | Windrow moisture, cure days, quality, rain risk (`equipment-desk.tsx:2744-2799`); cut-window line (`:2728-2736`). |
| Establish a stand / supported forage crops | partial | yes | partial | Plant action with crop picker (`action-catalog.ts:163`); unsupported crop refusal is engine-side (`language.ts`). |
| Cut and cure with weather risk | yes | yes | partial | Rain hits/risk badges and cure advice with estimated bale window (`equipment-desk.tsx:2759-2798`). |
| Bale into provenance + ordinary lot, storage cost | partial | yes | partial | Bale action and forage lot rows (`equipment-desk.tsx:2815-2827`, `:2853-2877`); no receipt naming both lots or storage cost. |
| Test a lot / pending RFV / expected day | no | partial | partial | `sample_lot` action (`action-catalog.ts:919`); no Labs tab, pending chip or expected-day display. |
| Head-day budget for the home herd | no | partial | partial | No budget surface; feed action exists in Animals desk tools. |
| Feed or sell with RFV adjustment, lien, settled price | partial | yes | partial | Sale estimate with grade/moisture/dockage/standing (`sale-estimate.ts:44-140`); lien and traceability gates (`:197-290`); no RFV line. |
| Season view of cuttings, spoilage, feed, sales | no | partial | partial | Season recap exists (`season-recap.ts`) but no forage breakdown. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`). |
| Id disclosure discipline | partial | n/a | n/a | Windrow and lot ids are `font-mono` primary labels (`equipment-desk.tsx:2750`, `:2858`), not a disclosure. |
| Accessibility: word states, units, reduced motion | partial | partial | n/a | Risk badges carry words, gauges have numbers (`equipment-desk.tsx:2772-2792`); no Labs/budget surface to make accessible. |

## Gaps

- **No Forage desk or Labs tab.** `sample_lot` is a curated action (`action-catalog.ts:919`) but there is no pending-RFV chip, expected result day or revaluation journal line on any screen.
- **No bale-ready band on the windrow card as a decision object.** Moisture is shown against a safe target (`equipment-desk.tsx:2783-2792`) and cure advice is printed (`:2794-2798`), but the Bale button's disabled reason is not on its face (`:2815-2827`).
- **No provenance/ordinary dual-lot receipt.** The lot row shows one id (`equipment-desk.tsx:2858`); the engine mints two, and the receipt never names both.
- **No head-day budget.** The persona's winter-feed planning object has no surface.
- **No RFV adjustment line on the sale ticket.** The sale estimate names grade, moisture, dockage, standing and haircut (`sale-estimate.ts:44-140`) but not RFV or its "pending" state.
- **No spoilage cause line.** Combustion/heating risk is shown (`equipment-desk.tsx:2865-2870`, `lot-quality.ts:901-909`) but there is no spoilage-loss line with date and cause.
- **Raw ids as labels.** Windrow field ids and lot ids are `font-mono` primary text (`equipment-desk.tsx:2750`, `:2858`).
- **Disabled reason hidden.** Rake/Bale buttons are disabled without a printed reason (`equipment-desk.tsx:2801-2827`).
- **Handbook gap.** No glossary entry for windrow, curing, RFV or head-day (`glossary.ts` has digestate at `:602` and seed/MRTN terms later).
- **AI cockpit generic.** Job live output only (`AIScreen.tsx:633-645`).

## Proposed UX

- **Forage workspace** inside the existing Equipment desk, not a new desk: keep the windrow and forage-lot sections (`equipment-desk.tsx:2728-2881`) and add Windrows, Lots, Labs, Budget and Sell tabs over them; the Field entry point stays on the map.
- **Windrow card:** keep moisture/quality gauges and rain badges, add a "bale now / too wet (34%)" chip on the card face, and put the disabled reason on the Bale button itself (reusing the `previewPanel` note pattern at `irrigation-pass-wizard.tsx:425`).
- **Bale dialog:** preview moisture against the safe band, storage cost and storage after, then end on a receipt that names both the provenance lot and the ordinary hay lot, with "Bale the next windrow" (`action-dialog.tsx:1129`). Ids live only in a lot-passport disclosure.
- **Labs tab:** one row per test with sent day, expected result day and a `pending - day 143` chip; the sell ticket refuses an RFV-adjusted price until the result lands, then prints the revaluation and its journal line.
- **Budget tab:** head count, daily allowance, cover days and the lots that could feed the herd, sourced from published values; feed amount defaults to the daily allowance.
- **Sell tab:** reuse the grain sale wizard (`grain-sale-wizard.tsx:20-39`, `:71-85`) with the lot's own identity, an RFV-adjusted line when tested, lien gate and settled price; no caller price field.
- **Season reconciliation:** cuttings, spoilage with cause/date, feed used and sale proceeds side by side in the existing season recap.
- **Empty state:** "No forage yet. Plant a forage crop, then mow when it is ready."
- Progressive disclosure: windrow list always; labs/budget one layer; raw tool forms in More tools.

## Data and server needs

- Type `desks.equipment.forageWindrows` and `forageLots` (currently consumed ad hoc at `equipment-desk.tsx:424`, `:2849`) to publish moisture, days curing, quality, rain hits/risk, safe band, cure advice, estimated bale window, lot identity, RFV state and value.
- Publish test records: sample day, expected result day, RFV when settled, and revaluation journal line; when not published, emit `pending` with an expected day - never a number.
- Publish hay/silage lot identity and certification from the persisted crop identity so the sell gate reads the lot, not a caller field.
- Publish spoilage losses with cause and day, and a head-day budget (head count, daily allowance, cover days) from the herd's forage projection.
- Publish the dual-lot mint on the bale result so the receipt can name both lots without the UI reconstructing ids.
- Keep RNG-seed redaction (`observation.ts:255-268`); lot and windrow identity stay visible with context.
- Any unpublished value stays "Not published"/"unavailable" rather than a guess.

## Accessibility

- Full keyboard path: map → Forage card → tabs → windrow/lot → dialog → confirm, with focus trap and restore (`action-dialog.tsx:264-285`).
- No colour-only state: curing, bale-ready, pending, spoilage and lien carry icon and word.
- Units everywhere: tons, %, moisture, RFV, $/ton, head-days, tabular figures.
- Charts (moisture, RFV, cover days) get text summaries and table toggles.
- Reduced motion removes bale and count-up animations; final values remain.
- 8th-grade copy; add handbook entries for windrow, curing, RFV and head-day.
- 360 px: tabs scroll as a row above content, windrow card stacks moisture above bale-ready chip, no horizontal overflow, 44 px mow/rake/bale targets, axe-clean, names match visible lot/field text.

## Player mental model and learnability

- **Prerequisites:** hay must cure before baling; moisture and rain change quality; RFV measures feed value; a head-day budget plans winter feed.
- **Likely misconception:** bale as soon as it is cut. The windrow card must show a bale-ready band, not just a number - the moisture gauge exists (`equipment-desk.tsx:2783-2792`) but needs the word chip.
- **First success:** baling the first lot and seeing the stack appear in storage.
- **Teaching order:** plant, mow, rake, bale, test, budget, then sell or feed.
- **Safe practice:** practice mode; baling is previewed with its moisture warning; a sale is previewed with the RFV-adjusted net.

## Usability risks

- **Wet hay baled and spoils** - prevention: moisture band, bale-ready chip and warning in confirm; recovery: spoilage report names cause and lot history shows it.
- **Pending RFV read as final** - prevention: `pending - day 143` chip and sell ticket refuses adjusted price; recovery: revaluation journal line.
- **Lot crop mistyped at sale** - prevention: no crop-id field; lot picker carries identity and certification; recovery: certification reads the lot.
- **Trust risk - spoilage silently eats quantity** - prevention: loss line with cause and date; recovery: lot history.
- **Bale disabled with invisible reason** - prevention: button reads "too wet (34%)" or "storage full" on its face; recovery: windrow card offers cure countdown or sell action.
- **Disabled option reason not on control** - prevention: replace tooltip-only reasons (`equipment-desk.tsx:2805`, `:2819`) with printed text.

## Emotional experience and pacing

- **Before:** weather-watching alertness - the sky is part of the plan.
- **During:** the rhythm of cut, rake, bale with a real decision at each moisture reading.
- **After:** satisfaction at a good-smelling lot; acceptance when rain wins.
- **Peak and ending:** first tested bale is the peak; winter feed budget is the ending. Remove the feeling that a lot lost value for no visible reason.

## Juice and feedback moments

- **Bale minted** (level 2): windrow becomes a lot and stack grows; reduced motion: final stack; sound: bale thump, opt-in.
- **Lab result** (level 2): RFV chip flips from pending to value and lot revalues; reduced motion: static chip; sound: none.
- **Rain on a windrow** (level 1): calm amber card with windrow and action; reduced motion: static card; sound: one low note, opt-in.
- **Season reconciliation** (level 3): cuttings settle with feed and sales; reduced motion: final table; sound: warm chime, opt-in.

## Open questions

- Should the player see RFV before selling, or is the test an optional cost some players will skip? The current build offers `sample_lot` but no result surface.
- How many head-days of cover should a first-year player be expected to carry?
- Is the bale-ready band best shown as a gauge or as a plain "bale now" chip? Both exist partially today.

## Acceptance criteria

- [ ] No JSON/tool names or raw lot/windrow ids on player surfaces; ids only in the lot-passport disclosure.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Forage crops limited to supported set with the list shown on refusal.
- [ ] Windrow shows moisture and bale-ready state; baling too wet warns before confirm.
- [ ] Baling creates both lots and the receipt names them.
- [ ] Test shows pending with expected day, then RFV and revaluation.
- [ ] Budget shows head count, daily allowance and cover days.
- [ ] Sale uses lot identity, applies RFV adjustment and lien gate, rejects a caller price.
- [ ] Spoilage appears as a visible loss with cause.
- [ ] All quantities bounded, unit-labelled and defaulted where safe.
- [ ] Bale/sell dialogs show current band or RFV state and cash before → after, ending in a receipt.
- [ ] Forage workspace axe-clean, 360 px no overflow, Escape returns focus to windrow/lot.
- [ ] A test names the behaviour: a pending RFV never renders an adjusted sale price.

## Core dependencies (out of scope)

- Curing, rain damage and spoilage, `FORAGE_CROPS`, storage bands, test turnaround, RFV revaluation, daily allowance, hay pricing, lien gate and certification coverage are engine, catalog and settlement authority (`src/farmbench/...`). The UI shows published moisture, quality, risk and price lines and never offers a crop-id or caller-price field.
