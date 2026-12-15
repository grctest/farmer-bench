# Prepaid information feeds - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the four feeds are published and a feed can be bought, listed with its term and days left, and warned before expiry, but the products are never compared as a set, no read receipt shows the waived fee or shorter lag they exist to change, and the advice card prints the catalog list price rather than what was charged.

## What the prompt asks for

- Present the four prepaid feeds as distinct products, each with its id, price, 365-day term and the exact list of sources it covers.
- Scope the benefit precisely: covered-source fees waived, lag reduced and fidelity improved only for those sources; uncovered sources keep their published band, cost and lag.
- Post one cash expense per purchase, record a unique id and expiry day, and refuse a duplicate active feed or a stale purchase kindly.
- Show expiry clearly: an expired feed stops helping advice and the UI names the renewal tool.
- Never disclose hidden truth through a feed; a feed changes timeliness, cost and noise, not facts.
- Make the second season start clean: a prepaid term cannot be reused after it expires.
- Guided Farm: an Information card in Shop suggestions and in the plan queue when advice is paid for repeatedly; an active-subscriptions strip with countdowns; coverage badges on advice reads; a renewal nudge before expiry.
- Manual: Shop -> Information, the subscriptions panel, advice request forms, the read receipt with fee, lag and band, and the report delivery calendar.
- AI cockpit: a trace of choosing a feed, requesting advice, reading the improved lag and cost - and what happens after expiry.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four feeds as distinct products with price, term, covered sources | partial | partial | no | The shelf card shows `titleCase(id)`, price, `${durationDays}-day term` and "covers ..." (`info-desk.tsx:1556-1589`) from `subscriptionPlans` (`sensor-plan.ts:200-242`); the catalog's names, descriptions and `lagReductionDays` (`info-subscriptions.ts:31-92`) never reach the card |
| Coverage scoped per source; uncovered unchanged | partial | partial | no | Per-source multipliers are engine-side (`info-subscriptions.ts:183-270`); the source catalog shows a "covered" badge from active `coveredSourceIds` (`info-desk.tsx:1741-1745`; `observe.ts:4164-4166`); no advice read carries a coverage badge |
| One expense, unique id, expiry; duplicate refused | partial | partial | no | `subscribe` guards active duplicates before charging (`info-economy.ts:501-512`, `:553-570`); the active strip shows id, term, expiry and days left (`info-desk.tsx:1650-1684`); Subscribe is disabled when owned (`:1590-1613`) |
| Expiry shown, benefit stops, renewal named | partial | partial | no | A banner appears within 14 days (`info-desk.tsx:1155-1157`, `:1627-1648`); active/expired badges (`:1675-1681`); `daysLeft` drives `active` (`sensor-plan.ts:321-327`); there is no renewal flow beyond re-subscribing |
| Never discloses hidden truth | partial | partial | no | Reads show value ± band, confidence and a "Withheld" note (`info-desk.tsx:1826-1936`); no truth field is rendered |
| Read receipt shows waived fee and shorter lag | no | no | no | The advice card labels the source's catalog price as "Source price" (`info-desk.tsx:1906-1910`) from `publishedAdviceTerms` (`observe.ts:181-200`, `:4189-4220`); the actually charged fee is dropped although `PriceSignal.costCents` records it (`market-advice.ts:84-85`) |
| Renewal decision with a before/after comparison | no | no | no | No renewal panel; the shelf simply sells again after expiry (`info-desk.tsx:1590-1613`) |
| A hint when advice is paid for repeatedly | no | no | no | Suggestions cover crops, herds, pests, weather, storage and hives (`suggestions.ts:100-269`); no information suggestion |
| Active strip with term, expiry, days left | partial | partial | no | Text rows with term, expiry, days left and lag reduction (`info-desk.tsx:1650-1684`); no term bar, so no visual countdown |
| Coverage matrix - sources by feed | no | no | no | Only the advisor catalog table and a subscription-based badge (`info-desk.tsx:1688-1787`) |
| Advice request with a source picker showing fee and lag | no | partial | no | `get_advice.source` is a text input with a hint (`action-fields.ts:749-755`); the source catalog exists (`info-desk.tsx:1688-1787`) but is not wired as options (`entity-options.ts:141-460` has no advice-source entry) |
| AI trace of feed choice and post-expiry cost | no | no | partial | Rounds group tool names and error codes (`decision-trace.ts:76-160`; `decision-trace-panel.tsx:165-247`); no fee or lag context |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The shelf sells feeds by machine id (`titleCase(plan.id)`, `info-desk.tsx:1567-1569`) rather than by name and promise; "Market news service", "Premium weather service", "Agronomy service" and "Farm advisory desk" (`info-subscriptions.ts:35-91`) are never shown.
- `lagReductionDays` is dropped by `subscriptionPlans` (`sensor-plan.ts:200-242`), so the shelf cannot say "1 day faster" even though the catalog and the active record both carry it (`info-subscriptions.ts:40`, `:55`).
- There is no coverage matrix. The "covered" badge on an advisor row reflects any active subscription (`info-desk.tsx:1741-1745`), not which feed covers which source, and the four feeds are not columns anywhere.
- No read shows the waiver. The advice card prints the catalog list fee as "Source price" (`info-desk.tsx:1906-1910`) because the projection publishes list terms (`observe.ts:181-200`) instead of the charged fee (`market-advice.ts:84-85`), so a $0 covered read still reads as if it cost the list price.
- The lag shown on a read is the source's list lag (`info-desk.tsx:1878-1886`), not the delivered lag after the subscription reduction.
- An uncovered source gets no "standard fee and lag apply" message; the player must infer it from a missing badge.
- The advice source is free text (`action-fields.ts:749-755`); a typo becomes an engine rejection instead of a disabled or explained option.
- Expiry is a 14-day banner with no before/after renewal comparison and no named renewal verb other than the shelf's Subscribe button (`info-desk.tsx:1645-1646`); the prompt's "renewal nudge" is only half built.
- The active row hides the prepaid cost and noise it paid for, although the record carries both (`info-state.ts:44-56`), so the player cannot judge whether the feed earned its price.
- There is no suggestion when the player keeps paying visit fees (`suggestions.ts:100-269`), and no plan-queue chain "buy feed -> request advice -> review".
- The expiry banner names feeds by raw id (`info-desk.tsx:1641-1642`) instead of their names.

