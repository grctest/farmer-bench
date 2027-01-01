# Findings and fixes — market analyst

Re-derived from current source on 2026-12-28. Evidence class `source-verified`
only; no runtime probe was executed. IDs `MA-01` → `F5`, `F4` etc. below; the
prompt's "Remaining caveat MA-01" is now narrowed because basis and HTA advice
**do** reach settlement in current source (see 02-what-it-does.md).

## Summary

| ID | Severity | Finding | Primary owner |
|---|---|---|---|
| F5 | High | `options` advice is a synthetic spot+fee number, mislabelled as cents/bu, with no consumer | `engine/market-advice.ts#adviceTopicTruth` |
| F4 | Medium | `supply_shock`, `buyer_reputation`, `yield` are advisory-only (no settlement consumer) | `engine/market-advice.ts` |
| F2 | Medium | Basis signal settlement applies `value * accuracy`, shrinking a positive basis by 40 % | `engine/market-advice.ts#adviceContractDecision` |
| F3 | Medium | A paid pending request and its dedupe key can be silently evicted at the 24-entry cap | `tools/registry/info-advice.ts`, `engine/market-advice.ts` |
| F1 | Medium | Published `decisionUsableAt` day is not usable until the following morning | `engine/finance-system.ts`, `engine/market-advice.ts#advanceAdviceNight` |
| F6 | Medium | Per-read fee (50,000 ¢) is strictly dominated by the 24,000 ¢ `market_news` subscription | `engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG`, `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` |
| F7 | Low | `adviceReadId` with a fresh read is silently ignored; unknown id is not rejected | `tools/registry/info-advice.ts` (`staleRead`) |
| F8 | Low | `get_advice` input schema declares every property as `{}` (no types) | `tools/registry/info-advice.ts` inputSchema |

---

## F5 (High) — Options advice is not an option valuation and has no consumer

**Evidence.** `src/farmbench/engine/market-advice.ts#adviceTopicTruth` returns
`round((price + minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu()) * 100) / 100`
for `topic === 'options'`. This is spot plus the *minimum-price contract* fee
band, not an option premium (`src/farmbench/engine/options.ts#quoteOptionPremiumCents`
is the real authority and is never called). No tool consumes a delivered
`options` signal; `get_advice` marks it `advisoryOnly: true`.

**Impact.** Advertised guidance ("options") is materially misleading: an agent
reads a number labelled `cents/bu` that cannot be used, and that is not a real
option quote.

**Fix.** Either (a) compute a real quote from `quoteOptionPremiumCents` with a
defined strike/expiry, and add an `adviceOptionsDecision` consumer to the
option tools, or (b) drop `options` from `ADVICE_TOPICS`, from
`ADVICE_TOPIC_CLASS`, from the tool description's supported topic list, and
return `INVALID_TOPIC` with the supported list. In both cases, update
`lat.md/information-programs.md`.

**Regression scenarios.**
- Positive: `get_advice({source:'market_analyst', topic:'options'})` either
  returns a value equal to a published option quote for the same strike/expiry
  or returns `INVALID_TOPIC`; a subsequent option tool accepts the returned
  `signalRef` only if the consumer is implemented.
- Negative: no path settles an option using a `cents/bu` value composed of
  `minimumPricePremium + minimumPriceServiceFee`; the previous synthetic sum
  cannot be observed in options settlement.

---

## F4 (Medium) — Supply-shock, buyer-reputation and yield advice are advisory-only

**Evidence.** `adviceTopicTruth` derives a value for `supply_shock`
(`price * shock.priceMultiplier`), `buyer_reputation` (`reputationReport`
score) and `yield` (Σ `cumulativeQuality × acres`), but no file in `src/`
consumes those signal topics. `supplyShop`/`supplyShocks` settlement uses
`state.supplyShocks`, not the signal. `buyer_reputation` is read-only by
design and `yield` is informational.

**Impact.** An agent can pay 50,000 ¢ for a topic that cannot change any
decision. The read is disclosed `advisoryOnly: true`, which mitigates but does
not remove the "advertised capability dead" problem.

**Fix.** For `supply_shock`: return the shock-adjusted `marketPrice` as a
`price` read (or add a supply-shock consumer to `sell_spot`). For
`buyer_reputation`: either document it in the tool description as "informational
only; use `get_market_standing` to act" or add a `standingBand`-based
`recommendedChannel` consumer. For `yield`: remove from the paid topic list or
gate the price on an actionable topic.

**Regression scenarios.**
- Positive: `get_advice({source:'market_analyst', topic:'supply_shock'})`
  either changes a marketing decision through a named consumer or is rejected
  as not supported.
