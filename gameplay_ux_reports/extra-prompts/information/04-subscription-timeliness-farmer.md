# Subscription-timeliness farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/04-subscription-timeliness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported, with one critical correctness defect. The Info desk has a subscription shelf, an owned-plan list with an expiring warning, an advice inbox and an Evidence drawer, so the raw vocabulary of plans and reads exists. But the days-left math is year-blind and currently labels most active plans "expired", the plan cards never state lag, delivery rhythm, visit cost or source-level fidelity, and there is no delivery timeline, no before/after lag comparison, no deal preview, no plan picker, no cancel and no itemised cash line. A player can buy a plan and read an advice tip; they cannot tell whether the plan made the tip fresher, cheaper or tighter, which is the whole point of the prompt.

## What the prompt asks for

- Each plan card states its delivery rhythm, lag in days, visit cost and the fidelity it claims.
- Subscribing and each visit are real cash debits, shown before they happen.
- A delivered report shows its source, confidence, age and the day it was produced.
- Lag before and after subscribing is comparable, in days, not adjectives.
- A fresher, tighter reading is usable in a real work order or sale.
- Cancelling is a plain action with no hidden fee, showing the last delivery day.
- The shelf carries a delivery timeline, a reading receipt, an itemised cash line, late-delivery badges and an honest "unchanged" label.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plan offer with rhythm, lag, visit cost and fidelity claim | partial | partial | partial | `info-desk.tsx:1567-1590`; `sensor-plan.ts:200-242`; `observe.ts:4145-4152`; full catalog only in the tool result `info-economy.ts:603` |
| Fee and cash-after previewed before commitment | no | no | partial | `action-summary.ts:466-483`; `action-dialog.tsx:752-785`; dry run returns `costCents` only `info-economy.ts:569-578` |
| Owned plan with expiry and days left | partial | partial | yes | `sensor-plan.ts:305-342` (year-blind); engine-side `info-economy.ts:599-602` |
| Lag before and after subscribing, in days | partial | partial | partial | `info-desk.tsx:1670-1675`; `info-subscriptions.ts:194-208` |
| Delivery timeline (produced vs delivered) | no | no | no | `observe.ts:4205-4217`; `info-desk.tsx:1976-2001` |
| Reading receipt with source, confidence, age, produced day, lag | partial | partial | partial | `info-desk.tsx:1821-1935`, `2206-2340` |
| Paid reading labelled unchanged versus free | no | no | no | no comparison in `info-advice.ts` or the frontend |
| Late-delivery badge with promised and actual day | no | no | no | no promised/delivered pair is retained |
| Visit fee with waiver and a bounded count | no | partial | partial | `info-advice.ts:446-451`, `730-762`; no allowance field |
| Cancel with final charge and last delivery day | no | no | no | only `subscribe` and `get_subscriptions` exist `info-economy.ts:469`, `586-623` |
| Itemised subscription / visit cash line | no | partial | partial | `finance-desk.tsx:1432-1465`; tool receipt `outcome-banner.tsx:596-608` |
| Plans and sources picked by card, not id | partial | no | partial | `entity-options.ts:415-442`; `action-fields.ts:776-783` |
| Empty and unavailable states | partial | partial | partial | `info-desk.tsx:1552-1555`, `1621-1625` |
| 44 px targets, keyboard path, axe with the subscribe dialog | no | no | n/a | `button.tsx:23-26`; `a11y.e2e.ts:29-36` |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

Resolved since the last run: the earlier finding that there was no per-visit fee action no longer holds - `get_advice` is now a paid visit that charges `advisedVisitCostCents` (waived for covered sources), applies `advisedLagDays`, stages the signal and records the read (`info-advice.ts:446-451`, `539-544`, `628-680`, `730-762`; `info-subscriptions.ts:176-208`). The earlier note that a plan had no lag term is also superseded at the data layer: every catalog plan carries `lagReductionDays` (`info-subscriptions.ts:32-85`) and `get_subscriptions` publishes the whole catalog (`info-economy.ts:603`), even though the human shelf projection still withholds it (`observe.ts:4145-4152`). The advice read card has gained a partial receipt - made day, lag, source price, accuracy, bias, confidence, age - plus an Evidence drawer (`info-desk.tsx:1841-1935`, `2206-2340`). Everything else from the last report still stands - no delivery timeline, no cancel, no itemised cash line, no unchanged label; one old claim did not survive re-checking: `subscriptionId` does not offer owned records today, it offers no options at all (`entity-options.ts:415-442`, `466-479`; `action-fields.ts:96-130`).

