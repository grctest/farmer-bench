# Collateral and lien release - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/finance-07-collateral-lien.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Money desk still shows the borrowing base, pledged lots with receipt/payoff/lien state, a payoff button, a collateral table with a derived lien ratio and a covenant table with threshold, actual, status and days left; and since the previous report the lien refusal now renders a dedicated `Lien-blocked sale` card with the pledged asset and an enabling-tool button (`outcome-banner.tsx:521-551`), the Processing desk's finished-lot panel shows a lien gate with a `Release the lien` button (`processing-desk.tsx:218-281`), and guarantee pricing exists inside the government-guaranteed credit product (`finance-credit.ts:416-560`). Still missing: a `Pledged` badge on the asset itself, a lien row in the pre-sale gate, a pledge preview, a visible advance rate, a release receipt, a covenant remedy and an AI lender cockpit; and the lender shelf only exists after a pledge, breach or default, so a clean farm has no lender entry point at all (`observe.ts:3964-3970`, `finance-desk.tsx:1218-1224`).

## What the prompt asks for

- Make collateral tangible: which asset is pledged, what it unlocks and what it blocks.
- A borrowing-base meter that teaches collateral is not free money.
- The lien where it matters: on the asset, on the sale screen and in lender status.
- Covenants in plain language with a due date and a remedy, not a mystery failure.
- Release as a clear payoff-gated flow with a receipt, and a blocked sale as a helpful moment.
- Guided Farm: a `Lender` section, a `Covenants` strip, `Pledged` badges on holdings cards, a `Release lien` link on a blocked sale and covenant/payment deadlines on the wall.
- Manual: lender actions with entity pickers for lots, machines or parcels, read-only base and covenant fields, and `get_lender_status` one click from every finance form.
- AI cockpit: a lender cockpit with base, pledged ids, covenant tests, review date and the model's pledge/release calls with ledger effects.
- Failure copy for ineligible assets, duplicate pledges, a blocked sale, an unaffordable payoff, a covenant breach and a duplicate release, each leaving state untouched.
- Accessibility: a labelled base bar, worded covenant status, asset badges that include `Pledged` and the lender name, real tables, a keyboard path, reduced motion, 360 px stacking and axe-clean pledge/covenant surfaces.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lender summary: base, advance, pledged lots, covenant day | partial | partial | no | `LenderShelfCard` (`finance-desk.tsx:240-352`); header chips (`:1120-1123`); engine slice (`observe.ts:3954-4000`, `protocol.ts:1848-1873`) |
| Borrowing-base meter with headroom | partial | partial | no | Record-derived gauge and figures (`finance-desk.tsx:1240-1333`, `finance-plan.ts:584-632`); the engine's `advanceCents` is published (`observe.ts:3993`) but the panel does not read it |
| Pledged assets list with receipt / payoff / lien | partial | partial | no | Pledged-lot table and `Pay off` (`finance-desk.tsx:281-349`); read-only duplicate (`integrity-desk.tsx:597-695`); view type (`protocol.ts:1848-1855`) |
| `Pledged` badge on the asset itself | no | no | no | Storage lot passport has no lender fields (`storage-desk.tsx:167-226`, `lot-quality.ts:378-406`); saleable lot has no pledged flag (`protocol.ts:1163-1196`); no badge in the equipment desk |
| Blocked sale names the lien before dispatch | partial | partial | no | Recovery card after refusal (`outcome-banner.tsx:521-551`); Processing sale gate (`processing-desk.tsx:218-281`); grain and flower gates still lack a lien row (`sale-estimate.ts:189-300`, `flower-plan.ts:28-116`); shared engine answer (`lender.ts:844-914`) |
| Pledge preview with eligible value × advance | no | no | no | Only the tool result carries `advancePct`, value and headroom (`finance-credit.ts:830-890`); form has no entity picker and requires `loan_id` (`action-fields.ts:445-448`, `:973-977`) |
| Release / payoff, payoff-gated | partial | yes | no | `release_lien` refuses without payoff (`finance-credit.ts:898-992`); `pay_off_lien` (`:998-1122`); catalog (`action-catalog.ts:1374-1391`) |
| Release receipt with remaining debt and base | no | no | no | `release_lien` returns `{collateralId, released:true}` (`finance-credit.ts:990`); payoff returns payoff and remaining debt but no base (`:1115-1120`) |
| Covenant tests with remedy | partial | partial | no | Table with threshold/actual/status/days (`finance-desk.tsx:1950-2013`); no remedy column, cure action or pre-review warning |
| Guarantee quote | partial | partial | no | Guarantee fee and effective rate are computed inside `request_credit` for `government_guaranteed` (`finance-credit.ts:416-560`); no lender-card guarantee affordance or quote UI |
| AI lender cockpit | no | no | no | `pledge_collateral` maps to market (`decision-trace.ts:88`); release and payoff fall to other (`:94-103`); no lender panel in `AIScreen.tsx` or `RunDetail.tsx` |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **(fixed, partly) The blocked sale now has a recovery card.** `SALE_REQUIRES_LIEN_RELEASE` renders the pledged asset, the reason and a `Release the lien` / `Pay off the lien` button (`outcome-banner.tsx:521-551`), and the Processing desk checks the lot's lien field before sale (`processing-desk.tsx:218-281`). The block is still discovered after staging a sale: `grainSaleGate` has no lien row (`sale-estimate.ts:189-300`) and the flower gate has none either (`flower-plan.ts:28-116`).
- **No `Pledged` badge anywhere the asset lives.** The storage lot passport (`storage-desk.tsx:167-226`, `lot-quality.ts:378-406`), the saleable-lot row (`protocol.ts:1163-1196`) and the equipment cards never read pledge state; the lien is visible only inside the finance and integrity desks (`finance-desk.tsx:281-349`, `integrity-desk.tsx:597-695`) and the season recap (`season-recap.ts:238-244`, `:1085-1098`).
- **No pledge preview.** The wizard does not show eligible value × advance rate = headroom gained or the locked asset before confirm; those numbers come back only from the real call (`finance-credit.ts:881-890`).
- **The advance rate is invisible.** `COLLATERAL_ADVANCE_PCT = 60` (`credit.ts:958`) is never named in the UI; the prompt's 70% example cannot be reconciled with the engine's 60%.
- **No release receipt.** The player cannot see remaining debt, cleared pledge or the new base after a release (`finance-credit.ts:990`), and the payoff receipt omits the base (`:1115-1120`).
- **Covenants have no remedy.** The table reports status and days (`finance-desk.tsx:1950-2013`) but no `What to do`, no cure action and no pre-review Inbox warning; no covenant-cure tool exists in the registry.
- **Guarantee is engine-only.** The fee is priced inside `request_credit` (`finance-credit.ts:416-560`), but there is no `Guarantee` action on the lender shelf and no quote that compares guaranteed vs unguaranteed terms.
- **Enforcement is a badge, not a story.** `enforcementActive` is a chip (`finance-desk.tsx:258-260`); no panel explains which breach or default triggered it or what happens next.
- **Pledged-lot ids lead the row.** The table names lots by raw id (`finance-desk.tsx:316-318`) rather than crop, bin and quantity.
- **AI cockpit cannot replay a pledge.** `pledge_collateral` is a market line (`decision-trace.ts:88`); release and payoff fall into other, with no base before/after.
- **(new) The lender shelf is conditional.** `lenderObservation` returns undefined when there is no collateral, breach or default (`observe.ts:3964-3970`), so the shelf and its empty state never appear on a clean farm (`finance-desk.tsx:1218-1224`); the only pledge entry is a generic quick action.
- **(new) The pledge form demands a loan id the tool does not require.** `action-fields.ts:445-448` marks `collateral_id` and `loan_id` required, while the tool treats `loan_id` as optional (`finance-credit.ts:798-799`); `collateral_id` has no entity picker (`action-fields.ts:973-977`, `entity-options.ts:352-372` maps only lot ids).
- **(new) Duplicate entry points for one action.** `record_collateral_pledge` and `record_lien_release` are aliases of pledge and release (`finance-credit.ts:1407-1428`) and therefore appear beside the curated `Pledge collateral` / `Release a lien` actions in the Manual tool index with no explanation.

