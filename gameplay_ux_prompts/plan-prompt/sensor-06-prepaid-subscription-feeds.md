# Prepaid information feeds - gameplay UX prompt

> Adapted from `prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I pay for the wires I actually use." The player subscribes to the market, weather, agronomy or advisory feed and feels the difference immediately: the reports it covers are cheaper, arrive sooner and carry a tighter band. But the term is a real year, and when it expires the benefit stops - so the subscription panel becomes a small, honest calendar decision.

## Goals

- Present the four prepaid feeds as distinct products, each with its id, price, 365-day term and the exact list of sources it covers.
- Scope the benefit precisely: covered-source fees are waived, lag is reduced and fidelity improves only for those sources; uncovered sources keep their published band, cost and lag.
- Post one cash expense per purchase, record a unique id and an expiry day, and refuse a duplicate active feed or a stale purchase kindly.
- Show expiry clearly: an expired feed stops helping advice and the UI names the renewal tool.
- Never disclose hidden truth through a feed; a feed changes timeliness, cost and noise, not facts.
- Make the second season start clean: a prepaid term cannot be reused after it expires.

## Where it appears

- **Guided Farm:** an Information card in the Shop suggestions and in the plan queue when advice is being paid for repeatedly; an active-subscriptions strip with expiry countdowns; coverage badges on advice reads; a renewal nudge before expiry.
- **Manual:** Shop → Information; the subscriptions panel; advice request forms; the read receipt with fee, lag and band; the report delivery calendar.
- **AI cockpit:** the trace shows the model choosing a feed, requesting advice, and reading the improved lag/cost - and what happens after expiry.

## Core loop

1. **Notice** - advice reads show a fee, a lag and a band; a hint says a feed could cover them.
2. **Compare** - the marketplace lists the four feeds with price, term, covered sources and the expected effect.
3. **Buy** - confirm; one cash expense posts, the feed is active until its expiry day, and the panel shows the countdown.
4. **Use** - request a covered read: the fee is waived, the lag is shorter and the band is tighter. An uncovered read is visibly unchanged.
5. **Expire** - on the expiry day the benefit stops; a banner names the renewal action.
6. **Renew or not** - the player decides with a before/after comparison for the coming year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse feeds | Shop → Information | None | Four cards with price, term, coverage |
| Compare coverage | Feed card → Details | None | Covered vs uncovered sources table |
| Buy feed | Card | Confirmation | One expense; expiry day recorded |
| View active feeds | Subscriptions strip | None | Feed, start, expiry, days left |
| Request advice | Advice panel | Source, topic, crop | Fee/lag/band reflect coverage |
| Read receipt | After a request | None | Fee charged, lag, band, coverage used |
| Renew | Expiry banner | Confirmation | New 365-day term; the old one cannot be reused |
| Choose advice request | Advice panel | Source picker from the published source list, topic, crop; the fee and lag for that source shown before sending | Covered reads show the waiver; uncovered reads show the standard fee |

## Screens and panels

- **Marketplace grid:** four subscription cards - name, one-line promise, price, "365 days", coverage chips and a "what it covers" expander.
- **Coverage matrix:** sources down the side, the four feeds across the top, check marks where a feed covers a source, so overlaps are obvious.
- **Active subscriptions strip:** each feed with a term bar, expiry date, days left and a renew button.
- **Advice read card:** source, topic, reported value, band, delivery date, and a coverage badge: "Covered by Market feed: fee waived, 1 day faster".
- **Read receipt:** list price, covered discount, final fee, lag, and the band.
- **Expiry banner:** "Your Weather feed expired on day 210. Covered reads now use the full fee and lag." with renewal.

## Feedback and consequences

- **Before buying:** price, term, covered sources, one worked example ("A market price read costs $X today; with this feed it costs $0 and arrives 1 day sooner"), and the expiry date.
- **After buying:** receipt, active strip, and the coverage badges on the next read.
- **Before a read:** the fee and lag that will be charged, with the coverage explanation.
- **At expiry:** a persistent banner and the enabling action; no silent downgrade.
- **Warnings:** duplicate active feed, insufficient cash, feed expired, source not covered.
- **Deal visible before commitment:** the feed card shows price, term, covered sources, the worked example and the expiry date before purchase; the read card shows the fee and lag that will be charged before the request is sent.
- **In-dialog receipt:** the purchase, the advice read and the renewal keep their receipt on the panel - price, term, expiry day, fee waived, lag - with the active strip updated in place, not a toast.

## Progression and unlocks

- Appears once the player has paid for advice more than a few times.
- First task: compare the coverage matrix and buy one feed.
- Later layers: overlapping feeds, renewing before a critical report, and deciding when the fee savings justify the subscription.
- Teaching beat: "subscriptions change the cost and speed of information, not the truth".

## Failure and recovery

- **Duplicate purchase:** "You already have this feed until day X." with the active record; no second charge.
- **Insufficient cash:** price and cash shown.
- **Expired feed:** benefit stops, banner offers renewal; a stale term is never reused.
- **Uncovered source:** "This source is not covered; the standard fee and lag apply."
- **Stale/expired advice:** the read is rejected with the date and the option to request again.
- Every failure leaves cash and active subscriptions untouched.

## Workers and automation

- No crew is involved; the panel says so.
- The plan queue can chain "buy feed → request advice → review" with a cost preview.
- In the AI cockpit, the model's subscription and advice calls are shown; after expiry, the same request visibly costs more and arrives later.

## Accessibility and comfort

- Fees, lag days and bands are numbers with units and tabular figures.
- Coverage badges are text plus icon plus colour.
- The term bar has a text equivalent ("expires day 210, 34 days left").
- The coverage matrix is a real table with headers.
- Dialogs trap focus; receipts are announced.
- Reduced motion disables countdown animations.
- **Keyboard and width:** the four feed cards, the coverage matrix and the renew button are reachable by Tab in order; Escape closes the purchase dialog and returns focus to the card; at 360 px the coverage matrix reflows to stacked rows without horizontal overflow and every target is 44 px.
- **Axe and names:** the shop and subscriptions panel are axe-clean for serious/critical violations, and the term bar's accessible name matches its visible text ("Expires day 210, 34 days left").

## Player mental model and learnability

- **Prerequisites:** the student knows advice reads can cost money and take time to arrive.
- **Likely misconception:** a feed reveals market truth. It changes fee, lag and band only, which the teaching beat must state.
- **First success:** buy one feed and see a covered read cost $0 and arrive a day sooner on the receipt.
- **Teaching order:** compare coverage, buy, read one covered and one uncovered read, then expiry.
- **Safe practice:** the coverage matrix and the expiry date are shown before purchase, and the term bar tracks the remaining days.

## Usability risks

- **Buying a feed that is already active** - prevention: the active strip shows the term; recovery: the duplicate message with the active record and no second charge.
- **Expecting coverage on every source** - prevention: the coverage matrix with explicit check marks; recovery: the uncovered message with the standard fee and lag.
- **Letting a feed expire unnoticed** - prevention: a renewal nudge plus the term bar; recovery: the expiry banner names the renewal action.
- **Reusing an expired term** - prevention: each term is tied to a year and an expiry day; recovery: renewal creates a new term with a before/after comparison.
- **An expired feed still shown as active** - prevention: the term bar and status flip on the expiry day with the banner; recovery: the renewal action creates a new term, never reusing the old.
- **A missing fee line read as free** - prevention: the receipt always prints list price, discount and final fee, including $0; recovery: the coverage badge explains the waiver.

## Emotional experience and pacing

- **Before:** cost-conscious curiosity.
- **During:** comparison, then a small purchase decision.
- **After:** satisfaction when the receipt shows the fee waived; patience at expiry.
- **Peak and ending:** the first waived-fee receipt is the peak; the expiry and renew decision is the ending. Remove the subscription-trap feeling.

## Juice and feedback moments

- **Feed purchased** (level 2): the term bar starts and coverage badges light up; reduced motion: instant; sound: soft register click, opt-in.
- **Read receipt** (level 1): the fee line shows the waiver and the shorter lag; reduced motion: same; sound: none.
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
- [ ] No raw tool name, JSON or feed id appears on the marketplace or read receipt; feeds are named in words with their covered sources.
- [ ] The advice source is a picker and every fee, lag and band is unit-labelled with the coverage applied visibly.
- [ ] The coverage matrix marks covered and uncovered sources explicitly; an uncovered read keeps its standard fee and lag.
- [ ] The 365-day term, expiry day and days left are visible before purchase and on the active strip.
- [ ] A test names the expiry behaviour: on the expiry day the benefit stops, the banner offers renewal, and the old term cannot be reused.

## Core dependencies (out of scope)

- Source coverage, multipliers, lag reductions, fee waivers and expiry arithmetic are engine-owned. The UI displays what the catalog and state publish.
- Subscription catalog rows are content; the UI reads them.
- Advice truth and noise come from the advice system; the feed changes fidelity, not facts.
