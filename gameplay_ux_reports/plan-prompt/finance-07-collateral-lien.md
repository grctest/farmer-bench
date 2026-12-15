# Collateral and lien release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-07-collateral-lien.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Money desk and the Integrity desk already show the borrowing base, advance, receipted grain, pledged lots with receipt/payoff/lien state, a payoff button, a collateral table with derived lien ratio and a covenant table with threshold, actual, status and days left; but no asset surface shows a `Pledged` badge, the sale gate does not check the lien before dispatch, and neither pledge nor release has a preview or a receipt.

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
| Borrowing base, advance and receipted grain | partial | yes | no | `LenderShelfCard` (`finance-desk.tsx:239-282`); borrowing panel with gauge and headroom (`:1245-1335`); engine values (`observe.ts:3990-4012`) |
| Pledged lots with receipt / payoff / lien state | partial | yes | no | Pledged-lot table with a Pay off button (`finance-desk.tsx:283-349`); duplicate shelf in `integrity-desk.tsx:603-695` |
| Pledged badge on the asset itself | no | no | no | Storage lot card reads no lender state (`storage-desk.tsx:169-236`); `SaleableLotView` has no pledged field (`protocol.ts:1093-1125`) |
| Blocked sale names the lien before dispatch | no | no | no | Engine guard returns `SALE_REQUIRES_LIEN_RELEASE` (`lender.ts:903-920,940-965`); the client sale gate checks only contract, PHI, traceability and moisture (`sale-estimate.ts:188-290`); the reason appears after the fact in the outcome banner (`language.ts:124-125`) |
| Pledge with eligible-value preview | partial | partial | no | `pledge_collateral` returns advance percentage, value and headroom after invoke (`finance-credit.ts:860-895`); storage grain without a receipt is refused with `record_warehouse_receipt` (`:812-830`); no collateral entity picker exists (`entity-options.ts`) |
| Release, payoff-gated | partial | yes | no | `pay_off_lien` (`finance-credit.ts:997-1115`) and `release_lien` (`:897-990`, `PAYOFF_REQUIRED` at `:924-940`); catalog entries (`action-catalog.ts:1371-1387`) |
| Release receipt with remaining debt and base | no | no | no | Tool returns `{collateralId, released:true}` (`finance-credit.ts:975-985`); the generic banner is the only trace |
| Covenant tests with remedy | partial | partial | no | Covenant table with threshold/actual/status/days left (`finance-desk.tsx:1950-2030`); no `What to do` column or cure link |
| Guarantee quote | no | no | no | No guarantee tool is registered in the catalogs (`registry/*.ts` has no `guarantee` action) |
| AI lender cockpit | no | no | partial | Trace groups `pledge_collateral` into market (`decision-trace.ts:86`); `release_lien` and `pay_off_lien` are unmapped to `other`; no base before/after |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The sale guard is server-only.** The UI gives no pre-sale warning: `grainSaleGate` has no lien row (`sale-estimate.ts:188-290`), the flower gate has none either (`flower-plan.ts:27-115`), and the saleable lot carries no pledged flag (`protocol.ts:1093-1125`).
- **No `Pledged` badge anywhere the asset lives.** The storage lot passport (`storage-desk.tsx:169-236`) and the saleable-lot row never read `lender.pledgedCollateralIds`, so the lien is only visible inside the finance and integrity desks.
- **No pledge preview.** The wizard does not show eligible value x advance rate = headroom gained, nor the locked asset, before confirm; the data comes back only from the real call (`finance-credit.ts:860-895`).
- **The advance rate is invisible.** `COLLATERAL_ADVANCE_PCT = 60` (`credit.ts:965`) is never named in the UI; the prompt's 70% example cannot be reconciled with the engine's 60%.
- **No release receipt.** The player cannot see payoff, remaining debt or the new base after a release (`finance-credit.ts:975-985`).
- **Covenants have no remedy.** The table reports status and days (`finance-desk.tsx:1950-2030`) but no `What to do`, no cure action and no pre-review Inbox warning.
- **No guarantee path.** The prompt's guarantee quote has no engine tool to call, so the UI cannot offer it.
- **Enforcement is a badge, not a story.** `enforcementActive` shows as a chip (`finance-desk.tsx:252-255`); there is no panel explaining which breach or default triggered it or what happens next.
- **Pledged-lot ids lead the row.** The table names lots by raw id (`finance-desk.tsx:300-306`) rather than crop, bin and quantity.
- **AI cockpit cannot replay a pledge.** `pledge_collateral` is a market line (`decision-trace.ts:86`); release and payoff fall into `other`, with no base before/after.

## Proposed UX

