# Farm lender - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-17-farm-lender.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Finance desk reads loan-like records into credit-line, borrowing-base, collateral, covenant and policy panels, but the lender relationship itself (six-document package, day 1-30/275/306 timeline, standing bands, line limit and spread, guarantee quote, lien release path and action cards) exists only in engine tool output, and `desks.lender` is never rendered.

## What the prompt asks for

- Build a credit relationship: request credit, file a complete six-document package inside the day 1-30 review window, and keep the operating line healthy.
- Make the day 306 covenant check a real event: seven covenants and five key thresholds shown as gauges with plain-language results.
- Teach the cost of gaps: incomplete package = 80% limit and +1 point spread; breach = $250 waiver fee and +1 point step-up, with a cure path.
- Protect the borrower from silent mistakes: a pledged asset blocks its sale until the lien is released, never silently netted.
- Show the four standing bands (STRONG / STABLE / WATCH / RESTRICTED) and how behaviour moves terms.
- Desks: credit health header with stat chips and threshold markers, package checklist with sources and a progress ring, review-window timeline, covenant dashboard, collateral ledger, guarantee quote, denial/returned-payment/supplier-hold cards.
- Manual: credit tool set (`request credit`, `file lender package`, `pledge collateral`, `release lien`, `record credit denial`, `record returned payment`, `clear supplier hold`), package status, covenant results, guarantee quote, lender detail.
- AI cockpit: a trace of reading working capital, D/NAV and current ratio, filing inside the window, pledging collateral and facing the check, with a decision line recording the terms before and after.
- Failures are specific and leave cash and NAV intact; deadlines remind at 10 and 3 days; a covenant gauge turns amber before it fails.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Credit-line limit, drawn and utilisation | partial | partial | partial | `finance-desk.tsx:538-578`; derivation `finance-plan.ts:212-236`; `finance.operatingLineCents` `protocol.ts:631-635` |
| Debt/NAV and collateral-coverage gauges with thresholds | partial | no | no | `finance-desk.tsx:523-536` derives only two gauges; no threshold markers or words |
| Six-document package checklist with sources | no | partial | no | Documents `lender.ts:62-71`; completeness `lender.ts:102-120`; `get_lender_status` returns `package` (`finance.ts:1379-1620`); no checklist UI |
| Review-window timeline (day 1-30, 275, 306) | no | no | no | Constants `lender.ts:38-44,98`; the finance calendar marks only loan/policy/capital-call days (`finance-plan.ts:765-793`) |
| Covenant dashboard, seven rows with explanation | partial | partial | no | `finance-desk.tsx:1248-1312` reads generic records; `finance-plan.ts:320-355` derives status; no plain-language row, no threshold summary |
| Standing band badge | no | partial | no | `lenderStandingBand` `lender.ts:1264-1276`; returned by `get_lender_status` (`finance.ts:1540-1620`); no UI |
| Collateral ledger with sale-blocked badge | partial | partial | no | `finance-desk.tsx:1172-1246`; `finance-plan.ts:239-267`; pledge action `action-catalog.ts:929-935`; no sale-blocked badge or release path in the desk |
| Lien release / payoff flow | no | partial | no | Tools `release_lien`/`pay_off_lien` (`finance-credit.ts:895,995`); `desks.lender` payoff/release ids (`observe.ts:3271-3320`) never rendered |
| Guarantee quote with fee and rate discount | no | partial | no | `guaranteePricingCents` `lender.ts:1299-1326`; returned as `guarantee` by `get_lender_status`; no UI |
| Denial / returned payment / supplier hold cards | no | partial | no | Tools `finance-credit.ts:735,1125,1207`; journal shows only inbox text (`journal-panel.tsx:290-347`) |
| Deadline reminders at 10 and 3 days | partial | partial | no | Journal deadlines tab `journal-panel.tsx:356-388`; no lender-specific reminder |
| AI decision line with terms before/after | no | no | partial | `AIScreen.tsx:754-835` shows raw log/timeline text only |

## Gaps

