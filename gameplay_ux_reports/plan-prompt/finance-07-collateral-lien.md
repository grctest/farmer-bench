# Collateral and lien release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-07-collateral-lien.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - pledging, payoff and release exist as tools, and the Money desk shows a borrowing-base panel with lien status plus collateral and covenant tables, but there is no pledge preview wizard, no pledged badge on assets, no blocked-sale card and the lender view is projected but never rendered.

## What the prompt asks for

- Collateral tangible: which asset is pledged, what it unlocks and what it blocks.
- A borrowing-base meter so collateral does not read as free money.
- The lien where it matters: on the asset, on the sale screen, and in lender status.
- Covenants in plain language with a due date and a remedy, not a mystery failure.
- Release as a clear, payoff-gated flow with a receipt, and a blocked sale as a helpful moment.
- Lender summary with base, outstanding and headroom plus a pledged/used bar.
- Pledged asset list, covenant strip, pledge and release wizards, blocked-sale card, guarantee quote and records history.
- One consistent block wording at every sale outlet.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lender summary (base, outstanding, headroom) | partial | partial | no | Borrowing base panel shows collateral, borrowed, derived headroom and a headroom gauge (`finance-desk.tsx:581-674`); no pledged/used bar and no outstanding-vs-base pairing |
| Pledged asset list with badge | no | no | no | No `Pledged` badge on holdings, saleable lots or storage lots (`market-depth.tsx:52-215`, `storage-desk.tsx:82-141`); the lender observation carries per-lot receipt/payoff/release state (`observe.ts:3302-3310`) but is unrendered |
| Pledge with preview | partial | partial | no | `pledge` is curated (`action-catalog.ts:932-938`) and `pledge_collateral` is finance-domain so dry-run works (`registry.ts:218-230`); the Review is a flattened detail list (`action-dialog.tsx:249-357`), not an eligible-value/advance/headroom card |
| Blocked sale explains lien and offers release | partial | partial | no | `SALE_REQUIRES_LIEN_RELEASE` is a held outcome (`outcome-banner.tsx:20-28`) and the guard returns `enablingTool` `pay_off_lien` or `release_lien` (`lender.ts:860-870`); the banner renders a raw `Open release_lien` button (`outcome-banner.tsx:221-231`) |
| Covenant strip with values, status and remedy | partial | partial | no | Covenants table shows threshold, actual, badge and days left (`finance-desk.tsx:1248-1311`); status is derived from key-name heuristics (`finance-plan.ts:276-317`), and there is no remedy column |
| Covenant review day visible | partial | partial | no | `COVENANT_CHECK_DAY` is 306 (`lender.ts:98`) and days-left appears when a check day is reported; no early inbox item with current values |
| Release and payoff flow | partial | partial | no | `release_lien` is payoff-gated with `PAYOFF_REQUIRED` (`finance-credit.ts:920-935`) and `pay_off_lien` posts the artifact (`finance-credit.ts:995-1030`); neither has a curated entry, only All farm tools (`action-catalog.ts:1252-1268`) |
| Lender cockpit / AI replay | no | no | no | `desks.lender` is projected (`observation.ts:633`) but typed `unknown` (`protocol.ts:952`) and read by no component |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- `lenderObservation` already publishes pledged ids, payoff-ready ids, released ids, per-lot `warehouseReceipt`/`payoffReady`/`lienReleased`, receipted grain, advance and `nextCovenantCheckDay` (`observe.ts:3270-3320`), but `protocol.ts:952` types the desk as `unknown` and no frontend component consumes it - a ready-made panel left on the floor.
- `lienSaleStatusForLot` is the single per-lot lien answer (`lender.ts:901-925`) used by sale tools, yet `SaleableLotView` has no pledged field (`protocol.ts:600-675`), so the badge cannot agree with the guard.
- The blocked sale is discovered only after attempting it; the banner shows a tool name button instead of a card naming the lender, the lot and `Release lien` / `Pledge another asset`.
- No pledge wizard: the curated action opens a generic input form (`action-dialog.tsx:447-550`) with no eligible-value comparison, advance-rate sentence, locked-assets list or "you cannot sell this until released" consent line.
- Guarantee quoting, partial release and consent recording have no surfaces; `pay_off_lien` requires full operating-line payoff (`finance-credit.ts:995-1010`), which the UI never states before the player tries.
- Covenant status is a heuristic over record keys (`finance-plan.ts:276-317`), not the lender's own evaluation (`lender.ts:469-520`), so the badge can disagree with the engine on the review day.
- No inbox card before the review date with current values and the remedy path; the only trace is a generic deadline line (`finance-desk.tsx:1020-1045`).
- No records view for pledge and release history with ledger links, and no empty state for the collateral panel.

