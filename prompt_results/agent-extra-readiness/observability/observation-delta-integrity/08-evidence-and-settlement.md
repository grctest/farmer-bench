# 08 — Evidence and settlement

**Question:** does the probe show only real movements reaching the agent's
view, or is the delta cosmetic / unwired?

**Result: PASS — the delta reflects real settled movements and carries posting
evidence; one capped-slice edge case (F-03) and a year-scale evidence gap
(F-06) remain.**

## Source trace

- `lat.md/finance.md#Night settlement` — the Night composer is the sole
  sequencer of close-of-day obligations into postings; the observation reads
  the resulting ledger state, never a second money authority.
- `src/farmbench/engine/observe.ts#observationDelta` (lines 6655-6672) diffs
  `postings` and `events` through `optionalChanges`, so a same-tick settlement
  surfaces as `changes.postings.added`.
- `src/farmbench/engine/observe.ts#buildObservation` (`finance` at 6055-6062)
  reads `state.finance`. Any cash movement must come from a ledger posting
  (`src/farmbench/engine/ledger.ts`), which the delta exposes alongside the
  finance delta.

## Probe — `probes/probe-08-evidence-and-settlement.seed1.ts`

### Part A: posting evidence (live public tools, `runtime-probed-seed1`)

`order_input {product:'seed-corn', quantity:400}` produced:

- `financeDelta: {cashCents: -324}`
- `changes.postings.added[0]`: id `POST-000002`, memo `Order input seed-corn`,
  entries `debit prepaid_expenses 324` / `credit cash 324`.
- `postingCashSum = -324 === financeDelta.cashCents` → reconciles.
- Posting memo names the actual action, so the agent can attribute the cash
  delta to the order.

This confirms the delta is not cosmetic: the cash delta is backed by a real
ledger posting in the same diff, and the notice/work-order counts match the
real record additions.

### Part B: capped notice slice (`seed1-state-fixture`)

Seed-1 state with 105 synthetic passive notices (`noticesDropped: 5`, 100
visible):

- **Append** `N-106`: `noticeCountDelta: 1`, `noticesDroppedDelta: 1`,
  `changes.notices = { added:['N-106'], removedIds:['N-006'] }` — count
  reconciles to the full count, but `N-006` is mislabelled as removed even
  though it is still persisted (it was evicted from the capped slice).
- **Prepend** `A-000`: `noticeCountDelta: 1`, `noticesDroppedDelta: 1`,
  **no** `changes.notices` — a real notice addition is reported only as a
  count, with no id or content. This is the suppressed-real-change case.

### Year-scale evidence

- Committed reference artifact: `docs/reference/scripted-year-baseline.json`
  records seeds 1, 2 and 3 completing 365 days with negative profit
  (`profitCents` -23045970, -27508202, -16597981; 0 harvested crop lots). It
  contains no observation-delta trace.
- `src/farmbench/runner/scripted.ts#invokeDirectTool` (line 1015) calls
  `observationWithSessionContext(session, name, result.data)` without a `mode`
  argument, so the scripted 365-day driver never exercises the delta path.
- No committed seed-1 artifact records a delta/observation reconciliation, so
  year-scale delta behaviour is inferred from same-day probe + source, not
  directly recorded. See `verification.md` for the explicit limitation.

## What works

- Cash/NAV/notice/work-order movements reaching the delta are real settled
  changes; the cash component is accompanied by its ledger posting.
- Below the notice cap, the count and id evidence agree exactly.
- The delta is machine-recomputable: an offline `observationDelta(before,
  after)` produced the same counts and finance delta as the dispatcher
  (`probe-04`).

## What is broken or missing for an agent

- **F-03 (Medium):** see above — cap-bound notices can be evicted silently or
  counted without an id. Fix in `observationDelta`: when the cap causes
  eviction, carry an explicit `noticesDroppedDelta` / dropped-id list rather
  than treating the eviction as a removal, and when `noticeCountDelta !== 0`
  with no visible added notice, publish a structured `dropped` count or include
  the new notice's id.
- **F-06 (Low):** no committed seed-1 delta trace; add a scripted scenario
  invoking `get_observation {mode:'delta'}` after a posting-producing action so
  the year-scale reference exercises the delta contract.
