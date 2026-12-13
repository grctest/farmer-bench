# Findings and fixes - weather livestock sale logistics

Fresh source-only audit. Every finding is source-verified at file/symbol level
in the current tree. No runtime probe, dispatcher probe or live model provider
was run (RULES.md), so no finding claims a runtime outcome. Carried items were
re-checked against current source.

Summary: **1 High, 1 Medium, 6 Low**.

## SL-01 - A missed pickup's discount never posts a loss, so NAV/profit keep the full receivable

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock.ts` (`700-725`);
  `src/farmbench/engine/market-system.ts#settleProcessingItems` (`1152-1190`);
  `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`1498-1510`);
  `src/farmbench/engine/scoring.ts` (`845, 933, 992, 1015, 1093`)
- Why: the sale books `receivables` at full revenue. The miss cuts the
  scheduled `amountCents`; later settlement credits receivables only by the
  reduced amount. No entry writes off the difference, and receivables counts in
  NAV at par. Profit is a NAV difference, so the discount has zero effect on
  the score - only cash is lower and later. The `PROCESSOR_PICKUP_MISSED`
  notice claims a payment cut the books never recognize.
- Exact fix: on a miss, post a balanced loss entry (`livestock_sales` or a new
  `pickup_shortfall` debit, `receivables` credit) for
  `amount - reducedAmount`, and reduce the receivable record; keep the
  reschedule.
- Regression, positive: after a miss, terminal NAV is lower by exactly the
  penalty, the loss is in the ledger, and the receivable matches the remaining
  scheduled item.
- Regression, negative: a pickup that is not missed leaves the receivable and
  NAV unchanged and the sale ledger entry byte-identical.

## SL-02 - No pre-emptive reschedule or cancel of a booked processor pickup

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  (`555-566, 1443-1467`); `src/farmbench/tools/livestock/lifecycle-verbs.ts`
  (`83-95`); no reschedule tool (the automatic +3 days is
  `engine/livestock.ts:707-723`)
- Why: `pickupDay` is fixed at booking. The agent can see the pickup risk but
  has no action to move or cancel the pickup, so it cannot act on the weather
  signal - the timing edge is decided blind at booking time. The lifecycle
  guide lists only booking as the pickup path.
- Exact fix: add a reschedule action accepting a scheduled item id and a new
  absolute day (validated against capacity) that updates
  `dueDay`/`dueYearIndex`; optionally a cancel that reverses the receivable and
  restores head.
- Regression, positive: an agent that sees a high-risk band can move the
  pickup out of the heat wave and avoid the miss.
- Regression, negative: without a reschedule call the automatic miss path is
  unchanged.

## SL-03 - `processorPickupRisk` reads actual future weather, not the forecast

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/foundation.ts` (`327-350`)
- Why: the band is computed from `weatherForStateRead` at the future due day -
  ground truth - rather than `forecastWeather` with its skill-limited error.
  The displayed risk can be perfect while the agent's forecast-based plan is
  not, and it is inconsistent with the forecast the agent can query.
- Exact fix: compute the band from `forecastWeather` at a clamped 0-7 day
  horizon and mark it `forecastBasis` with confidence; keep the truth-based
  path for post-hoc verification.
- Regression, positive: the displayed band matches the forecast call for the
  same day and horizon.
- Regression, negative: with no scheduled pickup the band stays `low` and the
  herd payload is unchanged.

## SL-04 - `pickupDay` is validated against day-of-year only

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  (`555-566`); `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`
  (`488-520`)
- Why: validation compares `pickupDayArg < state.clock.day` with no year
  index. Near year end the agent cannot schedule an early-day pickup in the
  next year, even though `processorPickupFromSale` already rolls the requested
  day into the next year.
- Exact fix: accept `pickupYearIndex` (default: roll forward when
  `pickupDay < clock.day`), validate the absolute ordinal, and publish the
  resolved absolute day.
- Regression, positive: on day 350 the agent books a pickup for day 10 of the
  next year.
- Regression, negative: an in-year pickup day keeps today's behavior.

## SL-05 - `weight` is schema-admitted but silently ignored by the sale handler

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  (`488-518`); `src/farmbench/tools/input-schema-fallbacks.ts` (`880, 1590`)
- Why: the fallback schema lets a native caller pass `weight`, but the handler
  neither reads it nor lists it in `ignoredCallerArgs`, so the caller cannot
  tell whether it mattered.
- Exact fix: add `weight` (and other admitted-but-unread aliases) to
  `ignoredCallerArgs`, or remove them from this tool's fallback pool.
- Regression, positive: passing `weight` returns `ignoredCallerArgs: ['weight']`.
- Regression, negative: the settlement amount and ledger are unchanged.

## SL-06 - Repeated misses compound without a cap

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-health.ts` (`417-428`);
  `src/farmbench/engine/livestock.ts` (`700-725`)
- Why: a forced miss persists while `tMaxC >= 35`, each miss reschedules three
  days and cuts 10-20%, so a long heat dome can multiply the receivable toward
  zero with no floor or aggregate cap.
- Exact fix: cap the aggregate pickup penalty per receivable (for example 30%)
  and publish the remaining budget, or force one miss per heat event.
- Regression, positive: three misses in one heat wave cut at most the
  published cap.
- Regression, negative: a single miss keeps its current 10-20% cut.

## SL-07 - The miss notice names no enabling tool

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock.ts` (`708-718`)
- Why: `PROCESSOR_PICKUP_MISSED` carries the reason and the cut but no
  `enablingTool`, so the agent is not pointed at the channel/reschedule
  surface it could use next time.
- Exact fix: attach `enablingTool` (`sell_product` for channel choice, or the
  new reschedule action) and the remaining receivable.
- Regression, positive: the notice resolves to a registered tool reference.
- Regression, negative: the notice id and settlement are unchanged.

## SL-08 - A delayed pickup has no holding cost because head is removed at booking

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  (`1470-1490`)
- Why: the herd head and book value are removed when the pickup is booked, so
  waiting for a rescheduled truck costs no feed, no weight shrink and no
  welfare penalty - the delay only cuts the payment percentage.
- Exact fix: keep head on the herd until pickup (with feed/welfare demand), or
  model a holding/shrink charge on the scheduled item.
- Regression, positive: a three-day delay has a real holding cost in the ledger.
- Regression, negative: an on-time pickup settles exactly as today.

## Prior-run reconciliation

The earlier run's six findings were re-checked: SL-01 to SL-06 all still
reproduce. The prompt's "forward-looking pickup risk" is true in the sense that
the band looks at the future due day, but it reads actual weather rather than
the forecast (SL-03), so the earlier caveat is only partly resolved. SL-07 and
SL-08 are new in this audit.
