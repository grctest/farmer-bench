# Prepaid information feeds - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The `subscribe` and `get_subscriptions` tools are available in Manual mode, but there is no Information marketplace, coverage matrix, active-subscription strip or expiry banner, so the year-long term is invisible.

## What the prompt asks for

- The four prepaid feeds as distinct products with id, price, 365-day term and exact covered sources.
- Benefit scoped precisely: covered fees waived, lag reduced and fidelity improved only for those sources; uncovered reads unchanged.
- One cash expense per purchase, a unique id and expiry day, with duplicate or stale purchases refused kindly.
- Expiry shown clearly with the renewal tool named.
- A feed never discloses hidden truth - only timeliness, cost and noise change.
- A second season starts clean; a prepaid term cannot be reused.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Information marketplace with four feed cards | no | partial | no | `ShopDialog` has no Information tab; `subscribe` is a generic tool in `PlayScreen` |
| Coverage matrix | no | partial | no | `get_subscriptions` prose in `InboxCard` |
| Active subscriptions strip with expiry | no | partial | no | Status only appears when `get_subscriptions` is run |
| Advice read with coverage badge | no | partial | no | Advice tools exist; no coverage badge in results |
| Read receipt (fee, discount, lag, band) | no | partial | no | Tool result text; no receipt card |
| Expiry banner and renewal | no | no | no | No expiry is projected or surfaced |
| AI trace of feed choice and post-expiry cost | no | no | partial | `AIScreen` logs / `RunDetail` transcript |

## Gaps

- Feeds cannot be discovered from the Shop; the player must know the `subscribe` tool name.
- Active terms, expiry days and covered sources are never on screen, so renewal is a surprise.
- Advice results do not say whether a feed waived the fee, shortened the lag or tightened the band.
- No task tells the player that an expired term cannot be reused.
- Subscription state is in the Records directory only as an opaque id.

## Proposed UX

- **Shop → Information tab:** four subscription cards - name, one-line promise, price, `365 days`, coverage chips and a `What it covers` expander.
- **Coverage matrix:** sources down the side, the four feeds across the top, checks where a feed covers a source, so overlaps are obvious.
- **Active subscriptions strip:** each feed with a term bar, expiry date, days left and `Renew`.
- **Advice read card:** source, topic, reported value, band, delivery date and a coverage badge ("Covered by Market feed: fee waived, 1 day faster").
- **Read receipt:** list price, covered discount, final fee, lag and band.
- **Expiry banner:** "Your Weather feed expired on day 210. Covered reads now use the full fee and lag." with a renewal button.
- **Primary flow:** repeated advice fees → compare the matrix → buy one feed → next read shows the badge and receipt → expiry banner → renew or not with a before/after comparison.

## Data and server needs

- Add a `subscriptions` projection to `TurnContext`: active feeds `[{subscriptionId, feedId, startedDay, expiryDay, daysLeft, coveredSources}]`, catalog rows and a combined multiplier (explicitly not per-source).
- Add an `adviceRead` projection per request: `{source, topic, band, feeCents, discountCents, lagDays, coveredBy}`.
- Project expiry into `deadlines` with the renewal `enablingTool`.
- Return structured `details` on purchase, duplicate and uncovered-source results.
- Keep source coverage, multipliers, lag reductions and fee waivers engine-side.

## Accessibility

- Fees, lag days and bands are numbers with units and tabular figures.
- Coverage badges are text + icon + colour.
- The term bar has a text equivalent ("expires day 210, 34 days left").
- The coverage matrix is a real table with headers.
- Dialogs trap focus; receipts are announced; reduced motion disables countdown animations.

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