- Negative: buying a topic with no consumer cannot silently charge 50,000 ¢ and
  return `decisionUsable: false` without a `supported`/`advisoryOnly` flag.

---

## F2 (Medium) — Basis advice is multiplied by accuracy before settlement

**Evidence.** `src/farmbench/engine/market-advice.ts#adviceContractDecision`
computes

```
appliedValue = round(max(-FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu,
                         min(FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu,
                             value)) * accuracy)
```

For `market_analyst`, `accuracy = 0.6`. `adviceTopicTruth('basis')` is always
positive (`price * 0.02 + basisLockFeeCentsPerBu`), so a signal-derived basis
contract settles at 60 % of the analyst's reported basis — 40 % lower than the
published observation, and lower than the engine truth. The shrink is not
disclosed in the contract response (`basisSignalAppliedValue` is echoed but
not the reason).

**Impact.** A real settlement term is silently distorted; an agent comparing
"advice basis" to engine truth is misled, and the `sell_spot` path has no such
accuracy shrink (only `capBps`), so the two consumers are inconsistent.

**Fix.** Apply accuracy only to the observation's noise (already done in
`adviceObservation`); in `adviceContractDecision` clamp the value to the
published band and do not multiply by `accuracy`. Remove the `* accuracy`
term (and the same in the HTA branch if an accuracy scale is intended to be a
confidence discount, publish it explicitly and document it).

**Regression scenarios.**
- Positive: for a basis signal with `observation.value = V` inside the band,
  `basisSignalAppliedValue === round(V)` (within integer rounding), independent
  of `accuracy`.
- Negative: an accuracy of 0.6 does not reduce a positive engine basis below
  the engine truth; the settlement `deliverySpot + basisCentsPerUnit` uses the
  clamped reported value.

---

## F3 (Medium) — Paid request and dedupe key can be evicted at the 24-entry cap

**Evidence.** `src/farmbench/tools/registry/info-advice.ts` writes:

```
adviceRequestKeys: [...(info.adviceRequestKeys ?? []), requestKey].slice(-MAX_PENDING_ADVICE),
pendingAdviceRequests: [...(info.pendingAdviceRequests ?? []), ...].slice(-MAX_PENDING_ADVICE),
```

with `MAX_PENDING_ADVICE = 24`. If 24 requests are already pending (or 24
keys already recorded in the same day), the oldest is dropped.

**Impact.**
1. The fee for the evicted pending request was already posted (50,000 ¢) and
   the report is never delivered — a charge-then-drop path.
2. A same-day duplicate for an evicted key no longer matches
   `adviceRequestKeys` and can be charged again.

**Fix.** Gate new requests on capacity instead of evicting paid work:

- In `info-advice.ts`, before the ledger posting, if
  `(info.pendingAdviceRequests ?? []).length >= MAX_PENDING_ADVICE` or
  `(info.adviceRequestKeys ?? []).length >= MAX_PENDING_ADVICE`, return
  `CAPACITY_EXCEEDED` with the pending count and the next due date.
- Alternatively, resolve/settle the oldest pending request before eviction so
  a paid read is never lost, and keep same-day keys in a separate
  day-scoped set that is cleared at midnight rather than sliced.

**Regression scenarios.**
- Positive: after 24 pending requests, the 25th returns `CAPACITY_EXCEEDED`
  with no ledger posting and no eviction of an earlier pending request.
- Negative: a paid request is never absent from `pendingAdviceRequests` until
  it has been delivered or expired; a repeat of a same-day key always returns
  `DUPLICATE_ADVICE_REQUEST` until the day rolls over.

---

## F1 (Medium) — `decisionUsableAt` is one day earlier than actual availability

**Evidence.** `get_advice` publishes `decisionUsableAt: staged.dueAt` where
`dueAt = addInfoDays(current, lagDays)`. `advanceAdviceNight` is called from
the `finance` Night tick in `src/farmbench/engine/finance-system.ts`, and
`runTick` passes the *completed* clock (`state.clock` before
`advancePhase`). When the clock is night on day `d` and the tick advances to
morning `d+1`, the Night system runs with `completedClock.day = d`. A request
made on day 1 with `dueAt = day 2` is therefore resolved at the end of day 2
and only appears in `deliveredSignals` at the start of **day 3**.

**Impact.** An agent that follows the published `decisionUsableAt` (day 2)
calling `get_advice({signalRef})` or `sell_spot({signalRef})` gets
`UNKNOWN_ID`; the effective lag is 2 days, not the published 1.

**Fix.** Either (a) publish `decisionUsableAt = addInfoDays(dueAt, 1)` and
document the night-boundary semantics, or (b) resolve pending requests earlier
(e.g. move `advanceAdviceNight` into a Morning tick or call it at the
`evening` → `night` transition using the new clock) so a `dueAt` of day `d+1`
is present at the start of day `d+1`.

