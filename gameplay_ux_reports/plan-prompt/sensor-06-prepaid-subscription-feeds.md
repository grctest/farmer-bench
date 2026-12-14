# Prepaid information feeds - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a feed can be bought through the generic `subscribe` form and the Info desk shows its term, expiry and days left with an expiry warning, but the four products are never presented or compared, and no read receipt shows the fee, lag and band that coverage is supposed to change.

## What the prompt asks for

- Present the four prepaid feeds as distinct products with id, price, 365-day term and the exact sources each covers.
- Scope the benefit precisely: covered reads get waived fees, reduced lag and better fidelity; uncovered reads keep their published band, cost and lag.
- Post one cash expense per purchase, record a unique id and expiry day, and refuse a duplicate active feed or a stale purchase kindly.
- Show expiry clearly and name the renewal tool.
- Never disclose hidden truth through a feed.
- Make the second season start clean: an expired prepaid term cannot be reused.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Marketplace of the four feeds with price, term and coverage | no | no | no | `SUBSCRIPTION_CATALOG` exists (`info-subscriptions.ts:32-90`) and `availableSubscriptions` is projected (`observe.ts:3457-3470`), but the Info desk renders only owned records (`info-desk.tsx:580-644`) |
| Coverage matrix of sources across feeds | no | no | no | `coveredSourceIds` is projected and ignored by the UI (`observe.ts:3459-3466`); no table exists |
| Buy feed: one expense, expiry recorded | partial | yes | partial | `subscribe` charges once and records a term (`info-economy.ts:453-550`); the form is generic and shows no price or expiry before commit |
| Active feeds strip with term, expiry, days left, renew | partial | partial | no | The Info desk lists term, expiry day and days left as text plus an active/expired badge (`info-desk.tsx:612-641`, `sensor-plan.ts:155-180`); no term bar and no renew control |
| Request a read whose fee, lag and band reflect coverage | partial | partial | no | `Request advice` is a generic form (`action-catalog.ts:597-602`); advice cards show value ± band (`info-desk.tsx:645-689`) but no fee, lag or coverage badge |
| Read receipt: list price, discount, final fee, lag, band | no | no | no | The projection already carries `costCents`, `ownerHours` and `lagDays` per read (`observe.ts:3482-3505`); `adviceSummaries` drops them (`info-desk.tsx:121-167`) |
| Expiry banner and renewal action | partial | partial | no | A warning appears within 14 days of expiry (`info-desk.tsx:587-611`) naming `information.enablingTool`; there is no renew button and no post-expiry banner |
| Duplicate active feed refused without a second charge | partial | partial | no | The engine returns `ALREADY_ACTIVE` (`info-economy.ts:482-500`); the player sees a banner sentence |
| Expired term cannot be reused | partial | partial | no | `pruneExpiredSubscriptions` drops expired records (`info-subscriptions.ts:142-148`); nothing explains the rule to the player |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The marketplace does not exist: `availableSubscriptions` with cost, duration, noise multiplier and covered sources is already in the info slice (`observe.ts:3457-3470`) but no component reads it.
- No coverage matrix: the four feeds and their overlapping sources are only visible one owned record at a time, so the buy decision cannot be compared.
- The advice read loses its economics: `costCents`, `lagDays`, `accuracy`, `bias`, `confidence`, `ageDays` and `pendingAdvice` are projected (`observe.ts:3472-3510`) but ignored by `adviceSummaries` (`info-desk.tsx:121-167`).
- No coverage badge on a read ("Covered by Market feed: fee waived, 1 day faster"), so the subscription's benefit is unobservable exactly where it matters.
- The expiry warning is a single `role="status"` sentence with raw day numbers (`info-desk.tsx:587-611`); there is no term bar, no renew action, and nothing after the term has actually lapsed.
- The purchase form shows no price, term, coverage or expiry date before commit; the player discovers them afterwards in the record list.
- A duplicate purchase is only refused after submission, and the message is the raw engine code path rather than "You already have this feed until day X".
- The seasonal reset rule is engine-only; a student can be surprised that last year's term is gone.

## Proposed UX

- **Shop -> Information:** four feed cards - name, one-line promise, price, "365 days", coverage chips, and a "what it covers" expander - with the coverage matrix one layer down.
- **Coverage matrix:** sources down the side, the four feeds across the top, check marks for coverage, and a caption that overlaps are normal; a `not covered` row states that the standard fee and lag apply.
- **Active feeds strip:** each feed with a term bar, expiry date, days left, and a Renew button; the bar has a text equivalent ("expires day 210, 34 days left").
- **Advice read card:** source, topic, reported value, band, delivered date and a coverage badge - `Covered by Market feed: fee waived, 1 day faster` - or `Not covered: standard fee and lag`.
- **Read receipt:** list price, covered discount, final fee, lag in days, and the band, as a small itemized ticket.
- **Expiry banner:** "Your Weather feed expired on day 210. Covered reads now use the full fee and lag." with Renew and a before/after comparison for the coming year.
- **Purchase confirm:** price, term, covered sources, one worked example and the expiry date, with an active duplicate disabled.
- Primary flow: advice read shows fee and lag -> marketplace -> coverage matrix -> buy -> active strip -> covered read receipt -> expiry banner -> renew decision.

## Data and server needs