## Proposed UX

- **Money desk > Lender section:** three big numbers - `Borrowing base`, `Outstanding`, `Headroom` - plus one thin bar with pledged value and base used, both labelled in dollars. A `Covenants` strip follows with one row per test.
- **Pledged assets list:** icon, description, eligible value, pledge date, and `Release` or `View`. Empty state: "Nothing pledged. Pledged assets unlock credit but cannot be sold until released."
- **Pledge wizard:** asset picker showing eligible value and the effect on headroom per asset, a preview of the new base, and a mandatory consent line: "You cannot sell this asset until the lien is released." Confirm produces a receipt with the new headroom.
- **Blocked-sale card:** "This lot is pledged to your lender. Release the lien before selling." with the lot id, the lender, and three buttons: `Release lien`, `Pledge another asset`, `Cancel sale`. The same wording at spot, direct, contract, processing and neighbour sale screens.
- **Release wizard:** outstanding loan, payoff required, cash after, resulting base, one confirm. If the engine requires full payoff, say so plainly; if partial release is unsupported, say that too.
- **Covenant row:** plain name, `You: X / Limit: Y`, status pill (`Pass`, `Watch`, `Breach`), `Checked day 306`, and `What to do` with the remedy tool.
- **Records > Lender:** pledge, payoff and release history with ledger links.
- **AI cockpit:** a read-only `Lender cockpit` panel from `desks.lender` with base before/after and the model's pledge/release calls.

## Data and server needs

- Type and project `desks.lender` in `protocol.ts` instead of `unknown` (`protocol.ts:952`), reusing `lenderObservation` (`observe.ts:3270-3320`).
- Add `lien` status (`pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code`, `enablingTool`) to `SaleableLotView` and storage lot views from `lienSaleStatusForLot` (`lender.ts:901-925`).
- Expose the engine's covenant evaluation (`covenantResults`, `lender.ts:469-520`) rather than re-deriving status from key names.
- Add a pledge preview response with eligible value, `COLLATERAL_ADVANCE_PCT`, headroom before/after and the locked asset ids on dry-run.
- Push the covenant review into the deadline list with `COVENANT_CHECK_DAY` and a remedy tool.
- Keep release payoff-gated in the engine; the UI may only display the gate.

## Accessibility

- The borrowing-base bar is labelled with exact numbers and a text summary, not colour alone.
- Covenant status uses words with icons; asset badges include the word `Pledged` and the lender in the accessible label.
- Tables are real tables with headers; long values wrap rather than truncate.
- Keyboard path asset -> pledge -> confirm; focus returns to the pledged row; reduced motion keeps the bar update instant and readable.

## Player mental model and learnability

- **Prerequisites:** the student knows a loan needs security and that a pledged asset is still owned but encumbered.
- **Likely misconception:** pledging sells the asset. The wizard must say "you will not be able to sell this until the lien is released", and the lot keeps the same id through pledge and release.
- **First success:** pledge one stored lot, watch the borrowing base rise, then release the lien and sell the lot.
- **Teaching order:** borrowing base and headroom, pledging, the blocked sale, covenants, release and payoff.
- **Safe practice:** one low-value lot with a small draw so the first pledge and release is reversible.

## Usability risks