- **[Critical] An active plan is rendered as expired, and Subscribe stays enabled for it.** `subscriptionStatus` computes `daysLeft = expiresDay - currentDay` from day-of-year only (`sensor-plan.ts:320-327`) even though an active subscription carries `expiresYearIndex` (`info-state.ts:44-57`) and the engine judges expiry on the full date (`info-state.ts:337-345`; `info-subscriptions.ts:127-140`). The Info desk passes only `context.session.day` (`info-desk.tsx:1147-1155`). A 365-day plan bought on day 100 expires on day 99 of the next year, so for most of the term `daysLeft` is negative: the owned row prints "day 99 · -21 days left" and the "expired" badge (`info-desk.tsx:1662-1682`), the warning says "market_news expired on day 99" (`1641-1643`), the plan card loses its "active" badge and re-enables Subscribe (`1559-1561`, `1591-1614`), and the engine then answers `ALREADY_ACTIVE` (`info-economy.ts:515-527`). The unit test only feeds records without a year (`sensor-plan.test.ts:135-163`, `188-212`), so it cannot catch this.

- **[High] A plan card does not state the offer the prompt is about: rhythm, lag, visit cost or source-level fidelity.** `SubscriptionPlan` carries only id, cost, noise, duration, covered sources and enabling tool (`sensor-plan.ts:200-207`); the card renders `titleCase(id)`, the price, the term, "Noise ×0.65 (lower is clearer)" and covered source ids (`info-desk.tsx:1567-1590`). The catalog has a name, description, setup hours and a per-plan `lagReductionDays` (`info-subscriptions.ts:32-85`) and the projection drops all of them (`observe.ts:4145-4152`). A player cannot see "1 day sooner" before buying, nor that a covered analyst visit becomes free - the only place that is stated is a generic empty-state sentence (`info-desk.tsx:1623-1624`). There is no before/after comparison and no free-read baseline; the owned row's "−1 day lag" chip (`1670-1675`) is after-only. The weather plan's actual benefit - detailed 80% forecast bands (`observe.ts:505`, `544-548`) - is nowhere on its card, and the catalog's own "Daily market letter" wording (`info-subscriptions.ts:43-44`) would over-promise a rhythm the engine does not deliver if it were projected naively.

- **[High] There is no delivery timeline and no subscription reading receipt; the delivery evidence the prompt needs is not kept.** The only "timeline" is "Reads in flight", which prints a raw pending id, a source id, a due day and a cost (`info-desk.tsx:1976-2001`). `PendingAdviceRequest` does keep `requestedAt` and `dueAt` (`market-advice.ts:101-121`), but the projection publishes only the due day (`observe.ts:4205-4217`); `AdviceRead` keeps `observedAt` and `expiresAt` but no delivered day (`info-state.ts:175-190`). So a delivered report can never be compared against its promised day, and there is no late badge. The Advice reads card is a partial receipt (`info-desk.tsx:1821-1935`) and the Evidence drawer adds accuracy/bias/cost/lag/made/age/expires (`2206-2340`), but neither names the delivered day, the amount actually paid, or "what you paid for this".

- **[High] Subscribe and Request advice show no deal before Review, and their receipt is raw.** `actionSummaryLines` has cases only for order-input, buy-livestock, buy-machine, sell, refuel and irrigate (`action-summary.ts:466-483`), so with an empty summary and a non-read-only action the whole "The deal" block is not rendered (`action-dialog.tsx:752-785`). Neither the plan fee, cash after, covered sources, lag reduction, owner hours nor the first covered day appears before the player presses Review. After Review the face-value preview is the generic outcome banner, which prints detail keys and `String(value)` (`outcome-banner.tsx:218-227`, `596-608`) - for subscribe that is `subscription [object Object]`, `costCents 24000`, `ownerHours 0.25`, `expiresAt [object Object]`. The receipt stage formats `costCents` as money through `settlement-preview.ts:37-50` and `120-127` but still has no first covered day, no lag and only a "Do another" button (`action-dialog.tsx:1043-1133`).