## Proposed UX

- **Marketplace grid:** four subscription cards - name, one-line promise, price, "365 days", coverage chips and a "what it covers" expander, plus a worked example ("A market price read costs $24 today; with this feed it costs $0 and arrives 1 day sooner").
- **Coverage matrix:** sources down the side, the four feeds across the top, check marks only where a feed covers a source, so overlaps and gaps are visible at a glance.
- **Active subscriptions strip:** each feed with a term bar, its text equivalent ("expires day 210, 34 days left"), the prepaid price, a noise line and a Renew button when expired.
- **Advice read card:** source, topic, reported value with band, delivery date, coverage badge ("Covered by Market feed: fee waived, 1 day faster") or "Not covered: standard fee and lag", list price, covered discount, final fee and lag.
- **Read receipt:** after a request, list price, covered discount, final fee, lag and band - always printing all three fee lines, including $0.
- **Expiry banner:** "Your Weather feed expired on day 210. Covered weather reads now use the full fee and lag." with a Renew action and a before/after line for the coming year.
- **Advice request form:** a source picker from the published source list with each source's fee and lag, plus the coverage applied visibly.
- **Feed detail:** start day, expiry, days left, sources covered, what was paid, and the history of reads it improved.
- **Empty state:** "No information feeds. Advice reads pay per visit; a feed waives covered visit fees and shortens lag."
- **Primary flow:** pay for two advice reads -> a hint says a feed could cover them -> compare the matrix -> buy one -> receipt with term and expiry -> request a covered read -> receipt shows the waiver -> the strip counts down -> expiry banner -> renew or let it lapse.

## Data and server needs

