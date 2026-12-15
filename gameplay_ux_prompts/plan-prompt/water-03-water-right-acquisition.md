# Water-right acquisition - gameplay UX prompt

> Adapted from `prompts/plan-prompt/water-03-water-right-acquisition.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Signing for water should feel like a real permit: you see exactly what you are buying, what it covers, what it costs this year, and when it lapses. You want to size it right - not so small that a dry week strands a field, not so large that you overpay for water you never use.

## Goals

- Make a water right an understandable, dated asset: `WR-<field>` or `WELL-<field>`, acres, annual limit, expiry and remaining volume.
- Show the price as plain line items before purchase, so a student can reason about limit, flow, years and acres.
- Run a clear feasibility check before money moves, and never take cash for an application that cannot work.
- Teach renewal: a right that expires turns irrigation off, and the reminder arrives before that happens.
- Keep every refusal non-destructive, specific and paired with the next valid action.

## Where it appears

- **Guided Farm:** `Water` card -> `Rights`; a right dossier for each field; suggestion cards ("Field 2's water right expires this year - renew it"); inbox reminder; journal receipt.
- **Manual:** `More Tools` -> `Water` -> `buy_water_right`; `Holdings` -> `Water rights` list; a field card action `Acquire right`.
- **AI cockpit:** a `Water rights` job view showing the application, the feasibility rows, the price lines, and the final accepted or refused call.

## Core loop

1. **Notice** a field without a right, or a right nearing expiry, from the field chip or inbox.
2. **Open** the purchase wizard from the field, the Water card or the Shop.
3. **Size** the right: pick the source (well or river), the acres to cover, the annual limit and the number of years.
4. **Review** the price breakdown, the expiry date and the feasibility checklist.
5. **Confirm** to post cash once and receive the right dossier; or fix the failing checklist row and retry.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy water right | Field chip, Water card, Shop | Source, field, acres, annual limit, years | Creates the right, posts cash once |
| Renew right | Right dossier | Years | Extends expiry from the current year |
| Change sizing before purchase | Wizard | Acres, limit, years | Recomputes the price and the checklist live |
| Check feasibility | Wizard step | Field, source | Shows pass/fail rows for every gate |
| View right | Right dossier | - | Limit, acres, expiry, remaining ML, source |
| Cancel application | Wizard | - | Closes with no change to cash or state |

- **Control specificity:** acres is a slider capped at the field size (with the field's acres as the maximum and a floor of 1), annual limit a whole-ML number input with min/max from the source's catalog band, years a whole-number stepper (1-10); each control shows its unit and its live effect on the price.
- **Picker over id:** source is a pair of cards (Well / River), field a picker from the farm's fields with acres and current right shown, never an id typed into a text box.

## Screens and panels

- **Rights list (`Holdings > Water rights`):** one row per right: id, field, source icon, acres, limit, remaining ML, expiry year, status (`active`, `expiring`, `expired`).
- **Wizard step 1 - Field and source:** the field picker with a map thumbnail, and source cards for Well and River showing reliability and energy tariff.
- **Wizard step 2 - Sizing:** acres slider capped at the field size, annual limit input in ML with a "typical for this field" hint, years stepper. Live helper: "Covers 40 acres, enough for about 3 passes at flowering".
- **Price breakdown card:** separate lines in words: "Annual limit 25 ML x 2,500¢ x 3 years", "Flow 150 LPM x 100¢ x 3 years", "Acres 40 x 1,000¢", then a bold total.
- **Expiry line:** "Expires at the start of year 4 (in 1,096 days)" with the renewal reminder date.
- **Feasibility checklist:** one row per gate with an icon and a sentence - parcel can be irrigated, acres cover the field, cash, no active burst, soil not saturated. A failing row expands to its fix.
- **Right dossier:** the same facts as a permanent card, plus the irrigation history and a `Renew` button.
- **Empty state:** "No water rights yet. A right is what lets a field irrigate - buy one from the field card or the Shop."

## Feedback and consequences

- **Before purchase:** the full price, the expiry, the covered acres and the checklist results. The confirm button states the cash delta.
- **After purchase:** journal line ("Bought WELL-2: 25 ML/yr for 40 acres, expires year 4, 78,000¢"), inbox receipt, the field chip turns from `No right` to `Well right`, and cash updates once.
- **Warnings:** "This right is smaller than the field - 15 acres will be uncovered", "This limit is below one full pass at flowering", "You already have an active right on this field - buying again extends it".
- **Never hide:** the per-year cost, the expiry, or that the source's drought behaviour still applies after purchase.
- **In-dialog receipt:** confirming ends on a receipt stage - the right's name, covered acres, annual limit, expiry year and the cash posted once - with `Buy another` or `Done`; a refusal ends on the failing checklist row with its fix, not a disappearing toast.
- **Deal visible before commitment:** the confirm button states the cash delta (`Buy WELL-2 - 78,000¢ now, expires year 4`) so the price and the term are read together before the press.

## Progression and unlocks

- **New player:** the first right is part of the irrigation tutorial, bought for the starter field with a guided default.
- **Mid game:** renewal reminders, the acreage mismatch warning, and the source choice between well and river.
- **Later:** multi-year deals, rights inventory in NAV, and mastery badges ("Never irrigated without a right", "Renewed before expiry every year").

## Failure and recovery

- `The field has no irrigation setup.` -> `Build a pivot or use the home yard`.
- `This right covers 40 acres - the field is 55.` -> `Increase acres` or `Pick a smaller field`.
- `The right's annual limit is already used up.` -> `Increase the limit` or `Wait for the new year`.
- `A burst pipe is active - repairs must come first.` -> `Repair burst pipe`.
- `The soil is saturated - irrigation would be refused.` -> `Wait` or `Check drainage`.
- `Not enough cash: 78,000¢ needed, 52,000¢ available.` -> shows the gap and how many years you can afford.
- A refused application leaves the farm exactly as it was, with the checklist row that failed still visible.