- **[High] The plan and the advisor source are typed ids, not pickers.** The shelf can pre-fill a plan (`info-desk.tsx:1591-1614`), but the dialog's `subscriptionId` field has no option list: `subscription` is not an entity word (`action-fields.ts:96-130`), entity options are keyed by record kind (`entity-options.ts:415-442`) and the only compound alias maps `subscriptionId` into `infoSubscriptionId`, not the reverse (`466-479`); there is no `dynamicOptions` branch for subscribe (`action-catalog.ts:1979-2049`, used at `2119`). Opened from quick actions, the field is free text. `get_advice`'s source is also free text with the hint "Advisor source id; leave blank for free farm guidance" (`action-fields.ts:776-783`), even though the desk lists every source with cost and lag (`info-desk.tsx:1729-1780`). `signalRef` only offers the single sales-desk signal (`entity-options.ts:212-220`), not the reads in the inbox.

- **[High] There is no way to cancel or manage a plan, and no final-charge receipt.** The registry has `subscribe` and `get_subscriptions` (`info-economy.ts:469`, `586-623`); no cancel/unsubscribe subscription tool exists anywhere in the registry. The owned row only says "Renew from the subscription shelf" (`info-desk.tsx:1646-1647`), so the prompt's "Cancel" entry, the last-delivery-day confirm and the "final charge" receipt have no surface. Expiry is silent: the plan simply stops being active (`info-subscriptions.ts:127-140`), with no end-of-term notice.

- **[High] Subscription and visit fees are real debits but not itemised anywhere in the balance sheet.** Subscribe posts `payCash(..., "Information subscription: <id>")` (`info-economy.ts:554-558`; `info-common.ts:55-81`), and a visit posts a `professional_fees` debit with the memo "Advice visit: <source>" (`info-advice.ts:628-647`). The Finance desk has cash and a NAV breakdown (`finance-desk.tsx:1432-1465`) but no subscription or visit rows; the only itemisation is the tool receipt after the fact (`outcome-banner.tsx:596-608`). The player sees cash fall and cannot tell which plan or visit caused it.

- **[High] No late badge, no promised-vs-actual day, and no "unchanged from the free read" label.** Since neither the promised nor the delivered day is retained (previous finding), a late delivery cannot be badged. And there is no comparison between a paid read and the free guidance: the free answer is a separate lines array (`info-advice.ts:389-434`) and the paid read is a stored `AdviceRead` (`info-state.ts:175-190`); no server or frontend string compares them (there is no "unchanged from the free read" or "same as the free read" string in the game code). A paid read whose value equals the free guidance is presented exactly like one that changed it.

- **[High] The reading's value has no unit, so the receipt does not say what the number is.** `AdviceSummary` (frontend) has no unit field (`info-desk.tsx:127-144`), the projection publishes no unit (`observe.ts:4184-4203`), and `AdviceRead` has no unit in the engine either (`info-state.ts:175-190`). The card shows `2.4 ± 0.3` and the Evidence drawer the same bare number (`info-desk.tsx:1871-1878`, `2232-2242`). A price in $/bu, a yield in bu/ac and a temperature in °C all look identical. This blocks using the reading in a sale or work order.

- **[Medium] Dates omit the year and use several formats, and the read's expiry badge repeats the day-only comparison.** Owned row: "day 210 · 10 days left" (`info-desk.tsx:1662-1668`); read card: "2d old", "Expires day 9" (`1855-1858`, `1880-1882`); details: "1 day behind the field" (`1900-1905`); owned chip: "−1 day lag" (`1670-1675`). The expiry badge compares `currentDay > row.expiresDay` (`1848-1853`), so the badge can be wrong in both directions when the expiry crosses a year. The prompt wants one day-count format with a year when it matters.

