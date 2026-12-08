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
- Re-verified: `info-economy.ts:556-587` still returns `activeSubscriptions` only; the expired-id +
  `enablingTool:'subscribe'` block is still only at `info-advice.ts:407-430` (source-verified).
- Fix assessment: **Valid as written.** Reuse the `get_advice` block; only add `enablingTool` when
  the expired list is non-empty so the response shape stays stable.

## SUB-01 (Low, corrected) - Misleading waiver label

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/info-advice.ts:736`
  (`subscriptionWaiver: visitCostCents === 0`).
- Why it matters: sources with `costCents: 0` (farm_lender, extension_bulletin, neighbour_coffee
  and, corrected in this pass, equipment_dealer - `info-network.ts:106-114`) report
  `subscriptionWaiver: true` even when no subscription exists, so the label does not mean
  "a subscription waived this".
- Fix: compute `const waived = source.costCents > 0 && visitCostCents === 0;` and report that.
- Regression scenarios:
  - Positive: free source with no subscription -> `subscriptionWaiver: false`.
  - Negative: `market_analyst` with `market_news` -> `subscriptionWaiver: true`, cost 0.
- Re-verified: `info-advice.ts:734-736` unchanged; four zero-cost sources, not three
  (`info-network.ts:56-135`) (source-verified).
- Fix assessment: **Valid as written.** It covers all four zero-cost sources.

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
- Re-verified: `info-economy.ts:527-535` rewrites `subscriptions` from retained records on
  purchase; nothing else reads the array except the bounded-array invariant
  (`invariants-sensing-marketing-water.ts:582-589`) (source-verified).
- Fix assessment: **Valid as written.** Deriving the array from `subscriptionRecords` removes the
  second representation entirely and is the lower-risk option.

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
- Re-verified: `info-subscriptions.ts:138-143` is still a one-line delegation to
  `activeSubscriptions`; the single caller is `info-economy.ts:480` (source-verified).
- Fix assessment: **Valid as written.** Deleting the alias is preferable to keeping two names.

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
- Re-verified: `info-subscriptions.ts:158-169` unchanged; kind-scoped uses at
  `info-economy.ts:568-572` (labelled "not per-source" at `:572`) and `:952-954`; scouting at
  `info-subscriptions.ts:207-222` (source-verified).
- Fix assessment: **Needs improvement.** `scout_field_visit` carries only a focus, not a source id,
  so it cannot be routed through a source-scoped helper without extending its API; documenting the
  kind-scoped path in `lat.md/information-programs.md#Sensors and subscriptions` is the realistic
  half of the fix, and the strip-trial call site should be named explicitly.

## SUB-06 (Low, citation corrected) - Term off-by-one

- Severity: Low. Evidence class: source-verified.
- Location: `durationDays: 365` in `SUBSCRIPTION_CATALOG` (`src/farmbench/engine/info-subscriptions.ts:39, :52, :65, :78`), consumed at `src/farmbench/engine/info-subscriptions.ts:108`, and
  `src/farmbench/engine/info-state.ts:324-332` (inclusive expiry).
- Why it matters: a feed bought day 1 is still active on day 1 of the next year (366 inclusive
  days), a one-day over-grant.
- Fix: store `expires = addInfoDays(startedAt, durationDays - 1)` or make expiry exclusive.
- Regression scenarios:
  - Positive: day 366 after purchase -> inactive.
  - Negative: day 365 -> active.
- Re-verified: `addInfoDays` (`info-state.ts:307-316`) plus the `<=` comparison at `:328-331`
  yields 366 inclusive calendar days for a 365-day term (source-verified). The original line 108
  citation pointed at the consumer, not the literal 365.
- Fix assessment: **Valid as written.** `durationDays - 1` keeps the inclusive comparison and gives exactly 365 days; making expiry exclusive touches every benefit path and is riskier.

## SUB-07 - Default advisory fidelity branch

- Severity: Low. Evidence class: source-verified.
- Location: `src/farmbench/engine/info-subscriptions.ts:286`.
- Why it matters: any covered source whose kind is not one of the named branches silently receives `advisory` fidelity. Today farm_lender (`lender`) relies on this; a future feed could grant fidelity to an unrelated kind by accident.
- Fix: make the default branch return 1 and add explicit `lender` handling.
- Regression scenarios:
  - Positive: an unknown covered kind gets multiplier 1.
  - Negative: `advisory_desk` still lowers `equipment_dealer` fidelity.
- Re-verified: `info-subscriptions.ts:286` is the default `['advisory']` branch; `farm_lender`
  has kind `lender` (`info-network.ts:96-104`) and is covered by `advisory_desk`
  (`info-subscriptions.ts:80`) (source-verified).
- Fix assessment: **Valid as written.** Add the explicit `lender` branch in the same edit, or
  `farm_lender` loses its `advisory_desk` fidelity benefit.

## Enhancement pass summary

| Id | Disposition | Notes |
| --- | --- | --- |
| SUB-01 | Corrected | fourth zero-cost source `equipment_dealer` omitted; severity unchanged |
| SUB-02 | Confirmed | `get_subscriptions` still hides expired feeds |
| SUB-03 | Confirmed | id array still not pruned outside `subscribe` |
| SUB-04 | Confirmed | still a one-line alias |
| SUB-05 | Confirmed | kind-scoped path still live; fix needs improvement (scouting has no source id) |
| SUB-06 | Corrected | citation corrected (365 lives in the catalog rows, consumed at `:108`); arithmetic confirmed |
| SUB-07 | Confirmed | default advisory branch still present |

Totals: 5 confirmed, 2 corrected, 0 invalidated, 0 new. Severity mix unchanged: 1 Medium, 6 Low.
