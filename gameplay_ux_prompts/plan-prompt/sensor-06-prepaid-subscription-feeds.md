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

## Acceptance criteria

- [ ] A student can compare the four feeds, buy one and see its effect on a read, without reading JSON or a tool name.
- [ ] Coverage is source-scoped: covered reads improve, uncovered reads do not.
- [ ] A duplicate active feed is refused without a second charge.
- [ ] The 365-day term and expiry day are visible, and the benefit stops at expiry with a renewal action.
- [ ] A prepaid term cannot be reused in a second season.
- [ ] A feed never discloses hidden truth - only fee, lag and band change.
- [ ] The purchase posts once and the active record persists across the year boundary until expiry.

## Core dependencies (out of scope)

- Source coverage, multipliers, lag reductions, fee waivers and expiry arithmetic are engine-owned. The UI displays what the catalog and state publish.
- Subscription catalog rows are content; the UI reads them.
- Advice truth and noise come from the advice system; the feed changes fidelity, not facts.
