# Findings and fixes - prepaid information subscriptions

Ranked Critical / High / Medium / Low. No Critical or High finding: all four feeds are catalogued,
purchasable once per term, source-bound for fee waiver/lag/fidelity, and expire on every benefit
path.

| Id | Severity | Title |
| --- | --- | --- |
| SUB-02 | Medium | `get_subscriptions` hides expired feeds and offers no renewal/enabling tool |
| SUB-01 | Low | `subscriptionWaiver` is true for free sources even without a subscription |
| SUB-03 | Low | `subscriptions` id array retains expired ids until the next purchase; no Night prune |
| SUB-04 | Low | `pruneExpiredSubscriptions` is a redundant alias of `activeSubscriptions` |
| SUB-05 | Low | Kind-scoped `subscriptionNoiseMultiplier` still drives the headline, scouting and strip trials |
| SUB-06 | Low | 365-day term with inclusive expiry yields 366 calendar days of benefit |
| SUB-07 | Low | `adviceSubscriptionMultiplier` default branch grants `advisory` fidelity to any covered fall-through kind |

---

## SUB-02 - Expired feeds are not observable from the status tool

- Severity: Medium. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:556-587` (`get_subscriptions` returns
  `activeSubscriptions` only), versus `src/farmbench/tools/registry/info-advice.ts:407-430`
  (the only place that reports expired ids + `enablingTool: 'subscribe'`).
- Why it matters: an agent checking `get_subscriptions` after a term ends sees no feed and no
  hint that it expired or how to renew; it must guess to call `get_advice` with no source. That
  is material agent friction for a prepaid entity whose whole loop is buy -> use -> renew.
- Fix: in `get_subscriptions`, also return `expired: (info.subscriptionRecords ?? []).filter(r => !infoNotExpired(r, current))`,
  `renewable: SUBSCRIPTION_CATALOG` ids that are expired, and `enablingTool: 'subscribe'`
  when any is expired (reuse the block already in `get_advice`).
- Regression scenarios:
  - Positive: buy `market_news`, advance 366 days, call `get_subscriptions` -> expired list
    contains `market_news` and `enablingTool` is `subscribe`.
  - Negative: with an active `market_news`, the expired list is empty.

## SUB-01 - Misleading waiver label

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-advice.ts:736`
  (`subscriptionWaiver: visitCostCents === 0`).
- Why it matters: sources with `costCents: 0` (farm_lender, extension_bulletin, neighbour_coffee)
  report `subscriptionWaiver: true` even when no subscription exists, so the label does not mean
  "a subscription waived this".
- Fix: compute `const waived = source.costCents > 0 && visitCostCents === 0;` and report that.
- Regression scenarios:
  - Positive: free source with no subscription -> `subscriptionWaiver: false`.
  - Negative: `market_analyst` with `market_news` -> `subscriptionWaiver: true`, cost 0.

## SUB-03 - Id array not pruned

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-economy.ts:480, :527-535`;
  `src/farmbench/engine/info-subscriptions.ts:138-143`.
- Why it matters: `infoNetwork.subscriptions` keeps expired ids until the next `subscribe`.
  Nothing grants benefit from that array (all benefits read `subscriptionRecords`), so this is
  cosmetic/invariant drift only.
- Fix: prune `subscriptions` in the same Night/read path that prunes records, or drop the array
  and derive it from `subscriptionRecords`.
- Regression scenarios:
  - Positive: after 366 days `subscriptions` no longer contains the expired id.
  - Negative: an active id remains.

## SUB-04 - Redundant prune alias

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/engine/info-subscriptions.ts:138-143` (returns `activeSubscriptions`).
- Why it matters: the "explicit exported reader" adds no unique behaviour and one caller
  (info-economy.ts:480); it invites future divergence.
- Fix: delete it and call `activeSubscriptions`, or make it the only implementation that
  `activeSubscriptions` delegates to.
- Regression scenarios:
  - Positive: both functions return identical arrays for an expired record.
  - Negative: an active record is retained by both.

## SUB-05 - Kind-scoped noise path still live

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/engine/info-subscriptions.ts:158-169` (`subscriptionNoiseMultiplier`),
  used at info-economy.ts:568-572, :952-954, and via :207-222.
- Why it matters: the prompt describes source-bound benefit, but the headline multiplier,
  scouting and strip trials use kind-scoped products. The tool labels the headline "not
  per-source" (info-economy.ts:572), so it is disclosed, not hidden.
- Fix: route scouting and strip trials through the focus/source-scoped helpers, or document the
  kind-scoped paths in `lat.md/information-programs.md#Sensors and subscriptions`.
- Regression scenarios:
  - Positive: a `weather_premium` feed does not change a `market` scouting focus.
  - Negative: an `agronomy_service` feed still lowers the `nutrient` focus multiplier.

## SUB-06 - Term off-by-one

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/engine/info-subscriptions.ts:108` (365 days) and
  `src/farmbench/engine/info-state.ts:324-332` (inclusive expiry).
- Why it matters: a feed bought day 1 is still active on day 1 of the next year (366 inclusive
  days), a one-day over-grant.
- Fix: store `expires = addInfoDays(startedAt, durationDays - 1)` or make expiry exclusive.
- Regression scenarios:
  - Positive: day 366 after purchase -> inactive.
  - Negative: day 365 -> active.

## SUB-07 - Default advisory fidelity branch

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/engine/info-subscriptions.ts:286`.
- Why it matters: any covered source whose kind is not one of the named branches silently receives `advisory` fidelity. Today farm_lender (`lender`) relies on this; a future feed could grant fidelity to an unrelated kind by accident.
- Fix: make the default branch return 1 and add explicit `lender` handling.
- Regression scenarios:
  - Positive: an unknown covered kind gets multiplier 1.
  - Negative: `advisory_desk` still lowers `equipment_dealer` fidelity.