- **[Medium] Raw plan, source and report ids sit on player surfaces.** Owned row `font-mono` id (`info-desk.tsx:1656`), advice source in mono (`1835-1837`), reads-in-flight id (`1985`), Evidence subtitle `source · read id` (`2216-2220`), source catalog id and kind (`1738-1741`), plan card `titleCase(id)` (`1568-1570`). The prompt explicitly forbids plan/report ids on the shelf, timeline and receipt.

- **[Medium] The expiring banner is noisy and not tied to a published warning window.** The 14-day threshold is UI-only (`info-desk.tsx:1156-1158`), the banner prints raw ids and no year, fires for every negative `daysLeft` (i.e., for most of an active term - see the critical finding), says "Renew" although the shelf has no Renew control (`1646-1647`), and cannot be dismissed. It is a `role="status"`, which is the one accessible part.

- **[Medium] Touch targets are below 44 px and the subscribe dialog is not in the axe scan.** The shelf's Subscribe uses `size="sm"` (`info-desk.tsx:1592-1593`), which is 28 px; the shared button scale is 24/28/32/36 px (`button.tsx:23-26`). The axe suite scans the start screen, the farm screen and one generic action dialog (`a11y.e2e.ts:13-36`), not the subscribe or advice dialogs. 360 px overflow is not statically provable (`unverified static`).

- **[Medium] The subscription day math has no year-crossing test, and the subscribe dialog has no test.** `sensor-plan.test.ts:135-163` and `188-212` feed `expiresDay` without `expiresYearIndex`; `info-desk.test.ts:196-203` only asserts the shelf headings exist. A regression that mislabels every active plan passes the suite.

- **[Medium] Fidelity is shown without context, and the owned row hides what was bought.** "Noise ×0.65 (lower is clearer)" (`info-desk.tsx:1583-1590`) does not say it combines with sensors or which sources it applies to; `sourceNoiseMultipliers` from `get_subscriptions` (`info-economy.ts:609-619`) is never shown. The owned row shows term, expiry, lag reduction and status but not the price paid, the noise multiplier or the covered sources (`info-desk.tsx:1650-1684`).

- **[Medium] There is no honest unavailable state for a plan without a published lag.** Because lag is never rendered on any plan (`info-desk.tsx:1567-1590`), a plan with no lag data is indistinguishable from one with lag data. The prompt's "This plan does not publish a lag. Delivery is shown as a date only." has no equivalent; only the term has a "term not published" fallback (`1578-1581`).

- **[Medium] The shelf is buried and the empty states do not teach when plans appear.** It lives under Info → "Sources & plans" behind the default Inbox tab (`info-desk.tsx:1115`, `1224-1230`), there is no Records desk in the app, and the empty states say only "No subscription plans are published for this farm" / "No subscriptions on record..." (`1552-1555`, `1621-1625`). Nothing says when plans unlock or where to look.

- **[Low] "Lag" is never explained once.** The source catalog has a "Lag" column with values like "2 d" (`info-desk.tsx:1704-1726`, `1774-1778`) and the glossary has no lag term (`glossary.ts` contains no lag entry). The read card's "behind the field" is the closest explanation.

- **[Low] Subscribe can be submitted with no plan, and the unknown-id error is raw.** There is no curated `EXTRA_FIELDS` entry for subscribe (`action-fields.ts:315` onward), so the shared optional `subscriptionId` is not required by the form. An empty or typo id reaches the engine and returns `UNKNOWN_ID` with an `available` id array (`info-economy.ts:496-508`), which the outcome banner prints as raw values.

- **[Low] The receipt repeats the fee in two formats.** Tool receipt: "Cost $240.00" (`settlement-preview.ts:120-127`); the outcome banner below it: "Cost cents 24000" plus "[object Object]" rows (`outcome-banner.tsx:596-608`).

- **[Low] Renewal wording promises a control that does not exist.** "Renew from the subscription shelf" (`info-desk.tsx:1646-1647`) suggests a renewal action or next charge date; the engine has no auto-renew (`info-state.ts:44-57`), so the honest line is "prepaid, ends day X - subscribe again to renew".