- **Money desk > Lender:** three headline figures (`Borrowing base`, `Outstanding`, `Headroom`) with a thin two-tone bar (pledged vs used), an `Enforcement` strip only when active, and a `Pledge` / `Borrow` / `Guarantee` action row whose buttons print their own block reason.
- **Pledged assets list:** each row is an icon, a description (`5,000 bu corn - bin 2`), eligible value, pledge day, lien state as a word, and `Pay off` / `Release` / `View`. Empty state: "Nothing pledged. Pledged assets unlock credit but cannot be sold until released."
- **Covenant strip:** seven compact rows with a plain name, `You: 1.05 / Limit: 1.20`, a `Pass`/`Watch`/`Breach` pill and a `What to do` link; a breach card adds the gap, the remedy options and the consequence of doing nothing.
- **Pledge wizard:** asset picker grouped by type with eligible value, then a preview block `eligible $15,400 x 60% = $9,240 headroom`, the new base, and a warning "You cannot sell this asset until the lien is released."
- **Release flow:** a payoff sheet with outstanding debt, cash source, cash after, then one confirm; the receipt prints payoff, remaining debt, cleared pledge and a `Sell now` link.
- **Blocked sale card, shared by every outlet:** "This lot is pledged to Northside Bank. Release the lien before selling." with `Release lien`, `Pledge another asset` and `Cancel sale`; the same component renders in the spot, direct, contract and processing paths.
- **Asset badge:** a small `Pledged` chip with the lender name in the accessible label on the storage lot, the saleable lot and the equipment card.

## Data and server needs

- Add a `pledged` flag, `lenderName` and `lienState` to `SaleableLotView` (`protocol.ts:1093-1125`) and the storage lot view, sourced from `lienSaleStatusForLot` (`lender.ts:903-920`).
- Carry `SALE_REQUIRES_LIEN_RELEASE` into the pre-sale gate with an enabling tool (`release_lien` / `pay_off_lien`), not only into the dispatch refusal (`core/errors.ts:52,98`).
- Extend `LenderDeskView` (`protocol.ts:1712-1736`) with `collateralValueCents`, `borrowedCents`, `advancePct`, `covenants` with remedies, and `enforcementReason`.
- Return a release receipt (payoff, remaining debt, base after) from `release_lien` and `pay_off_lien` (`finance-credit.ts:975-1115`).
- Expose an eligible-asset list for the pledge picker so the wizard does not need free-text ids.
- Add a guarantee quote route or drop the guarantee affordance; today no tool exists.

## Accessibility

- The borrowing-base bar is labelled with exact numbers and a text summary, never colour alone.
- Covenant status uses words (`Pass`, `Watch`, `Breach`) with icons and a days-left number.
- Asset badges include the word `Pledged` and the lender name in the accessible label.
- Tables are real tables with headers; long values wrap rather than truncate.
- Keyboard path asset -> pledge -> confirm with focus returning to the pledged row; reduced motion keeps the bar update instant and readable.
- At 360 px the headline numbers, base bar and covenant rows stack in one column with 44 px actions and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows a loan needs security and that a pledged asset is still owned but encumbered.
- **Likely misconception:** pledging collateral sells the asset; the pledge wizard must say "you cannot sell it until the lien is released".
- **First success:** pledge one stored lot, watch the base rise, then release the lien and sell the lot.
- **Teaching order:** borrowing base and headroom, pledging, the blocked sale, covenants, release and payoff.
- **Safe practice:** one low-value lot with a small draw makes the first pledge and release reversible.

## Usability risks

- **Trying to sell a pledged lot** - prevention: the badge appears on every surface and the sale screen checks before the attempt; recovery: the blocked-sale card names the lender and offers release or another pledge.
- **Pledging without seeing the headroom gained** - prevention: the wizard previews eligible value, the 60% advance and the new base; recovery: cancelling leaves the asset unpledged.
- **Missing a covenant until review day** - prevention: the strip shows every test with `You / Limit` and an early Inbox item; recovery: the breach card lists remedies and the cost of nothing.
- **Double-posting a release** - prevention: release is payoff-gated with one confirm; recovery: a second attempt links the existing receipt.
- **A disabled `Borrow` explained only by the bar** - prevention: the button states the block (no headroom, covenant hold, no eligible collateral); recovery: it links to pledge or the covenant remedy.
- **A missing eligible value read as zero** - prevention: an unvalued asset says "value pending" and cannot be pledged; recovery: the receipt or appraisal action is offered.

## Emotional experience and pacing

- **Before:** the pull of unlocking cash from things already owned.
- **During:** careful weighing as assets lock and the headroom bar fills.
- **After:** satisfaction when the lien clears and the sale button returns.
- **Peak and ending:** the release receipt is the peak; the completed sale is the ending.

## Juice and feedback moments

- **Pledge recorded** (level 2): the base bar rises and the asset gains its badge; reduced motion: instant bar; sound: none.
- **Blocked sale** (level 1): the card states the lien, the lender and the release path; reduced motion: same; sound: none.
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
- [ ] A test names the payoff-gated release and the pre-sale sale-block reason with its enabling action.

## Core dependencies (out of scope)

- Covenant definitions, thresholds, advance rates and guarantee pricing are engine-owned.
- The borrowing base and eligible collateral must be exposed by the engine; the UI must not estimate them.
- Lien status must be queryable per asset so badges and sale guards agree everywhere.
- Release must remain payoff-gated in the engine; the UI cannot create a shortcut.
- A structured `SALE_REQUIRES_LIEN_RELEASE` reason with an enabling tool is needed on the pre-sale path.
