# Collateral, lien, rating and solvency chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The finance desk shows credit, borrowing base, collateral and NAV, and the pledge action exists, but the three-way squeeze - pledged asset locked, rating event, overdraft clock - has no coherent surface: no rating event card, no distress panel with fees and cures, no lien badge on the lot, and an insolvency view that only appears after the event.

## What the prompt asks for

- One pledge authority binding every sale: a pledged asset cannot be sold under any outlet or alias until the lien is released.
- Collateral value derived from the real asset, never a typed number.
- A legible rating event: band, rate and borrowing base change, with a later draw unable to ignore the downgrade.
- Overdraft distress as a countdown with fees, cure options and a terminal preview that agrees with the NAV insolvency view.
- Every posted fee and cash movement balanced; no minting or vanishing money.
- A named recovery path at every step.
- Credit health card, collateral locked banner, distress card, insolvency gauge, lender desk tabs, sale lien badges and an AI trace.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Credit health header: band, rate, base, line used | partial | partial | no | Credit panel in `FinanceDesk` (`finance-desk.tsx:540-578`); `creditLine` reads limit/drawn/available (`finance-plan.ts:212-237`) |
| Collateral ledger with value, holder, lock badge | partial | partial | no | Collateral table (`finance-desk.tsx:1173-1230`); `collateralRows` (`finance-plan.ts:239-318`); borrowing-base lien badge (`finance-desk.tsx:649-670`) |
| Pledge dialog with value, advance rate, release conditions | partial | partial | no | `Pledge collateral` chore (`action-catalog.ts:929-934`); generic action-dialog preview (`action-dialog.tsx:249-270`) |
| Sale blocked on a pledged lot with release path | no | partial | no | Server refusal `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` (`markets-tool-sell-spot.ts:218-244`); no lien field on `SaleableLotView` (`protocol.ts:647-677`) |
| Release lien action | no | partial | no | `release_lien` tool (`finance-credit.ts:895-900`) and `pay_off_lien` (`finance-credit.ts:995`); neither is in the catalog |
| Rating event card with before -> after band and cause | no | partial | no | Standing rows in the settlement desk (`settlement-desk.tsx:26,87-91,194-205`); no band-change card or rate/limit delta |
| Draw sized by current band and pledge | no | partial | no | `borrow_operating_line` (`finance.ts:358`) and `repay_operating_line` (`finance.ts:476`); neither is in the catalog |
| Distress panel: days negative, fees, cure options | no | partial | no | Overdraft only appears as a finance number; no distress view or cure menu |
| Insolvency preview matching scoring | partial | partial | no | Settlement desk priority stack only when an insolvency event exists (`settlement-desk.tsx:603`); `get_insolvency_status` tool (`finance.ts:1657`) |
| NAV insolvency cross-check | no | no | no | NAV buckets are generic (`finance-plan.ts:441-478`); no cross-check against the settlement view |

Legend: yes = the mode has a dedicated, legible surface; partial = reachable but generic, incomplete or raw; no = absent.

## Gaps

- There is no credit-health card: band, rate, borrowing base and line used are spread across separate panels, and no band or rate is shown at all in the main finance view.
- The collateral table (`finance-desk.tsx:1173-1230`) lists value and lien but has no lock badge, no release conditions and no expandable underlying asset.
- `release_lien` and `pay_off_lien` exist in the engine but not in the Guided catalog, so the recovery path is unreachable in the main mode.
- A pledged lot carries no badge in the sale wizard or market desk; the lock is discovered only by attempting the sale and reading an inbox code.
- No rating-event history or card exists; the player cannot see what changed the band, the rate or the base.
- There is no distress panel: days negative, fees accrued per night and cure options are not shown anywhere.
- The insolvency preview only exists after the event, so the gauge cannot warn before the threshold; nothing cross-checks it against NAV.
- The pledge form does not show the real asset value, advance rate or resulting borrowing base before commit.