- A `SubscriptionOffersView` fed by `availableSubscriptions` (`observe.ts:3457-3470`) with name, cost, duration, covered sources and noise multiplier joined from `SUBSCRIPTION_CATALOG` (`info-subscriptions.ts:32-90`).
- Per-source coverage in the matrix, reusing `sourceNoiseMultipliers` already returned by `get_subscriptions` (`info-economy.ts:566-590`).
- Read receipt fields on the advice record: list price, discount, final fee, lag, band and coverage badge (`observe.ts:3482-3505`).
- Renewal comparison: this year's fee and lag versus next year's with and without each feed.
- A post-expiry state with the renewal enabling tool (`info-subscriptions.ts:142-148`, `info-economy.ts:453-550`).
- Protocol: extend the bounded `information` desk (`protocol.ts:943`) and the Info desk's subscription section (`info-desk.tsx:580-644`).

## Accessibility

- Fees, lag days and bands are numbers with units and tabular figures.
- Coverage badges and matrix cells are text plus icon plus colour, never a check-mark colour alone.
- The term bar has a text equivalent, and the expiry is a date plus days left.
- The coverage matrix is a real table with column and row headers and a caption.
- Dialogs trap focus, receipts are announced, and reduced motion disables countdown animation.

## Player mental model and learnability

- **Prerequisites:** the student knows an advice read can cost money and take time to arrive.
- **Likely misconception:** a feed reveals market truth. It changes fee, lag and band only, which every card and the teaching beat must state.
- **First success:** buy one feed and see a covered read cost $0 and arrive a day sooner on the receipt.
- **Teaching order:** compare coverage, buy, read one covered and one uncovered read, then expiry.
- **Safe practice:** the coverage matrix and the expiry date are shown before purchase, and the term bar tracks the remaining days.

## Usability risks

- **Buying a feed that is already active** - prevention: the active strip shows the term and the buy button is disabled; recovery: "You already have this feed until day X" with no second charge.
- **Expecting coverage on every source** - prevention: the coverage matrix with explicit marks; recovery: the uncovered message with the standard fee and lag.
- **Letting a feed expire unnoticed** - prevention: a renewal nudge plus the term bar; recovery: the expiry banner names the renewal action.
- **Reusing an expired term** - prevention: each term is tied to a year and an expiry day; recovery: renewal creates a new term with a before/after comparison.

## Emotional experience and pacing

- **Before:** cost-conscious curiosity - paying for reads adds up.
- **During:** comparison, then a small purchase decision.
- **After:** satisfaction when the receipt shows the fee waived; patience at expiry.
- **Peak and ending:** the first waived-fee receipt is the peak; the expiry and renew decision is the ending. Remove the subscription-trap feeling.

## Juice and feedback moments

- **Feed purchased** (level 2): the term bar starts and coverage badges light up; reduced motion: instant bar and badges; sound: a soft register click, opt-in.
- **Read receipt** (level 1): the fee line shows the waiver and the shorter lag; reduced motion: same text; sound: none.
- **Feed expired** (level 1): the banner appears with the renewal action; reduced motion: same; sound: none.

## Open questions

- Do four overlapping feeds make the coverage matrix fun or confusing?
- Is a 365-day term meaningful, or should the term be a season?
- What makes renewal feel like a choice rather than a chore?

## Acceptance criteria

- [ ] A student can compare the four feeds, buy one and see its effect on a read, without reading JSON or a tool name.
- [ ] Coverage is source-scoped: covered reads improve, uncovered reads do not.
- [ ] A duplicate active feed is refused without a second charge.
- [ ] The 365-day term and expiry day are visible, and the benefit stops at expiry with a renewal action.
- [ ] A prepaid term cannot be reused in a second season.
- [ ] A feed never discloses hidden truth - only fee, lag and band change.
- [ ] The purchase posts once and the active record persists across the year boundary until expiry.

## Core dependencies (out of scope)

- Source coverage, multipliers, lag reductions, fee waivers and expiry arithmetic are engine-owned; the UI displays what the catalog and state publish.
- Subscription catalog rows are content; the UI reads them.
- Advice truth and noise come from the advice system; the feed changes fidelity, not facts.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The marketplace does not exist: `availableSubscriptions` with cost, duration, noise multiplier and covered sources is already in the info slice (`observe.ts:3457-3470`) but no component reads it. - still open
  - No coverage matrix: the four feeds and their overlapping sources are only visible one owned record at a time, so the buy decision cannot be compared. - still open
  - The advice read loses its economics: `costCents`, `lagDays`, `accuracy`, `bias`, `confidence`, `ageDays` and `pendingAdvice` are projected (`observe.ts:3472-3510`) but ignored by `adviceSummaries` (`info-desk.tsx:121-167`). - still open
  - No coverage badge on a read ("Covered by Market feed: fee waived, 1 day faster"), so the subscription's benefit is unobservable exactly where it matters. - still open
  - The expiry warning is a single `role="status"` sentence with raw day numbers (`info-desk.tsx:587-611`); there is no term bar, no renew action, and nothing after the term has actually lapsed. - still open
  - The purchase form shows no price, term, coverage or expiry date before commit; the player discovers them afterwards in the record list. - still open
  - A duplicate purchase is only refused after submission, and the message is the raw engine code path rather than "You already have this feed until day X". - still open
  - The seasonal reset rule is engine-only; a student can be surprised that last year's term is gone. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