- The lender projection exists but is unread: `desks.lender` (`protocol.ts:952`, `observation.ts:633`) carries pledged lots, payoff-ready and released lien ids, enforcement, next covenant check day and the enabling tools (`observe.ts:3271-3320`), yet no `_astro` component references it.
- `get_lender_status` already returns `package`, `standingBand`, `lineLimit`, `persistedSpreadPts`, `guarantee`, `rollover`, `covenants`, `covenantInputs` and `lenderIdentity` (`finance.ts:1540-1620`), but the Finance desk never calls it or displays its result.
- The six documents, seven covenants, published thresholds and 80%/+1 spread rule are not visible anywhere; the desk only derives covenant status from whatever generic records happen to exist (`finance-desk.tsx:1248-1312`, `finance-plan.ts:320-355`).
- There is no review-window timeline or deadline banner for day 30, 275 and 306; the calendar is limited to loan payments, policy expiry and capital calls (`finance-plan.ts:742-803`).
- The standing band and the 80% limit / spread penalty exist only after the fact in tool output; a player cannot see the terms before filing.
- The collateral table shows value and lien but no "sale blocked" state and no Release lien button; the pledge action is buried in the quick-action list (`finance-desk.tsx:1047-1070`).
- No guarantee quote, no rollover refusal explanation, and no card for denial, returned payment or supplier hold.
- The only lender glossary entries are Operating line, Collateral and Covenant (`glossary.ts:231-252`); there is no package, spread, standing or guarantee term.

## Proposed UX

- **Lender desk header** (Finance -> Money tab, above the portfolio): standing badge (STRONG / STABLE / WATCH / RESTRICTED) with a one-line reason, line limit, spread, next deadline ("Review window closes in 6 days"), and four metric chips - working capital, debt/NAV, current ratio, capex headroom - each showing value, threshold and a word, not just a colour.
- **Package checklist panel**: six rows (balance sheet, cash-flow projection, prior-year tax return, insurance proof, lease copies, crop plan), each with source and status (missing / ready / attached / stale), a deep link to where it is produced, and a "4 of 6" progress ring. A footer compares "File complete: 100% limit, 6.5% spread" with "File incomplete: 80% limit, 7.5% spread" side by side.
- **Review-window timeline**: a season bar with day 1-30 review, day 275 operating-line due, day 306 covenant check, a today marker and a text list of the same dates beneath it for screen readers.
- **Covenant dashboard**: seven rows (min working capital, max debt/NAV, min current ratio, capex cap, no new debt, insurance maintained, no collateral sale without consent) with threshold, actual, pass/fail and a plain sentence; the four numeric thresholds are summarised as gauges at the top. A row turns amber when within 10% of failing.
- **Collateral tab**: pledged assets with value, lien holder, ratio, release conditions and a "Sale blocked" badge; a Release lien button prefilled from the record, and a short explanation that a sale is refused until the lender consents.
- **Guarantee quote card**: "Pay $X to reduce your rate by 2.00%" with the break-even in months and the guaranteed portion.
- **Action cards**: denial, returned payment and supplier hold each explain what happened, what it blocks and the next valid move, with the prefilled tool button.
- Primary flow: cash-flow warning -> lender desk -> package checklist -> file (preview terms) -> terms update in header -> watch day 275/306 -> read covenant sheet -> cure, pledge or release.
- Progressive disclosure: the header carries the decision; the package, covenant and collateral detail live in tabs one click down.

## Data and server needs