## Proposed UX

- **Credit health header** on the lender desk: band chip `STABLE`, rate `7.4%`, borrowing base `$180k`, line used `$120k / $180k`, next deadline, and a compact `what moved it` line with threshold markers (`cash coverage 1.3x, watch below 1.2x`).
- **Collateral ledger** rows: asset, kind, `value $40k (from asset)`, lien holder, pledged day, release conditions and a lock badge. Expanding a row shows the underlying lot or machine and a `Release` button when eligible.
- **Pledge dialog:** eligible assets with derived values, the advance rate, the resulting borrowing base and the exact release conditions; a consent checkbox before confirm.
- **Rating event card** (persistent, not a toast): `WATCH -> RESTRICTED`, the cause (`missed operating-line payment, day 102`), rate change `8.1% -> 9.6%`, limit change `$180k -> $120k`, and `What restores standing` with the numbers.
- **Sale block banner:** on the lot and at every outlet, `This lot is pledged to the lender for $X. It cannot be sold until the lien is released.` with a `Go to collateral` button that lands on the release form.
- **Distress panel** when the operating account is negative: balance, `days negative 3`, fees by night with a running total, the fee rate explained, a solvency gauge with the threshold and days remaining, and three cure rows (`Pay down`, `Draw emergency credit`, `Sell unpledged assets`) each with its cost.
- **Insolvency panel** at the terminal preview: plain-language reason, liquidation order, estimated recovery, debt discharged and remaining debt, explicitly labelled `the same outcome scoring will use`, plus a discrepancy card if the NAV view disagrees.
- **Primary flow:** pledge -> lock appears -> sale blocked -> settle or release -> sell -> miss a payment -> rating card -> overdraft -> distress cure -> recovered or honest terminal preview.

## Data and server needs

- Add a typed `lender` desk slice (currently `unknown`, `protocol.ts:952`): `{band, ratePct, borrowingBaseCents, lineLimitCents, lineDrawnCents, collateral[{assetId, kind, valueCents, lienCents, holder, pledgedDay, releaseConditions, lockState}], ratingEvents[{fromBand, toBand, cause, day, rateDeltaPct, limitDeltaCents, restoreHint}], distress{overdraftCents, daysNegative, feesAccruedCents, feeRatePct, cureOptions[{id, label, costCents, effect}]}, insolvency{reason, priority[], recoveryCents, debtDischargedCents, remainingDebtCents}}`.
- Project the pledge lock onto `SaleableLotView` (`protocol.ts:647-677`) and every outlet row so the UI can block before the attempt.
- Add catalog entries for `release_lien`, `pay_off_lien`, `borrow_operating_line`, `repay_operating_line` and `get_insolvency_status`, grouped under `Credit`.
- Return structured details for pledge, release, rating events and nightly fee postings so the ledger lines and cards are itemised.
- Share one insolvency basis between the lender slice and the NAV breakdown; the UI flags a disagreement rather than resolving it.

## Accessibility

- Bands are text plus icon plus colour; every threshold shows the number and the direction of the movement.
- Money uses tabular figures; rates are labelled percentages with `%`.
- The lien lock is in the lot's text status, not only a badge colour.
- The distress timeline is a text list of nights and fees, not a chart alone.
- Dialogs trap focus; a rating change is announced through a polite live region.
- Reduced motion stops the gauge needle animation; the numeric marker and threshold stay.

## Player mental model and learnability

- **Prerequisites:** the student knows a loan can be secured by assets and that an operating account can go negative.
- **Likely misconception:** a pledged lot can still be sold with a warning. It is blocked at every outlet until release, so the lock badge must appear the moment a pledge is recorded.
- **First success:** pledge one lot, see the lock badge at the sale screen, settle or release, then sell it.
- **Teaching order:** pledge, borrow, blocked sale, rating event, overdraft distress, then recovery.
- **Safe practice:** the pledge dialog previews the asset value, advance rate and release conditions; the distress panel previews each cure before failure.