## Proposed UX

- **Money desk > Lender:** three headline figures (`Borrowing base`, `Outstanding`, `Headroom`) with a thin two-tone bar (pledged vs used), read from the engine's `advanceCents` rather than re-derived; an `Enforcement` strip only when active; and a `Pledge` / `Borrow` / `Guarantee` action row whose buttons print their own block reason. Show the shelf even with no pledges, with a teaching empty state.
- **Pledged assets list:** each row is an icon, a description (`5,000 bu corn - bin 2`), eligible value, pledge day, lien state as a word, and `Pay off` / `Release` / `View`; empty state "Nothing pledged. Pledged assets unlock credit but cannot be sold until released."
- **Covenant strip:** seven compact rows with a plain name, `You: 1.05 / Limit: 1.20`, a `Pass` / `Watch` / `Breach` pill and a `What to do` link; a breach card adds the gap, the remedy options and the consequence of doing nothing.
- **Pledge wizard:** asset picker grouped by type with eligible value, then a preview block `eligible $15,400 × 60% = $9,240 headroom`, the new base, and the warning "You cannot sell this asset until the lien is released."
- **Release flow:** a payoff sheet with outstanding debt, cash source, cash after, then one confirm; the receipt prints payoff, remaining debt, cleared pledge and a `Sell now` link.
- **Blocked sale card, shared by every outlet:** "This lot is pledged to the lender. Release the lien before selling." with `Release lien`, `Pledge another asset` and `Cancel sale`; the existing `SaleGateBanner` already renders remedy actions (`sale-gate-banner.tsx:48-132`), so a lien row in `grainSaleGate` would light up every outlet at once (`grain-sale-wizard.tsx:165-166`).
- **Asset badge:** a small `Pledged` chip with the lender name in the accessible label on the storage lot, the saleable lot and the equipment card.
- **One entry per action:** hide the alias tools when the curated action exists, or label the alias as the same action.