## Proposed UX

- **Fix the clock first.** Make `subscriptionStatus` take `{ yearIndex, day }` and compute days left on the same 365-day basis as `infoNotExpired` (`info-state.ts:337-345`); use the same helper for the read-expiry badge (`info-desk.tsx:1848-1853`). Add a test with a 365-day term crossing a year boundary.
- **Plan card as an honest offer.** Catalog name; "Prepaid 365 days · ends day 99, year 1 · no auto-renew"; lag chip "Advice 1 day sooner for Market analyst"; visit line "$0 visits for Market analyst (normally $40.00)"; fidelity "Noise ×0.65 on covered reads and scouting"; setup "0.25 owner hours". Where the projection has no value: "lag not published - delivery shown as a date only".
- **Compare strip.** For one crop or topic, three columns - Free guidance, Your current plan (if any), This plan - each with visit price, lag days, fidelity and term. Use `adviceSources` (`observe.ts:4157-4166`) plus the plan's `coveredSourceIds`; show lag only when published.
- **Delivery timeline.** Under the shelf, one row per advice request/read: source name, requested day, promised day, delivered day (or "due day 12"), promised vs actual lag, cost or "covered", and a late badge. Text first; the drawn span is decoration. Needs `requestedAt` and a retained delivered day.
- **Reading receipt.** In the drawer: value with unit, source name, "estimate · medium confidence", age, made day, delivered day, lag promised/actual, "you paid $0 (covered)" or "$40.00", and "same as free guidance" when the values match.
- **Subscribe deal block.** Add a `subscribe` case to `actionSummaryLines`: "Plan $240.00 · Cash after $760.00 · Covers Market analyst · Visit $0 (was $40.00) · Lag −1 day · Setup 0.25 h · Prepaid to day 99, year 1 · No auto-renew". Publish `cashBeforeCents`/`cashAfterCents` from the tool so the receipt can show the span.
- **Visit deal block.** Add a `get_advice` case: "Visit $40.00 or $0 (covered) · Signal due day 12 (2 days) · Cash after ...". When cash is short, keep the dialog open with the shortfall line.
- **Pickers over ids.** `dynamicOptions` for subscribe from `availableSubscriptions` ("Market news - $240.00 - 1 day sooner - covers Market analyst"); for `get_advice.source` from `adviceSources` ("Market analyst - $40.00 - 2-day lag - covered"). Keep the text input as a fallback with an explicit "type an id" hint.
- **Receipt stage.** A subscription receipt card (plan, fee charged, covers, lag, ends) and a visit receipt (source, fee charged or waived, due day, "Read the report" opening the read). Replace the raw `[object Object]` rows with a `subscribe` / `get_advice` branch or hide narrated keys.
- **Manage.** Until the engine has cancel: the owned row says "Prepaid - ends day 99, year 1. No auto-renew; subscribe again to renew." When cancel exists: a Manage button with a confirm naming the last covered day and any remaining charge, then a receipt with the final charge.
- **Cash line.** A "Paid for information" panel in Finance: day, plan/source, fee, waived amount, cash after - read from the ledger memos `Information subscription: <id>` and `Advice visit: <source>` (`info-common.ts:62`; `info-advice.ts:634`).
- **Expiring banner.** Show only for 0-14 days left, use the plan name and the full date, link to the plan card, and let it be dismissed. Expired plans get an "ended" row instead of a warning.
- **Empty states.** "No plans are published yet. They appear on this shelf when the first market day opens." and "This plan does not publish a lag - delivery is shown as a date only."

## Data and server needs