**Regression scenarios.**
- Positive: a request made on day 1 returns `decisionUsableAt.day`, and a
  `get_advice({signalRef})` call on the morning of that day returns `OK` with a
  fresh observation.
- Negative: before the published `decisionUsableAt`, the same call returns
  `UNKNOWN_ID` (not `STALE_ADVICE`), and the signal does not appear in
  `get_observation` early.

---

## F6 (Medium) — The 50,000 ¢ per-read fee is dominated by the 24,000 ¢ subscription

**Evidence.** `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`
sets `market_analyst.costCents = 50_000`.
`src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG`'s
`market_news` offer costs `24_000` ¢ for 365 days, has
`coveredSourceIds: ['market_analyst']`, `lagReductionDays: 1` and
`noiseMultiplier: 0.65`. `advisedVisitCostCents` waives the full fee for the
term and `advisedLagDays` removes the lag.

**Impact.** A rational agent never buys a single 50,000 ¢ read: the 24,000 ¢
subscription costs less than half, waives every read for a year, removes the
lag and improves the error band. The advertised per-read price is economically
meaningless, and the analyst's fee is never actually paid in an optimal
policy.

**Fix.** Rebalance the catalog: either raise the subscription cost above the
per-read fee, or make the subscription waive only a fraction
(`advisedVisitCostCents` could return `costCents - coveredDiscount`) and keep
the per-read price below the subscription cost. Reflect the chosen model in
`lat.md/information-programs.md` and the `Lat` calibration bands.

**Regression scenarios.**
- Positive: for every active subscription, `advisedVisitCostCents` with the
  waiver is not strictly cheaper than the same number of single reads the
  agent is expected to make without the subscription (economic dominance
  check).
- Negative: `get_advice` reports `publishedCostCents: 50_000` for the analyst
  and the `market_news` offer is visibly cheaper only when the description
  says the fee is an annual-bundle price.

---

## F7 (Low) — `adviceReadId` on a fresh/unknown read is silently ignored

**Evidence.** `src/farmbench/tools/registry/info-advice.ts` calls
`staleRead(info, readRef, current)` which returns the read only when it is
**expired**; a fresh known read returns `undefined`, and an unknown id also
returns `undefined`. The handler then continues to the purchase branch (with
`sourceId === ''` returning the free guidance). So
`get_advice({adviceReadId: <fresh id>})` is not a read of that record and
`get_advice({adviceReadId: 'nope'})` is not an `UNKNOWN_ID`.