- Publish `lagReductionDays` and the display name through `subscriptionPlans` (`sensor-plan.ts:200-242`) from the catalog (`info-subscriptions.ts:21-92`).
- Publish the actually charged fee and delivered lag on `adviceReads`, or both list and charged (`observe.ts:181-200`, `:4189-4220`); the engine already stores the charged fee (`market-advice.ts:84-85`).
- A per-source, per-feed coverage join for the matrix; `availableSubscriptions.coveredSourceIds` exists (`observe.ts:4167-4175`) and the source list exists (`:4179-4186`), but names and a stable mapping are missing.
- Wire `get_advice.source` to `adviceSources` as a picker (`action-fields.ts:749-755`; `observe.ts:4179-4186`) and show the fee and lag per option.
- Surface the active record's prepaid `costCents` and `noiseMultiplier` in the strip (`info-state.ts:44-56`).
- The renewal action is the existing `subscribe` after expiry (`info-economy.ts:501-512`); the UI needs a named Renew verb and the before/after comparison, not a new route.
- Type `DeskViews.information` (`protocol.ts:2438` is `unknown`) so the matrix and receipt are not built by re-sniffing.

## Accessibility

- Fees, lag days and bands are numbers with units and tabular figures; a zero fee prints as "$0", never as a blank.
- Coverage badges are text + icon + colour, and the matrix is a real table with row and column headers.
- The term bar has a text equivalent ("expires day 210, 34 days left"), and the expiry banner is `role="status"`.
- The purchase dialog traps focus, Escape closes it, focus returns to the card, and receipts are announced politely.
- At 360 px the coverage matrix reflows to stacked rows without horizontal overflow and every target is 44 px; Tab order is feed card -> confirm -> receipt.
- The shop and subscription panel are axe-clean for serious/critical violations, and the term bar's accessible name matches its visible text.
- Reduced motion disables countdown animations; the days left and expiry date remain.

## Player mental model and learnability

- **Prerequisites:** the student knows an advice read can cost money and take days to arrive.
- **Likely misconception:** a feed reveals market truth. It changes fee, lag and band only, which the teaching beat and every badge must state.
- **First success:** buy one feed and see a covered read cost $0 and arrive a day sooner on the receipt.
- **Teaching order:** compare coverage, buy, read one covered and one uncovered read, then expiry.
- **Safe practice:** the coverage matrix and the expiry date are shown before purchase, and the term strip tracks the remaining days.

## Usability risks

- **Buying a feed that is already active** - prevention: the active strip shows the term and the Subscribe button is disabled; recovery: the duplicate message names the active record and takes no second charge.
- **Expecting coverage on every source** - prevention: the coverage matrix with explicit marks; recovery: the uncovered message with the standard fee and lag.
- **Letting a feed expire unnoticed** - prevention: a renewal nudge plus the term bar; recovery: the expiry banner names the renewal action.
- **Reusing an expired term** - prevention: each term is tied to a year and an expiry day; recovery: renewal creates a new term with a before/after comparison.
- **An expired feed still shown as active** - prevention: the status flips on the expiry day with the banner; recovery: renew creates a new term, never extends the old one.
- **A missing fee line read as free** - prevention: the receipt always prints list price, discount and final fee, including $0; recovery: the coverage badge explains the waiver.

## Emotional experience and pacing

- **Before:** cost-conscious curiosity - "am I paying for the same information twice?"
- **During:** comparison, then a small purchase decision with a visible expiry date.
- **After:** satisfaction when the receipt shows the fee waived; patience at expiry.
- **Peak and ending:** the first waived-fee receipt is the peak; the expiry and renew decision is the ending. Remove the subscription-trap feeling.

## Juice and feedback moments

- **Feed purchased** (level 2, Guided): the term bar starts and coverage badges light up; reduced motion: instant; sound: soft register click, opt-in. Manual stays level 1.
- **Read receipt** (level 1): the fee line shows the waiver and the shorter lag; reduced motion: same; sound: none.
- **Feed expired** (level 1): the banner appears with the renewal action; reduced motion: same; sound: none. The AI cockpit stays level 0.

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
- [ ] A test names the expiry behaviour: on the expiry day the benefit stops, the banner offers renewal, and the old term cannot be reused.

## Core dependencies (out of scope)

- Source coverage, multipliers, lag reductions, fee waivers and expiry arithmetic are engine-owned; the UI displays what the catalog and state publish.
- Subscription catalog rows are content; the UI reads them.
- Advice truth and noise come from the advice system; the feed changes fidelity, not facts.
