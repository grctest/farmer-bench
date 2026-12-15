# Collateral, lien, rating and solvency chain - gameplay UX prompt

> Adapted from `prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I pledged grain to get the loan, and now I can't sell it." The player feels the three-way squeeze of real finance: a pledged asset is locked, a missed payment lowers the rating that sizes the next loan, and an overdraft starts a clock. The good version of this feeling is seeing all three pressures on one screen early enough to act - and the game should never let any of them arrive as a surprise.

## Goals

- Make one pledge authority bind every sale: a pledged asset cannot be sold, at any outlet, under any alias, until the lien is released.
- Show the value of collateral as derived from the real asset, never from a number the player typed.
- Make a rating event legible: a default or missed obligation changes the standing band, the rate and the borrowing base - and a later draw cannot ignore the downgrade.
- Show overdraft distress as a countdown with fees, cure options and a terminal-outcome preview that agrees with the NAV insolvency view.
- Keep every posted fee and cash movement balanced: the distress path may hurt, but it never mints or vanishes money.
- Give the player a clear, named recovery path at every step.

## Where it appears

- **Guided Farm:** a Credit health card in the plan queue when cash or collateral is tight; a Collateral locked banner on affected lots; a Distress card when the operating account goes negative; an insolvency gauge when the clock starts.
- **Manual:** Finance → Lender desk (collateral, credit, distress tabs); sale screens with lien badges; `get_insolvency_status`; the ledger.
- **AI cockpit:** the trace shows the model reading its borrowing base, pledging collateral, being blocked at a sale, and choosing between paying down, drawing emergency credit or releasing a lien.

## Core loop

1. **Notice** - the Credit health card shows the standing band, borrowing base, line used and any pledged assets with their lock badges.
2. **Pledge or borrow** - when cash is needed, choose eligible collateral; the preview shows its real value, the advance rate and the release conditions. Confirm the pledge.
3. **Feel the lock** - the pledged lot now shows "Sale blocked: pledged to lender" at every sale outlet, with the lien amount and a "Release lien" path.
4. **Miss or default** - if an obligation is missed, a rating event card explains the change: new band, new rate, new borrowing limit.
5. **Distress** - if the account stays negative, the Distress card shows days negative, fees accrued, and cure options.
6. **Recover** - pay down, draw emergency micro-credit, sell unpledged assets or release a lien after settlement; the card updates each night.
7. **Terminal** - if nothing cures it, the insolvency panel shows the reason, the liquidation preview, recoveries and remaining debt, matching what scoring will decide.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View credit health | Lender desk | None | Band, rate, borrowing base, line used |
| Pledge collateral | Collateral tab | Asset, consent | Lien recorded; asset locked from sale |
| Release lien | Collateral tab | Asset, settlement | Lien released when obligations met |
| Request operating credit | Lender desk | Amount, purpose | Draw sized by rating and pledge |
| View rating events | Credit tab | None | History of band changes with causes |
| View distress | Distress tab | None | Days negative, fees, cure options |
| Pay down overdraft | Distress tab | Amount | Cash posted; balance reduced |
| Draw emergency credit | Distress tab | Amount | Capped loan; interest terms shown |
| View insolvency status | Distress tab / More Tools | None | Reason, liquidation order, recovery, remaining debt |
| Sell pledged asset | Any sale outlet | Asset | Blocked with the lien and release path |
| Set pay-down amount | Distress tab | Dollars, bounded by cash and the overdraft balance, defaulted to the smallest cure, with a max link | Balance and fees after are previewed; the payment posts once |

## Screens and panels

- **Credit health header:** standing band chip (STRONG / STABLE / WATCH / RESTRICTED), rate, borrowing base, line used, next deadline, and the metrics that moved the band with threshold markers.
- **Collateral ledger:** asset, kind, appraised value from state, lien holder, pledged date, release conditions, and a lock badge. Rows expand to show the underlying asset.
- **Pledge dialog:** eligible assets with values, advance rate, resulting borrowing base, release conditions and a consent checkbox.
- **Rating event card:** before → after band, cause, rate change, limit change, and what would restore standing.
- **Distress panel:** overdraft balance, days negative, accrued fees by night, fee rate explained, cure options with their costs, and a solvency gauge.
- **Insolvency panel:** reason in plain language, what would be liquidated in what order, estimated recovery, debt discharged and remaining debt - explicitly labelled as the same outcome scoring will use.
- **Sale block banner:** "This lot is pledged to [lender] for $X. It cannot be sold until the lien is released." with a button to the collateral tab.

## Feedback and consequences

- **Before pledging:** real asset value, advance rate, new borrowing base, and the exact release conditions.
- **Before drawing credit:** the rate from the current band and the limit the pledge supports.
- **On a rating event:** a persistent card, not a toast; the band change is announced with its cause.
- **Each night in distress:** a fee line in the ledger and a "fees so far" figure; the panel never hides compounding.
- **Before terminal failure:** the gauge warns before the threshold, with the exact numbers and the days remaining.
- **Warnings:** asset already pledged, sale blocked, over-pledged, downgrade limiting a draw, overdraft, repeated default, stale pledge.
- **Consistency:** if the distress panel and the NAV insolvency view disagree, that is a visible discrepancy card, not a silent choice.
- **Deal visible before commitment:** the pledge dialog shows asset value, advance rate and the resulting borrowing base before consent; the pay-down and emergency-credit forms show cash before → after and the remaining overdraft before posting.
- **In-dialog receipt:** the pledge, release, draw and pay-down keep their receipt in the lender desk - amount, rate, lien state and the ledger line - with the credit header updated in place, instead of closing to a toast.

## Progression and unlocks

- Appears with the first loan or the first cash crunch.
- First task: understand a pledge and a blocked sale.
- Later layers: managing the rating band, choosing between releasing a lien and drawing more, curing an overdraft, and reading the terminal outcome early.
- The system should be practiced in a calm year, not only discovered in a crisis.

## Failure and recovery

- **Sale blocked:** lien amount, lender, release conditions and the release action - never a generic "cannot sell".
- **Already pledged:** link to the existing pledge.
- **Over-pledge:** show eligible collateral and the shortfall.
- **Downgrade:** explain the event, the new limit and the rate; the next draw preview uses the new band.
- **Overdraft:** show the cure menu (pay down, emergency credit, sell unpledged assets) with costs.
- **Uncured distress:** the insolvency panel explains what happens and how the final NAV will be computed.
- Every refusal leaves cash, collateral and NAV untouched.

## Workers and automation

- No crew, field or machine is bound by this chain; the lender desk says so explicitly.
- The plan queue can chain "release lien → sell lot → pay down line" with a preview.
- In the AI cockpit, the model's pledge and draw calls are shown with the borrowing base before and after; a sale attempt on a pledged lot appears as a refusal.

## Accessibility and comfort

- Bands are text plus icon plus colour; every threshold shows the number and the direction.
- Money uses tabular figures; rates are labelled as percentages.
- The lien lock is announced in the lot's text status, not only a badge colour.
- The distress timeline has a text list of nights and fees.
- Dialogs trap focus; the rating change is announced to screen readers.
- Reduced motion stops the gauge needle animation; the numeric marker stays.
- **Keyboard and width:** the collateral ledger rows, the distress cure menu and the pledge consent are reachable by Tab in order; Escape closes the pledge dialog with a discard guard and returns focus to the lot; at 360 px the ledger table and rating card stack without horizontal overflow and every target is 44 px.
- **Axe and names:** the lender desk and distress panel are axe-clean for serious/critical violations, and the band chip's accessible name matches its visible text ("Watch - rate 9.1%").

## Player mental model and learnability

- **Prerequisites:** the student knows a loan can be secured by assets and that an operating account can go negative.
- **Likely misconception:** a pledged lot can still be sold with a warning. It is blocked at every outlet until the lien is released, so the lock badge must appear the moment a pledge is recorded.
- **First success:** pledge one lot, see the lock badge at the sale screen, then release the lien after settling and sell it.
- **Teaching order:** pledge, borrow, blocked sale, rating event, overdraft distress, then recovery.
- **Safe practice:** the pledge dialog previews the real asset value, advance rate and release conditions, and the distress panel previews each cure before failure.

## Usability risks

- **Being surprised by a blocked sale** - prevention: a lien badge on the lot before pledging and at every outlet; recovery: the release path sits one click from the block banner.
- **Ignoring a downgrade** - prevention: a persistent rating-event card, not a toast; recovery: the next draw preview uses the new band and rate.
- **Overdraft compounding unseen** - prevention: a nightly fee line plus "fees so far"; recovery: a cure menu with pay down, emergency credit and selling unpledged assets.
- **The insolvency preview disagreeing with scoring** - prevention: one shared basis, stated on the panel; recovery: a visible discrepancy card instead of a silent choice.
- **A zero lien read as no lien** - prevention: the sale banner distinguishes "no lien" from "lien amount not published"; recovery: the collateral ledger is one click away.
- **A projected distress fee read as the settled charge** - prevention: nightly fees are labelled posted versus projected; recovery: the ledger shows one line per night.

## Emotional experience and pacing

- **Before:** confidence from having credit.
- **During:** pressure as the three-way squeeze appears; the player needs agency, not alarm.
- **After:** relief when cured; acceptance and clarity when terminal.
- **Peak and ending:** curing the overdraft is the peak; the insolvency preview is the ending. Remove surprise - every pressure should arrive early enough to act on.

## Juice and feedback moments

- **Pledge locked** (level 1): the lock badge snaps onto the lot and the sale button disables with a reason; reduced motion: same; sound: none.
- **Rating event** (level 2): the band chip changes with a before -> after strip and the rate delta; reduced motion: instant; sound: none.
- **Distress fee night** (level 1): the fee ticks into the ledger with the running total; reduced motion: text update; sound: none.
- **Recovered** (level 3): the solvency gauge climbs out of the red and the distress card clears; reduced motion: final values; sound: soft chime, opt-in.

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
- [ ] No raw tool name, JSON or internal asset id appears on the lender desk or the sale block; the block names the lender and amount in words.
- [ ] The pay-down amount is bounded by cash and the balance, defaulted to a cure, and shows the after state before posting.
- [ ] The pledge dialog shows the asset value, advance rate and new borrowing base before consent, and the asset is a picker.
- [ ] Band changes, fees and the insolvency preview are labelled by epistemic status; a missing value is not shown as zero.
- [ ] A test names the one-authority behaviour: a pledged asset is refused at every outlet, an unpledged one sells, and the release path is visible from the block.

## Core dependencies (out of scope)

- Collateral valuation, advance rates, rating math, fee accrual, liquidation and NAV computation are engine-owned. The UI faithfully presents them and flags disagreements rather than resolving them.
- The overnight compounding of distress fees is a core rule; the UI shows the accrued total it is given.
- Warehouse receipts and commodity pricing belong to the storage and market systems; the lender reads them.