- Type and render `desks.lender` (`protocol.ts:952`, `observation.ts:633`): `pledgedLots`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay`, `enablingTool`, `payoffEnablingTool` (`observe.ts:3271-3320`).
- Call `get_lender_status` for the desk readout, or project the same fields into `TurnContext`: `package`, `standingBand`, `lineLimit`, `persistedSpreadPts`, `guarantee`, `rollover`, `covenants`, `covenantInputs` (`finance.ts:1540-1620`).
- Publish the document list, covenant list, thresholds, review days, check day and cure window (`lender.ts:38-101`) to the client so the checklist and timeline are not hardcoded.
- Surface the persisted line limit and spread funds (`lender.ts:407-438`) so the header shows the terms actually applied.
- Lender alerts already exist (`observe-alerts.ts:988-1004`); route them into the journal with the deadline math.
- The waiver fee and step-up are engine constants (`lender.ts:57-60`); the results sheet should read them from the tool result, not recompute.

## Accessibility

- Keyboard path: Money tab -> Lender desk -> package row -> file -> review; the filing dialog traps focus and returns it to the checklist.
- Every gauge pairs a number, a threshold and a word; red/amber/green is never the only signal (`MetricGauge` labels must include the status word).
- The season timeline has a text deadline list beside the bar; reduced motion removes the sliding marker and keeps the dates.
- Ratios read as "0.6 (limit 0.6)"; percentages are labelled "spread"; money is dollars; all figures use tabular numerals.
- Checklist statuses are text in a real list, announced by a screen reader; the filing receipt is an `aria-live="polite"` region.
- Pledge and lien-release dialogs state the blocked sale in words before the confirm button.

## Player mental model and learnability

- **Prerequisites:** the student understands cash, debt and a simple ratio, and knows the lender runs an annual review.
- **Likely misconception:** "an incomplete package just delays the loan." The desk must show the two term outcomes side by side before filing, because the package still files at 80% limit and +1 point.
- **First success:** assemble all six documents, file inside days 1-30 and watch the header terms update.
- **Teaching order:** the credit metrics -> the package -> the review timeline -> covenants -> collateral and liens.
- **Safe practice:** the package status and covenant dashboard are read-only until filing, so a student can study thresholds and the what-if terms first.

## Usability risks

- **Filing incomplete without realising the cost** - prevention: the review shows full terms beside 80% limit and +1 spread; recovery: the filing receipt lists exactly which documents were missing.
- **Selling pledged collateral** - prevention: the collateral ledger shows the lien holder and the sale-blocked badge; recovery: the sale is refused with the lien amount and a Release lien path, never silently netted.
- **Missing the day 306 covenant check** - prevention: gauges turn amber before failing and reminders fire at 10 and 3 days; recovery: the results sheet lists the waiver fee, step-up and cure deadline.
- **Treating red/amber/green as the only signal** - prevention: each chip pairs a number, a threshold and a word; recovery: the covenant row explains each result in plain language.

## Emotional experience and pacing

- **Before:** financial anxiety - the season is expensive and cash is thin.
- **During:** responsible stewardship while assembling documents and watching deadlines.
- **After:** relief at a healthy line, or accountability at a breach with a cure plan.
- **Peak and ending:** filing the complete package is the peak; the day 306 covenant sheet is the ending. Remove the feeling that the lender is an opponent rather than a relationship, and never let a fee appear without its cause line.

## Juice and feedback moments

- **Package progress ring** (level 1): the ring counts documents as each attaches; reduced motion: same count; sound: none.
- **Terms update after filing** (level 2): the line limit and spread settle on the header with a journal line; reduced motion: final values; sound: stamp click, opt-in.
- **Covenant check** (level 3): each gauge resolves to pass or fail with its sentence; reduced motion: final states; sound: none.
- **Lien block on sale** (level 1): the sale stops with the lien amount and the release button; reduced motion: same; sound: none.

## Open questions

- Do students understand spread and limit as money, or do the terms need a dollar example beside the percentages?
- Is the day 306 check far enough away to feel like a planning horizon rather than a sudden tax?
- Should a breach be recoverable in-year, or is next-year planning the honest lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can file a lender package inside the window and see their terms change.
- [ ] The six documents and their sources are visible, with missing items clearly marked.
- [ ] An incomplete package shows the 80% limit and +1 point spread before and after filing.
- [ ] The day 306 check lists each covenant's result and any waiver fee.
- [ ] A pledged asset cannot be sold until the lien is released, and the path is clear.
- [ ] The guarantee quote shows both the fee and the rate discount with a break-even.
- [ ] Standing bands move on real events and are visible.
- [ ] Fees and spreads post once and survive the year boundary.
- [ ] Denial, returned payment and supplier hold each have a specific recovery path.

## Core dependencies (out of scope)

- Credit pricing, covenant math, collateral valuation and guarantee economics are engine-owned; the UX presents them faithfully.
- The lender catalog is a stub with no named counterparty wired in; a named provider identity is catalog/content work.
- Full tax and accounting depth belongs to the accountant engagement; the lender desk only consumes the projection it produces.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - The lender projection exists but is unread: `desks.lender` (`protocol.ts:952`, `observation.ts:633`) carries pledged lots, payoff-ready and released lien ids, enforcement, next covenant check day and the enabling tools (`observe.ts:3271-3320`), yet no `_astro` component references it. - still open
  - `get_lender_status` already returns `package`, `standingBand`, `lineLimit`, `persistedSpreadPts`, `guarantee`, `rollover`, `covenants`, `covenantInputs` and `lenderIdentity` (`finance.ts:1540-1620`), but the Finance desk never calls it or displays its result. - still open
  - The six documents, seven covenants, published thresholds and 80%/+1 spread rule are not visible anywhere; the desk only derives covenant status from whatever generic records happen to exist (`finance-desk.tsx:1248-1312`, `finance-plan.ts:320-355`). - still open
  - There is no review-window timeline or deadline banner for day 30, 275 and 306; the calendar is limited to loan payments, policy expiry and capital calls (`finance-plan.ts:742-803`). - still open
  - The standing band and the 80% limit / spread penalty exist only after the fact in tool output; a player cannot see the terms before filing. - still open
  - The collateral table shows value and lien but no "sale blocked" state and no Release lien button; the pledge action is buried in the quick-action list (`finance-desk.tsx:1047-1070`). - still open
  - No guarantee quote, no rollover refusal explanation, and no card for denial, returned payment or supplier hold. - still open
  - The only lender glossary entries are Operating line, Collateral and Covenant (`glossary.ts:231-252`); there is no package, spread, standing or guarantee term. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