## Data and server needs

- Add a `pledged` flag, `lienHolder` and `lienState` to `SaleableLotView` (`protocol.ts:1163-1196`) and to the storage lot view, sourced from `lienSaleStatusForLot` (`lender.ts:893-914`); the engine already returns `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code` and `enablingTool`, but `lienHolder` is not persisted (`lender.ts:873-887`).
- Carry `SALE_REQUIRES_LIEN_RELEASE` into the pre-sale gate with its enabling tool, not only into the dispatch refusal (`lender.ts:844-914`).
- Extend `LenderDeskView` (`protocol.ts:1862-1873`) with `collateralValueCents`, `borrowedCents`, `advancePct`, covenant rows with remedies and an `enforcementReason`.
- Return a release receipt (payoff, remaining debt, base after) from `release_lien` and `pay_off_lien` (`finance-credit.ts:990`, `:1115-1120`).
- Expose an eligible-asset list for the pledge picker and map `collateral_id` / `loan_id` to it (`action-fields.ts:973-977`, `entity-options.ts:352-372`).
- Decide whether the guarantee is a separate lender action or stays a `request_credit` product; today only the latter exists (`finance-credit.ts:416-560`).

## Accessibility

- The borrowing-base bar is labelled with exact numbers and a text summary, never colour alone (`finance-desk.tsx:1254-1270`).
- Covenant status uses words (`Pass`, `Watch`, `Breach`) with icons and a days-left number (`finance-desk.tsx:194-209`, `:211-221`).
- Asset badges include the word `Pledged` and the lender name in the accessible label.
- Tables are real tables with captions and headers (`finance-desk.tsx:287-311`, `:1955-1977`); long values wrap rather than truncate.
- Keyboard path asset -> pledge -> confirm with focus returning to the pledged row; reduced motion keeps the bar update instant and readable.
- At 360 px the headline numbers, base bar and covenant rows stack in one column with 44 px actions and no horizontal overflow.
- The lien-blocked outcome card is a bordered region with text, not colour alone (`outcome-banner.tsx:526-549`).

## Player mental model and learnability