- `availableSubscriptions`: add `name`, `description`, `lagReductionDays` and `setupOwnerHours` (all already in `SUBSCRIPTION_CATALOG`, `info-subscriptions.ts:32-85`) to the projection (`observe.ts:4145-4152`). Display data only; no mechanics change.
- `adviceReads`: add `unit` and, when known, `deliveredAt` / `promisedAt` (`observe.ts:4184-4203`; `info-state.ts:175-190`).
- `pendingAdvice`: add `requestedAt`, `promisedLagDays` and `waivedCents` (`observe.ts:4205-4217`; `market-advice.ts:101-121`).
- Keep a delivered record with `requestedAt` and `deliveredAt` so a late badge is provable rather than computed in the UI.
- Subscribe result: add `cashBeforeCents` / `cashAfterCents`, `lagReductionDays` and a readable first/last covered day (`info-economy.ts:569-578`).
- Finance: expose ledger cash/expense lines by memo, or a small "information spend" projection, so the Finance desk can itemise without reading the journal.
- No new Elysia route is needed if the desks projection grows; `context.desks.information` and `context.finance` already reach the UI.

## Accessibility

- The lag span is text first ("produced day 10, delivered day 12, 2 days late"), with the drawn span as `aria-hidden` decoration.
- Plan status uses a word plus an icon ("active", "ended"), never colour alone - the current Badge text is already good.
- Money is tabular with a currency unit; dates use one day-count format, with the year whenever the term can cross a calendar year.
- Reduced motion: timeline rows appear in place, no slide; the "covered" stamp is static.
- Keyboard path: shelf → plan card → Subscribe or Visit → Review → confirm, with focus returning to the plan card. Timeline rows open the receipt and restore focus to the row. Escape closes with the existing discard prompt (`action-dialog.tsx:262-271`).
- At 360 px the timeline collapses to stacked rows (produced, delivered, lag) with no horizontal overflow; Subscribe, Visit and Manage are at least 44 px (currently 28 px, `button.tsx:25`).
- Add the subscribe and advice dialogs to the axe suite (`a11y.e2e.ts:29-36` currently scans one generic dialog).
- Explain "lag" once in the glossary as "how many days between the field and your desk".

## Player mental model and learnability

- **Prerequisites:** the student knows a report can look new and be old, and that a subscription costs cash and owner hours.
- **Likely misconception:** "A subscription is a newspaper that arrives on a rhythm" and "a prettier report is fresher". The engine has no recurring delivery: a plan is a prepaid discount on visits plus less noise and shorter lag (`info-subscriptions.ts:26-31`, `176-208`). The receipt must say what actually changed.
- **First success:** the first covered visit shows "$40.00 → $0" and the lag chip on the read that follows.
- **Teaching order:** what it covers → what it costs (fee and hours) → what changes (visit price, lag, noise) → when the next read can be requested → how to use it → when it ends.
- **Safe practice:** there is no practice mode for spending; a sandbox run is the only safe rehearsal, and the current days-left bug makes "try it and cancel" unsafe (no cancel exists either).

## Usability risks

- **A new timestamp is mistaken for fresh data** - prevention: the receipt shows made day, delivered day and promised vs actual lag; recovery: the timeline row exposes the gap.
- **The visit fee is invisible until the cash balance drops** - prevention: the deal block before Review; recovery: the cash line itemises each charge.
- **A plan is kept because cancelling feels risky** - prevention: the managed row states the end date and that there is no auto-renew; recovery: re-subscribe in one click (today there is no cancel at all).
- **Trust risk: "medium confidence" and "Noise ×0.65" look like guarantees** - prevention: label the band an estimate, pair it with age and source accuracy; recovery: the settlement check (`info-desk.tsx:1936-1969`).
- **Subscribe fails with no visible reason** - prevention: keep the plan listed with the shortfall and cash after; recovery: suggest the cheaper plan. Today `ALREADY_ACTIVE` appears only after the click, because of the days-left bug.
- **A missing lag is read as instant delivery** - prevention: "lag not published - delivery shown as a date only", never 0 days; recovery: the promised-vs-actual row.

## Emotional experience and pacing

- **Before:** the practical hope of buying an edge.
- **During:** the small ritual of comparing the card, reading the deal and reading the receipt.
- **After:** quiet vindication or a clear reason not to renew.
- **Peak and ending:** the peak is the first read where the visit line says $0 and the lag chip is one day shorter; the ending is a season strip the player can read, with the spend total. Remove the feeling of being nickel-and-dimed by invisible fees - today the fees are real but invisible until the balance moves.