## Workers and automation

- Buying is an owner action, not a crew task; the owner's paperwork time appears in the owner's hours as a small cost of a few hours when the day is simulated.
- The clerk or foreman can be delegated the renewal reminder as an office task in the plan queue.
- AI mode: the cockpit shows the model's sizing choice, the price lines it considered, and the rejection code if refused.

## Accessibility and comfort

- Wizard is fully keyboard navigable, with a progress list and a focus trap; each step can be revisited without losing inputs.
- Pass/fail rows use icon and text, not colour alone.
- All money is shown with the unit and grouped digits; totals use tabular figures.
- The price breakdown has a plain-language summary sentence for screen readers.
- Reduced motion: no step transition animation.
- Full keyboard path through each wizard step: Tab covers the field picker, source cards, acres slider (arrows adjust), limit input, years stepper, price card and the Continue/Confirm buttons; Escape cancels with a discard guard when inputs changed and returns focus to the field chip that opened the wizard.
- At 360 px each step is one column with no horizontal overflow; the source cards, slider thumb and stepper buttons keep 44 px targets; axe is clean on every step.

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation needs a right and that a right covers acres.
- **Likely misconception:** a water right is a one-number purchase. The price breakdown must show limit, flow, acres and years as separate lines.
- **First success:** size a right, read the bold total, pass the checklist and receive the right dossier.
- **Teaching order:** field and source, sizing, price lines, feasibility checklist, then expiry and renewal.
- **Safe practice:** the wizard can be cancelled with no change, and the starter right is bought with a guided default.

## Usability risks

- **Buying a right too small for the field** - prevention: a live warning "15 acres will be uncovered"; recovery: increase acres before confirm.
- **Not noticing the expiry** - prevention: the expiry line with days and the reminder date; recovery: renew from the dossier.
- **Ignoring a failed feasibility row** - prevention: each row expands to its fix; recovery: the failed row stays visible after a refusal.
- **Reading the price as one opaque fee** - prevention: line items in words; recovery: the total is restated with a plain-language summary.
- **A checklist row failing with an invisible reason** - prevention: every row shows its sentence and expands to the fix even when it passes only part of a gate; recovery: after a refusal the failed row stays on screen with its `Increase acres` / `Wait for the new year` action.
- **A missing cash figure read as zero** - prevention: if the cash balance is not published, the row says "Cash balance unavailable" rather than showing `0¢ available`; recovery: the buy button stays disabled with that reason.

## Emotional experience and pacing

- **Before:** serious, permit-like.
- **During:** sizing deliberation while the checklist builds confidence.
- **After:** ownership pride at the dossier; fairness when refused.
- **Peak and ending:** the right appearing on the field card is the peak; the renewal reminder is the ending. Remove confusion about what was bought.

## Juice and feedback moments

- **Right purchased** (level 2): the dossier slides out and the field chip changes from "No right" to "Well right"; reduced motion: instant; sound: paper stamp, opt-in.
- **Checklist row passes** (level 1): the icon flips to pass with its sentence; reduced motion: same; sound: none.
- **Application refused** (level 1): the failed row stays highlighted with the fix; reduced motion: same; sound: none.

## Open questions

- Do students reason about acres x limit x years, or just accept the guided default?
- Is the expiry clearer as a day count or as a year number?
- Should renewals be prompted automatically, or always be a manual decision?

## Acceptance criteria

- [ ] A student can buy a right from a field card without reading JSON or a tool name.
- [ ] The price is broken into understandable lines before purchase.
- [ ] The covered acres and expiry are shown before and after purchase.
- [ ] A failed feasibility row is specific and offers the next action.
- [ ] A refused application posts no cash.
- [ ] The right appears in Holdings and on the field card immediately.
- [ ] Expiry produces an inbox reminder before it lapses.
- [ ] Renewing extends the expiry and shows the new date.
- [ ] The purchase appears in the journal and can be inspected.
- [ ] No raw tool name, JSON or right id appears on a player surface; the field and source are pickers and the right id is a hover title.
- [ ] Acres, limit and years are bounded, unit-labelled and defaulted; a test names that acres cannot exceed the field size.
- [ ] The confirm button states the cash delta and the expiry before purchase; the purchase ends on a receipt stage with the cash posted once.
- [ ] Every checklist row, passing or failing, has a visible sentence and a fix; a test names that a failed row survives a refusal.
- [ ] At 360 px no wizard step overflows horizontally, targets are 44 px and axe is clean.

## Core dependencies (out of scope)

- The price formula components and the source flow/limit values are catalog and engine truth; the UI renders the lines.
- Expiry arithmetic and the year boundary are engine rules.
- Feasibility gate order and rejection codes are engine rules; the UI maps them to sentences.
- NAV treatment of rights is engine scoring.