- **Prerequisites:** the student knows a loan needs security and that a pledged asset is still owned but encumbered.
- **Likely misconception:** pledging collateral sells the asset; the pledge wizard must say "you cannot sell it until the lien is released".
- **First success:** pledge one stored lot, watch the base rise, then release the lien and sell the lot.
- **Teaching order:** borrowing base and headroom, pledging, the blocked sale, covenants, release and payoff.
- **Safe practice:** one low-value lot with a small draw makes the first pledge and release reversible.

## Usability risks

- **Trying to sell a pledged lot** - prevention: the badge appears on every surface and the sale gate checks before the attempt; recovery: the lien-blocked card names the asset and offers release or another pledge (`outcome-banner.tsx:521-551`).
- **Pledging without seeing the headroom gained** - prevention: the wizard previews eligible value, the 60% advance and the new base; recovery: cancelling leaves the asset unpledged.
- **Missing a covenant until review day** - prevention: the strip shows every test with `You / Limit` and an early Inbox item; recovery: the breach card lists remedies and the cost of nothing.
- **Double-posting a release** - prevention: release is payoff-gated with one confirm (`finance-credit.ts:930-940`); recovery: a second attempt returns `NOT_PLEDGED` and the existing release state (`:944-956`).
- **A disabled `Borrow` explained only by the bar** - prevention: the button states the block (no headroom, covenant hold, no eligible collateral); recovery: it links to pledge or the covenant remedy.
- **A missing eligible value read as zero** - prevention: an unvalued asset says "value pending" and cannot be pledged (`observe.ts:3985-3990` writes 0 when the value is unknown); recovery: the receipt or appraisal action is offered.

## Emotional experience and pacing

- **Before:** the pull of unlocking cash from things already owned.
- **During:** careful weighing as assets lock and the headroom bar fills.
- **After:** satisfaction when the lien clears and the sale button returns.
- **Peak and ending:** the release receipt is the peak; the completed sale is the ending.

## Juice and feedback moments

- **Pledge recorded** (level 2): the borrowing-base bar rises and the asset gains its badge; reduced motion: instant bar; sound: none.
- **Blocked sale** (level 1): the card states the lien, the asset and the release path; reduced motion: same; sound: none.
- **Release** (level 2): the badge clears and the sale button re-enables; reduced motion: instant state; sound: none.
- **Covenant breach** (level 1): the strip row flips to `Breach` with the gap and remedy; reduced motion: same; sound: none.

## Open questions

- Are seven covenant tests readable as a strip, or do they need grouping?
- Does the 60% advance rate need an interactive example to be understood?
- Which blocked sale teaches the lien best: grain, a machine or a parcel?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why a pledged asset cannot be sold and how to get it back.
- [ ] The borrowing base and headroom are visible before a pledge or draw.
- [ ] Every blocked sale names the lien and offers a release path before dispatch.
- [ ] Covenant tests show current value, limit, status and remedy in plain language.
- [ ] A pledge or release posts exactly once, with a receipt.
- [ ] The AI cockpit can replay a pledge and release without changing the farm.
- [ ] No raw tool name, JSON or pledge id appears on the lender card, wizard or blocked-sale card; assets are named by lot or machine.
- [ ] Every number is bounded and unit-labelled ($, %, day), the borrow defaults within headroom, and the advance rate is read-only.
- [ ] The pledge preview shows headroom gained and the sale lock before confirm, and release shows payoff and cleared pledge in a receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and covenant status is word + icon.
- [ ] A test names the payoff-gated release and the pre-sale sale-block reason with its enabling action.

## Core dependencies (out of scope)

- Covenant definitions, thresholds, advance rates and guarantee pricing are engine-owned (`credit.ts:958`, `finance-credit.ts:416-560`).
- The borrowing base and eligible collateral must be exposed by the engine; the UI must not estimate them (`observe.ts:3954-4000`).
- Lien status must be queryable per asset so badges and sale guards agree everywhere (`lender.ts:893-914`).
- Release must remain payoff-gated in the engine; the UI cannot create a shortcut (`finance-credit.ts:930-940`).
- A structured `SALE_REQUIRES_LIEN_RELEASE` reason with an enabling tool is needed on the pre-sale path.