## Juice and feedback moments

- **First covered read** (level 2): the visit price flips from "$40.00" to "$0 - covered by Market news" with a small stamped "covered" mark on the plan crest; reduced motion: the new line just appears; sound: a paper stamp, opt-in.
- **On-time delivery** (level 1): the timeline row gets a tick and "arrived day 12, promised day 12"; reduced motion: same; sound: none.
- **Plan ended cleanly** (level 1): the card folds to "ended day 99 - no auto-renew" with the final charge; reduced motion: static; sound: none.

## Open questions

- Is a subscription a prepaid modifier or a report-delivery service? The UI should not promise a rhythm the engine does not have.
- Should lag be shown per plan, per source, or only as a before/after delta on the receipt?
- What unit should an advice value carry when one topic spans $/bu, °C and bu/ac?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - unmet: the subscribe dialog is the shared arg form with a free-text subscriptionId and the read card prints `market_analyst` in mono (`action-fields.ts:776-783`; `info-desk.tsx:1835-1837`).
- [x] Every expensive or irreversible action has a preview and a confirmation. - met, though raw: the wizard has a Review dry run and a confirm step (`action-dialog.tsx:471-489`, `506-560`); the fee itself is not in the pre-Review deal (`752-785`).
- [x] The result is visible in the journal/inbox and can be inspected. - met: advice reads render in the inbox with an Evidence drawer (`info-desk.tsx:1821-1974`, `2206-2340`).
- [x] Every delivered reading shows its source, confidence, age and lag. - met for the four named fields when published (`info-desk.tsx:1841-1858`, `1900-1905`); no delivered day and no unit.
- [ ] The subscription and visit fees appear as real cash debits in the balance sheet. - unmet: the charges post to `professional_fees`/cash (`info-common.ts:55-81`) but the Finance desk has no subscription or visit rows (`finance-desk.tsx:1432-1465`).
- [ ] A subscribed reading that does not change the value is labelled as unchanged, not dressed up. - unmet: no paid-vs-free comparison exists.
- [ ] Cancelling a plan is a plain action with the final charge visible. - unmet: no cancel tool and no final-charge receipt.
- [ ] No plan id, report id or raw tool name appears on the shelf, timeline or receipt; plans are picked by card. - unmet: the owned row and receipt print ids and the plan field is free text.
- [ ] The visit count is bounded and defaulted, the fee is display-only with a currency unit, and the deal (fee, cash after, first delivery) is shown before commitment. - unmet: there is no visit count or allowance and no deal block before Review; the fee is display-only with a currency unit when shown (`settlement-preview.ts:120-127`).
- [ ] A late delivery is badged with the promised and actual day, and the fee is still shown as charged. - unmet: no promised or delivered day is retained.
- [ ] A plan with no published lag shows an honest date-only state instead of "0 days". - unmet: plan cards render no lag at all, so there is no date-only state.
- [ ] At 360 px the timeline and dialogs have no horizontal overflow, targets are 44 px, and axe is clean with the subscribe dialog open. - unmet: Subscribe is 28 px (`button.tsx:25`; `info-desk.tsx:1592-1593`) and the subscribe dialog is not axe-scanned (`a11y.e2e.ts:29-36`); 360 px is `unverified static`.

## Core dependencies (out of scope)

- A real delivery rhythm, per-delivery records (produced/delivered/promised), late badges, auto-renew with a next charge date, cancel/refund, a per-plan visit allowance and per-plan visit pricing are engine capabilities. `ActiveSubscription` has none of them (`info-state.ts:44-57`); the engine only discounts visits, reduces lag/noise and expires (`info-subscriptions.ts:26-31`, `127-208`).
- The unit of an advice value is engine-owned: `AdviceRead` has no unit (`info-state.ts:175-190`).
- Whether a fresher reading can move a sale or work order is the engine's decision path (`advisedLagDays`, `adviceSaleDecision`); the UI reports the outcome (`info-advice.ts:303-343`, `539-544`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