- **Trying to sell a pledged lot** - prevention: the `Pledged` badge on every surface and a pre-check on the sale screen; recovery: the blocked-sale card names the lender and offers `Release lien` or `Pledge another asset`.
- **Pledging without seeing the headroom gained** - prevention: the wizard previews eligible value, the advance rate and the new base; recovery: cancelling leaves the asset unpledged.
- **Missing a covenant until review day** - prevention: the covenant strip with `You: X / Limit: Y` and an early Inbox item; recovery: the breach card lists remedies and the consequence of doing nothing.
- **Trust risk: double-posting a release** - prevention: the release is payoff-gated with one confirm; recovery: a second attempt links the existing receipt.

## Emotional experience and pacing

- **Before:** the pull of unlocking cash from things already owned.
- **During:** careful weighing as assets lock and the headroom bar fills.
- **After:** satisfaction when the lien clears and the sale button returns.
- **Peak and ending:** the release receipt is the peak; the completed sale is the ending.

## Juice and feedback moments

- **Pledge recorded** (level 2): the borrowing-base bar rises and the asset gains its badge; reduced motion: instant bar; sound: none.
- **Blocked sale** (level 1): the card states the lien, the lender and the release path; reduced motion: same; sound: none.
- **Release** (level 2): the badge clears and the sale button re-enables; reduced motion: instant state; sound: none.
- **Covenant breach** (level 1): the strip row flips to Breach with the gap and remedy; reduced motion: same; sound: none.

## Open questions

- Is the full covenant set readable as one strip, or does it need grouping by money, operations and insurance?
- Does the advance rate need an interactive example before students trust the headroom number?
- Which blocked sale teaches the lien best: grain, a machine, or a parcel?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why a pledged asset cannot be sold and how to get it back.
- [ ] The borrowing base and headroom are visible before a pledge or draw.
- [ ] Every blocked sale names the lien and offers a release path.
- [ ] Covenant tests show current value, limit, status and remedy in plain language.
- [ ] A pledge or release posts exactly once, with a receipt.
- [ ] The AI cockpit can replay a pledge and release without changing the farm.

## Core dependencies (out of scope)

- Covenant definitions, thresholds, advance rates and guarantee pricing are engine-owned (`lender.ts:86-100`).
- The borrowing base and eligible collateral must be exposed by the engine; the UI must not estimate them.
- Lien status must be queryable per asset so badges and sale guards agree everywhere.
- Release must remain payoff-gated in the engine; the UI cannot create a shortcut.
- A structured `SALE_REQUIRES_LIEN_RELEASE` reason with an enabling tool is needed for the blocked-sale card.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lien release card
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - `lenderObservation` already publishes pledged ids, payoff-ready ids, released ids, per-lot `warehouseReceipt`/`payoffReady`/`lienReleased`, receipted grain, advance and `nextCovenantCheckDay` (`observe.ts:3270-3320`), but `protocol.ts:952` types the desk as `unknown` and no frontend component consumes it - a ready-made panel left on the floor. - _likely addressed - verify_ (wave: "lender/tax cards")
  - `lienSaleStatusForLot` is the single per-lot lien answer (`lender.ts:901-925`) used by sale tools, yet `SaleableLotView` has no pledged field (`protocol.ts:600-675`), so the badge cannot agree with the guard. - _likely addressed - verify_ (wave: "lender/tax cards")
  - The blocked sale is discovered only after attempting it; the banner shows a tool name button instead of a card naming the lender, the lot and `Release lien` / `Pledge another asset`. - _likely addressed - verify_ (wave: "lender/tax cards")
  - No pledge wizard: the curated action opens a generic input form (`action-dialog.tsx:447-550`) with no eligible-value comparison, advance-rate sentence, locked-assets list or "you cannot sell this until released" consent line. - still open
  - Guarantee quoting, partial release and consent recording have no surfaces; `pay_off_lien` requires full operating-line payoff (`finance-credit.ts:995-1010`), which the UI never states before the player tries. - still open
  - Covenant status is a heuristic over record keys (`finance-plan.ts:276-317`), not the lender's own evaluation (`lender.ts:469-520`), so the badge can disagree with the engine on the review day. - _likely addressed - verify_ (wave: "lender/tax cards")
  - No inbox card before the review date with current values and the remedy path; the only trace is a generic deadline line (`finance-desk.tsx:1020-1045`). - still open
  - No records view for pledge and release history with ledger links, and no empty state for the collateral panel. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
