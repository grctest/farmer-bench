# Collateral, lien, rating and solvency chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Pledge, release, credit and insolvency tools exist, but the lender desk, collateral ledger, rating-event card, distress panel and sale-block banner do not - the three-way squeeze arrives as isolated refusals and numbers.

## What the prompt asks for

- One pledge authority binding every sale: a pledged asset cannot be sold at any outlet until the lien is released.
- Collateral value derived from the real asset, never typed by the player.
- Rating events made legible: band, rate and borrowing base change with cause and restoration path.
- Overdraft distress as a countdown with fees, cure options and a terminal preview matching the NAV insolvency view.
- Every fee and cash movement balanced and posted once.
- A named recovery path at every step.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Credit health header (band, rate, base, used) | no | partial | no | `get_credit_status` prose in `InboxCard`; no panel |
| Collateral ledger with lock badges | no | partial | no | `pledge_collateral` / `release_lien` forms; pledged lots not marked in `HoldingsCard` |
| Pledge dialog with value and advance rate | no | partial | no | Generic `SchemaForm` + `PreviewResults`; no derived value display |
| Rating event card | no | partial | no | `request_credit` refusal text; no event history |
| Distress panel with days negative, fees, cures | no | partial | no | `get_insolvency_status` prose; no gauge or cure menu |
| Sale block banner with release path | no | partial | no | Sale refusal appears as a tool error; no banner or link |
| Insolvency preview matching scoring | no | partial | no | `get_insolvency_status` read-only prose |
| AI trace of pledge / blocked sale / choice | no | no | partial | `AIScreen` logs / `RunDetail` transcript |

## Gaps

- `GameScreen` has no Credit health card and `action-catalog.ts` has no lending actions; everything is in `ToolIndexDialog`.
- Pledged lots are indistinguishable from free lots in `HoldingsCard`; there is no lock badge or text status.
- The sale block is discovered only when a sale fails; no outlet shows a lien banner with amount, lender and release action.
- Rating band changes and overdraft fees are ledger/prose, not a persistent card.
- The distress and insolvency views are not compared, so a disagreement could not be flagged.
- Borrowing base is a number in a tool response; no threshold markers.

## Proposed UX

- **Credit health header** (Lender desk): band chip (STRONG / STABLE / WATCH / RESTRICTED), rate, borrowing base, line used, next deadline and the metrics that moved the band with threshold markers.
- **Collateral ledger:** asset, kind, appraised value from state, lien holder, pledged date, release conditions and a lock badge; rows expand to the underlying asset.
- **Pledge dialog:** eligible assets with values, advance rate, resulting borrowing base, release conditions and a consent checkbox.
- **Rating event card:** before → after band, cause, rate change, limit change and what restores standing.
- **Distress panel:** overdraft balance, days negative, fees by night, fee rate explained, cure options with costs and a solvency gauge.
- **Insolvency panel:** plain-language reason, liquidation order, estimated recovery, debt discharged and remaining debt, labelled as the same outcome scoring will use.
- **Sale block banner** on every outlet: "This lot is pledged to [lender] for $X. It cannot be sold until the lien is released." with a button to the collateral tab.
- **Primary flow:** credit health card → pledge with preview → sale blocked with banner → release or pay down → band updates → distress cures tracked nightly.

## Data and server needs

- Add a `credit` projection to `TurnContext`: band, ratePct, borrowingBaseCents, lineUsedCents, collateral `[{assetId, kind, valueCents, lienHolder, pledgedDay, releaseConditions, locked}]`, rating events `[{day, fromBand, toBand, cause, rateAfter, limitAfter}]`, overdraft `{balanceCents, daysNegative, feesAccruedCents, feeRatePct, cureOptions[]}`, insolvency preview and threshold markers.
- Mark pledged lots in the `inventory` projection (`pledgedTo`, `locked`) so every screen can show it.
- Project sale-block reasons per outlet with the release enabling tool.
- Return structured `details` for pledge, release, draw and fee postings.
- Keep valuation, advance rates, rating math, fee accrual and liquidation engine-side.

## Accessibility

- Bands are text + icon + colour; every threshold shows the number and direction.
- Money uses tabular figures; rates are labelled percentages.
- The lien lock is in the lot's text status, not only a badge colour.
- The distress timeline is a text list of nights and fees; dialogs trap focus.
- The rating change is announced to screen readers; reduced motion stops the gauge needle animation while the numeric marker stays.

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

- Collateral valuation, advance rates, rating math, fee accrual, liquidation and NAV computation are engine-owned; the UI faithfully presents them and flags disagreements rather than resolving them.
- The overnight compounding of distress fees is a core rule; the UI shows the accrued total it is given.
- Warehouse receipts and commodity pricing belong to the storage and market systems; the lender reads them.