**Impact.** The tool description ("Pass ... adviceReadId to check a retained
read for staleness") is misleading; an agent asking for a fresh read gets the
free guidance report instead.

**Fix.** In `staleRead`, distinguish lookup miss from freshness: return
`{kind: 'missing'}` → `UNKNOWN_ID`, `{kind: 'expired'}` → `STALE_ADVICE`, and
`{kind: 'fresh'}` → return the retained read without mutating state. Add the
`adviceReadStatus` field to the response.

**Regression scenarios.**
- Positive: `get_advice({adviceReadId: freshId})` returns `OK` with the
  retained `id/value/errorBand/expiresAt` and does not charge or record a new
  read.
- Negative: `get_advice({adviceReadId: expiredId})` returns `STALE_ADVICE`;
  `get_advice({adviceReadId: 'missing'})` returns `UNKNOWN_ID`.

---

## F8 (Low) — `get_advice` schema has no property types

**Evidence.** The hand-written `inputSchema` in
`src/farmbench/tools/registry/info-advice.ts` declares every property as
`{}`. A non-string `source` (e.g. `123`) passes schema validation and is
coerced to `''` by `stringArgAny`, which silently takes the free-guidance
branch rather than returning a validation error or `UNKNOWN_ID`.

**Impact.** Minor agent friction; malformed calls return the wrong branch
instead of a clear validation error.

**Fix.** Type the properties (`source`, `sourceId`, `source_id`, `topic`,
`signalRef`, `adviceReadId`, `read_id`, `crop_id`: `{ type: 'string' }`;
`yearIndex`, `fromDay`, `toDay`: `{ type: 'number' }`) and add `required`
alternatives through `withRequiredArgs` only if a topic must be named.

**Regression scenarios.**
- Positive: `get_advice({source: 123})` returns `VALIDATION_ERROR` listing the
  offending path.
- Negative: a valid string call is unaffected and returns the same
  `adviceSources`/`costCents` payload as today.


---

## Implementation status (post-remediation, 2026-12-31)

Every finding below is **Implemented and verified** with a targeted unit test
run against the current tree. No finding is blocked. The original audit
evidence above is preserved unchanged; this section records the remediation.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | Medium | Implemented and verified | No source change required — current `finance-system.ts` passes the post-advance clock to `advanceAdviceNight`, so `decisionUsableAt === dueAt` is the first readable day. Regression added in `tests/unit/entity-readiness/contractors-market-analyst.test.ts` (`F1 positive`). | Test runs `runTick` finance Night for day 1 and reads the signal on day 2; `decisionUsableAt = {0,2}` and `get_advice({signalRef})` returns `OK`. |
| F2 | Medium | Implemented and verified | `src/farmbench/engine/market-advice.ts#adviceContractDecision` — removed the `* accuracy` shrink on the basis branch; settles the clamped published value. `tests/market-advice-settlement.test.ts` expectation updated from 30 to 50 to match the new contract. | `F2 positive` regression + `market-advice-settlement.test.ts` basis bridge test. |
| F3 | Medium | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts` — added a pre-ledger `CAPACITY_EXCEEDED` gate on pending/weather-pending caps (no eviction or charge); dedupe keys made day-scoped so same-day duplicates still block without a permanent season-long cap. | `F3 positive` regression: 24 pending requests accepted, 25th returns `CAPACITY_EXCEEDED`, no ledger posting, pending still 24; dedupe key list stays day-scoped (length 1). |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/market-advice.ts` — added `ADVISORY_ONLY_ADVICE_TOPICS` (`yield`, `buyer_reputation`) and `isPriceDecisionAdviceTopic` (`price`, `supply_shock`); `sell_spot` in `markets-tool-sell-spot.ts` now treats `supply_shock` as a price-decision consumer inside the same capBps band; advisory-only topics charge no cash (owner time still accrues) and are documented informational-only (`buyer_reputation` → use `get_market_standing`). | `F4 positive` regressions: supply_shock `advisoryOnly:false` and multiplier > 1; buyer_reputation/yield `costCents:0`, `advisoryOnly:true`. |
| F5 | High | Implemented and verified | Removed `options` from `ADVICE_TOPICS` and `ADVICE_TOPIC_CLASS`, `cropScopedTopic`, and the tool description; `get_advice` now returns `INVALID_TOPIC` with the supported list. Removed the synthetic option sum branch from `adviceTopicTruth`. | `F5 positive` regression: `get_advice({topic:'options'})` → `INVALID_TOPIC`, `supported` omits `options`, no posting. |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` — raised `market_news` from 24,000 ¢ to 60,000 ¢ (above the 50,000 ¢ per-read fee, keeping the published 18,000–60,000 range). | `F6 positive` regression asserts `market_news.costCents > 50_000`; subscription waiver test still passes. |
| F7 | Low | Implemented and verified | No source change required — current `info-advice.ts` already separates expired (`STALE_ADVICE`) / missing (`UNKNOWN_ID`) / fresh (`OK`, `retainedRead:true`) paths. Regression added. | `F7 positive` regression: fresh read id returns `OK`/`retainedRead` with no charge; missing id returns `UNKNOWN_ID`. |
| F8 | Low | Implemented and verified | `src/farmbench/tools/registry/info-advice.ts` inputSchema — every declared property now carries `type: 'string'` or `type: 'number'`. | `F8 positive` regression: `validateToolArgs(get_advice, {source: 123})` rejects with `/source` issue; valid string call accepted. |

### Commands run

- `bun test tests/unit/entity-readiness/contractors-market-analyst.test.ts` — **27 pass / 0 fail**
- `bun test tests/market-advice-settlement.test.ts` — **9 pass / 0 fail**
- `bun test tests/unit/entity-readiness/contractors-extension-bulletin.test.ts` — **21 pass / 0 fail**
- `bun test tests/unit/entity-readiness/subscription-timeliness-farmer.test.ts` — **5 pass / 0 fail**
- `bun test tests/unit/tools/information-economy.test.ts` — subscription/advice tests pass; 2 pre-existing unrelated failures (`sensor-tightened tMinC...`, `strip trials...`), not touched by this work.
- `bunx biome check <touched files>` — no errors (9 pre-existing warnings only).

### Behavior changes (intentional)

- `supply_shock` signals now move `sell_spot` quotes through the published capBps band; `advisoryOnly` is `false` for `supply_shock`.
- `yield` and `buyer_reputation` reads are informational and charge owner time only (no cash fee); period/charge fields reflect `costCents: 0`, `publishedCostCents: 50_000`, `subscriptionWaiver: false`.
- `options` is no longer a supported advice topic and is rejected with `INVALID_TOPIC`.
- The `market_news` subscription costs 60,000 ¢ (was 24,000 ¢).
- Basis signal settlement no longer applies a second `accuracy` shrink.