## Usability risks

- **Being surprised by a blocked sale** - prevention: a lien badge on the lot before pledging and at every outlet; recovery: the release path sits one click from the block banner.
- **Ignoring a downgrade** - prevention: a persistent rating-event card, not a toast; recovery: the next draw preview uses the new band and rate.
- **Overdraft compounding unseen** - prevention: a nightly fee line plus `fees so far`; recovery: a cure menu with pay down, emergency credit and selling unpledged assets.
- **The insolvency preview disagreeing with scoring** - prevention: one shared basis stated on the panel; recovery: a visible discrepancy card instead of a silent choice.
- **Pledging an asset already pledged** - prevention: the ledger shows the existing lock and holder; recovery: the refusal links to the existing pledge.

## Emotional experience and pacing

- **Before:** confidence from having credit.
- **During:** pressure as the three-way squeeze appears; the player needs agency, not alarm.
- **After:** relief when cured; acceptance and clarity when terminal.
- **Peak and ending:** curing the overdraft is the peak; the insolvency preview is the ending. Remove surprise - every pressure should arrive early enough to act on.

## Juice and feedback moments

- **Pledge locked** (level 1): the lock badge snaps onto the lot and the sale button disables with a reason; reduced motion: same; sound: none.
- **Rating event** (level 2): the band chip changes with a before -> after strip and the rate delta; reduced motion: instant; sound: none.
- **Distress fee night** (level 1): the fee ticks into the ledger with the running total; reduced motion: text update; sound: none.
- **Recovered** (level 3): the solvency gauge climbs out of the red and the distress card clears; reduced motion: final values; sound: a soft chime, opt-in.

## Open questions

- After one pledge, does a student understand the advance rate, or does it need a worked example?
- Is the insolvency preview too scary early, or is honesty the point?
- What makes the rating band feel like a grade they can improve?

## Acceptance criteria

- [ ] A student can see why a pledged asset cannot be sold and how to release it.
- [ ] Collateral value is shown as derived from the asset, never typed by the player.
- [ ] A rating event changes the rate and borrowing base visibly, and a later draw reflects it.
- [ ] The distress panel shows days negative, fees and cure options before failure.
- [ ] The insolvency preview matches the terminal NAV outcome's stated reason and basis.
- [ ] Fees and cash movements post once and balance in the ledger.
- [ ] Every block or failure has a specific reason and a next action.
- [ ] Pledge, rating and distress state survive the tick and year boundary and remain inspectable.

## Core dependencies (out of scope)

- Collateral valuation, advance rates, rating math, fee accrual, liquidation and NAV computation are engine-owned; the UI presents them and flags disagreements rather than resolving them.
- The overnight compounding of distress fees is a core rule; the UI shows the accrued total it is given.
- Warehouse receipts and commodity pricing belong to the storage and market systems; the lender reads them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - There is no credit-health card: band, rate, borrowing base and line used are spread across separate panels, and no band or rate is shown at all in the main finance view. - still open
  - The collateral table (`finance-desk.tsx:1173-1230`) lists value and lien but has no lock badge, no release conditions and no expandable underlying asset. - still open
  - `release_lien` and `pay_off_lien` exist in the engine but not in the Guided catalog, so the recovery path is unreachable in the main mode. - still open
  - A pledged lot carries no badge in the sale wizard or market desk; the lock is discovered only by attempting the sale and reading an inbox code. - still open
  - No rating-event history or card exists; the player cannot see what changed the band, the rate or the base. - still open
  - There is no distress panel: days negative, fees accrued per night and cure options are not shown anywhere. - still open
  - The insolvency preview only exists after the event, so the gauge cannot warn before the threshold; nothing cross-checks it against NAV. - still open
  - The pledge form does not show the real asset value, advance rate or resulting borrowing base before commit. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
