# Findings and fixes - 57 custom-hire farmer

Ranked Critical / High / Medium / Low. Evidence classes: source-verified unless noted.

## Critical

### F57-01 - Same completed harvest order re-cashes once per day
- **Severity**: Critical (money mint).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/finance.ts:2526-2539` (`customCompletionKey`),
  `src/farmbench/tools/registry/finance.ts:178-206` (`completedHarvestWorkEvidence`),
  `src/farmbench/engine/ledger.ts:260-264` (`hasLedgerOnceKey`).
- **Why it matters**: the idempotency key is
  `custom-work:<yearIndex>:<day>:<orderId>`. It contains the settlement day, not the order's
  completion day, and the evidence scan returns any completed harvest order without marking it
  consumed. Calling the tool again on the next day with the same order produces a new once-key and
  a fresh cash debit. Multiple completed harvest orders can also each be cashed on the same day.
  The only bound is the phase/season cap (`SEASON_ANCILLARY_CAP_CENTS` = 4,000,000,
  `src/farmbench/engine/ancillary-income.ts:33`), so one old harvest order can drain the whole
  season ceiling.
- **Fix**: key settlement on persisted work evidence, not the clock:
  `customWorkCompletionKey(`${orderId}:${machineId}`)` and check `isCustomWorkSettled` before
  posting (the helper already exists at `src/farmbench/engine/finance.ts:228-243`). Mark it in
  `programsState.funds` in the same transition, exactly as `recordCustomWorkSale` does at
  `src/farmbench/engine/finance.ts:246-264`.
- **Positive regression**: complete one harvest order, record ancillary income on day D, advance to
  D+1, record again -> second call returns `ALREADY_SETTLED` and cash is unchanged.
- **Negative regression**: two distinct completed harvest orders on the same day both settle and
  each gets its own marker (cash rises by both amounts, still under cap).
- **Re-verified**: `customCompletionKey` is still `custom-work:${yearIndex}:${day}:${orderId}`
  (`finance.ts:2526-2529`); `completedHarvestWorkEvidence` still returns the first completed,
  machine-bound harvest order and never marks it consumed (`finance.ts:186-203`);
  `customWorkCompletionKey`/`isCustomWorkSettled` still have no caller outside
  `recordCustomWorkSale` (`src/farmbench/engine/finance.ts:228-264`). Confirmed.
- **Fix assessment**: Valid as written. The once-key check is before posting, so same-day replay is
  blocked and only cross-day replay mints.

## High

### F57-02 - The "published offer" is caller-authored
- **Severity**: High (economically exploitable / materially misleading).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/finance.ts:2339-2353` (`post_custom_offer` reads
  `rateCents`/`units` from input), `:2431-2447` (settlement trusts the posted parts).
- **Why it matters**: `record_ancillary_income` is advertised as settling "only against published
  rate and units". The publisher is the same agent, and it may post any positive safe integer rate
  and unit count. There is no neighbour, market, or engine authority behind the number. Combined
  with F57-01 this lets the agent mint up to the season cap from one harvest order.
- **Fix**: derive posted offers from the neighbour-authored `publishedCustomJobOffers`
  (`src/farmbench/engine/custom-job-market.ts:222-276`) or clamp `post_custom_offer` rate/units to
  published market bands; reject a rate that the caller also supplies at settlement.
- **Positive regression**: post `rateCents: 999_999_999`, then settle -> rejected or clamped to the
  published neighbour rate; cash cannot exceed the published job value.
- **Negative regression**: a legitimate neighbour offer at `4000` cents x `2` units settles at
  8,000 cents.
- **Re-verified**: `post_custom_offer` still validates only positivity/safe-integer and appends the
  caller's rate/units to `programsState.applications` (`finance.ts:2338-2375`); settlement parses
  the same bytes back and never consults a neighbour or market quote (`finance.ts:2431-2447`).
  Confirmed.
- **Fix assessment**: Valid, but note it overlaps F57-06's fix (both make
  `publishedCustomJobOffers` the offer authority). They are complementary if `post_custom_offer`
  becomes a booking against a published neighbour offer id rather than a free price entry.

### F57-03 - Late liability and standing hit use caller labels, not persisted truth
- **Severity**: High (advertised capability dead / compliance gap).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/finance.ts:2608-2612` (`daysLate`, `completed` from
  input), `:2618-2635` (only a neighbour-id check), `:2636-2648`, `:2787-2796`.
- **Why it matters**: `daysLate` defaults to 0 and `completed` defaults to true, so an agent that
  simply omits both always gets the on-time branch: no liability, no standing hit. The offer has no
  persisted deadline in this path (the neighbour offer has `deadlineDay`, the posted offer does not),
  so lateness cannot be derived even if the tool wanted to.
- **Fix**: persist the offer deadline at `post_custom_offer`, derive `daysLate` from
  `clock` vs deadline, and derive `completed` from the work-order status bound to the offer.
- **Positive regression**: post an offer with a deadline, settle after the deadline without passing
  `daysLate` -> liability is still charged and standing drops.
- **Negative regression**: settle on time -> liability 0 and no standing hit.
- **Re-verified**: `daysLate = max(0, round(numberArg(input,'daysLate',0)))` and
  `completed = input['completed'] !== false` (`finance.ts:2608-2612`); the neighbour check runs only
  when one of them says late/failed (`:2618-2635`); liability is `min(recordedCents, helper)` and
  standing is gated on the same caller labels (`:2636-2639`, `:2787-2796`). Confirmed.
- **Fix assessment**: Valid but incomplete - the same caller-label trust exists on the
  `accept_custom_job` path even though that offer *does* carry `deadlineDay` (see NEW-01).

### F57-04 (High; scope corrected) - Settlement standing path skips community standing
- **Severity**: High (advertised capability dead).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/finance.ts:2787-2796` (`adjustReputation` only),
  vs `src/farmbench/engine/finance.ts:200-218` (`applyCustomWorkStandingHit`) and
  `src/farmbench/engine/community.ts:607-623` (`postCustomWorkStanding`).
- **Why it matters**: `lat.md/enterprise-economics.md` says standing moves through
  `postCustomWorkStanding`, `recordCustomWorkSale` or `applyCustomWorkStandingHit`. The
  `record_ancillary_income` path only writes `reputation.counterparties[clientId]`; the neighbour's
  `standing` field (the one community terms and drift complaints read) is untouched. So a late
  custom job never damages the community relationship described by `lat.md/community-welfare.md`.
- **Fix**: replace the direct `adjustReputation` call with `applyCustomWorkStandingHit`, which posts
  both the sale-priced counterparty and the neighbour standing.
- **Positive regression**: late custom job -> neighbour `standing` decreases and contractor
  reputation decreases.
- **Negative regression**: on-time job -> neither store decreases.
- **Correction**: the written key is also wrong. `clientId` is caller-supplied (default
  `custom_work_client`, `finance.ts:2613-2617`), while the canonical custom-work buyer read is
  `COUNTERPARTY.contractor` (`customWorkBuyerStanding`, `src/farmbench/engine/finance.ts:267-269`).
  A hit on `custom_work_client` or on `neighbour:<id>` never lowers the score that prices the next
  custom job. The `accept_custom_job` path already does this correctly through
  `postCustomWorkStanding` + `applyCustomWorkStandingHit`
  (`src/farmbench/engine/custom-job-market.ts:110-134`).
- **Improved fix**: call `applyCustomWorkStandingHit(working, working.clock, clientId, standingHit,
  ...)` and make the counterparty leg key on `COUNTERPARTY.contractor`; keep the neighbour leg keyed
  on the real neighbour id. Regression: after a late job, both `customWorkBuyerStanding(state)` and
  the named neighbour's `standing` fall.

### F57-05 - `accept_custom_job` does not enforce a cumulative per-phase cap
- **Severity**: High (economically exploitable).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/custom-job-market.ts:411-415` (cap applied to this job only),
  `:393-404` (season sum exists, phase sum does not), `:347-353` (per-offer idempotency).
- **Why it matters**: each accepted offer is independently capped at the phase limit, so accepting
  several offers in one phase pays several phase caps. `record_ancillary_income` tracks
  `recordedThisPhaseCents`, but the accept path never reads it. Also `netCents` credits
  `custom_work` by net while the liability is separately credited to cash
  (`:432-461`), so the cash effect is `revenue - 2*liability`, double-charging the liability.
- **Fix**: share one ancillary accumulator across both paths (or route accept through
  `record_ancillary_income`), and post `custom_work` at gross with a separate liability entry.
- **Positive regression**: accept two offers in one phase -> combined credit never exceeds the
  phase cap.
- **Negative regression**: one late offer -> cash decreases by exactly one liability, not two.
- **Re-verified**: lines are unchanged (`cappedAncillaryIncomeCents` at 411, season-only sum at
  393-404, per-offer `acceptedOfferIds` at 346-353, cash debit `netCents` + cash credit
  `liabilityCents` at 432-461). Confirmed.
- **Additional evidence**: the season accumulator records `revenueCents: netCents`
  (`custom-job-market.ts:467-475`), so even the season sum undercounts by the liability; and
  `netCents = max(0, revenue - liability)` (`:424`) hides the liability when it exceeds revenue
  while cash is still credited the full liability (`:447-460`).
- **Fix assessment**: Valid; also record gross revenue in `settled` and post gross to `custom_work`.

### F57-06 - Two divergent custom-work offer sources
- **Severity**: Medium (hidden state / agent friction).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/finance.ts:51-73` (`publishedCustomWorkOffers`, posted offers
  only) consumed by `src/farmbench/engine/observe-views.ts:1310-1331`; vs
  `src/farmbench/engine/custom-job-market.ts:222-276` (`publishedCustomJobOffers`, neighbour +
  posted).
- **Why it matters**: observation shows only posted offers, while `quote_custom_job`/`accept_custom_job`
  use the neighbour offers too. A fresh farm with no posted offer shows no `customHire` slice even
  though neighbour jobs exist, so the agent cannot discover them from observation.
- **Fix**: have observation call the same `publishedCustomJobOffers` used by the accept path, or
  explicitly label the slice `postedOffers`.
- **Re-verified**: `publishedCustomWorkOffers` still reads only `custom_offer:` entries
  (`src/farmbench/engine/finance.ts:51-73`) and is the only offer source in the observation slice
  (`observe-views.ts:1310-1331`); `publishedCustomJobOffers` still adds neighbour offers with
  `deadlineDay` (`custom-job-market.ts:222-276`). Confirmed.
- **Fix assessment**: Valid; prefer the first option. Do not delete the posted-offer entries - the
  record path reads them.

### F57-07 - Late liability is capped by income actually recorded
- **Severity**: Medium (partial mechanic).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/finance.ts:2636-2639`.
- **Why it matters**: `liabilityCents = min(recordedCents, customWorkLateLiabilityCents(...))`. If
  the phase cap has already consumed income, `recordedCents` is 0 and the liability is 0. The
  published helper `postCustomWorkLateLiability` (`src/farmbench/engine/finance.ts:142-194`), which
  would keep the unpaid remainder as accounts payable, has no live caller.
- **Fix**: always post the full late liability; pay cash first and the remainder to
  `accounts_payable` via `postCustomWorkLateLiability`.
- **Re-verified**: `finance.ts:2636-2639` unchanged; `postCustomWorkLateLiability` still has zero
  callers (only its definition at `src/farmbench/engine/finance.ts:142`). Confirmed.
- **Fix assessment**: Valid as written.

### F57-08 - Harvest-only evidence for every custom service
- **Severity**: Medium (advertised capability mismatch).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/finance.ts:186-187` (`order.operation !== 'harvest'` skip),
  `:2509-2521` (no service check against the offer).
- **Why it matters**: a `custom_tillage`/`custom_spraying`/`custom_hauling` offer cannot be settled
  without a harvest order, and any harvest order qualifies regardless of the client or units.
- **Re-verified**: `completedHarvestWorkEvidence` still skips every non-harvest order
  (`finance.ts:186-187`), and `record_ancillary_income` passes the offer only through
  rate/units/licence - no service or client binding (`:2509-2521`). Confirmed.
- **Fix (added)**: bind the evidence to the offer: persist the service (and client) at
  `post_custom_offer`, then require a completed work order of that service for that client/machine.
  Also accept the neighbour-offer services settled by `accept_custom_job` rather than treating
  harvest as the only payable operation.

### F57-09 - Dominance guard is advisory only
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/engine/ancillary-income.ts:187-197`;
  `src/farmbench/tools/registry/finance.ts:2582-2583`, `:2758-2775`.
- **Why it matters**: `dominanceTripped` only controls whether a notice is emitted and whether
  `dominanceBlocked` is reported. It never blocks a posting; the phase cap does. The guard also
  trips at `>=` the cap, so a job exactly at the cap is flagged as "dominance" although nothing was
  truncated.
- **Fix**: document the guard as a notice-only signal, or use it to reject work above the cap;
  change `>=` to `>` if it is meant to mean "over cap".
- **Re-verified**: guard still `gross >= phaseCap || season >= seasonCap`
  (`ancillary-income.ts:187-197`); registry still only computes `dominanceBlocked` and appends a
  notice (`finance.ts:2566-2583`, `:2758-2775`); the ledger post at `:2744-2750` happens regardless.
  Confirmed.
- **Fix assessment**: Valid (either option). Prefer documenting it as a notice unless a rejection
  is intended, because rejecting at the cap would change settlement semantics.

### F57-10 - Margin helper is called with synthetic rate/units
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/finance.ts:2640-2647` (`rateCents: 1, units: recordedCents`),
  `src/farmbench/engine/ancillary-income.ts:132-143`.
- **Why it matters**: `customWorkMarginCents` is reduced to `recordedCents - costs`, so the
  reported margin is not the offer margin (`rate x units - costs`) and diverges from the value in
  `data.grossCents`. The net cash is still arithmetically consistent, so this is a reporting defect.
- **Re-verified**: call site unchanged (`finance.ts:2640-2647`); helper unchanged
  (`ancillary-income.ts:132-143`). Confirmed.
- **Fix assessment**: Valid.

### F57-11 - Night phase is remapped rather than rejected
- **Severity**: Low.
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/finance.ts:2560-2562`.
- **Why it matters**: the tool declares phase `M/A/E` but maps `night` to `evening` if reached,
  which silently charges evening cap accounting instead of rejecting.
- **Re-verified**: remap still present (`finance.ts:2560-2562`), tool still declares `phase:
  'M/A/E'` (`:2386`). Confirmed; note the remap is defensive dead code if the dispatcher honours
  the declared phase, so the practical impact is Low.
- **Fix assessment**: Valid; rejecting `night` is the honest option.

## New findings (enhancement pass)

### NEW-01 - `accept_custom_job` ignores the persisted offer deadline and trusts caller `daysLate`/`completed`
- **Severity**: High (compliance gap / economically exploitable).
- **Evidence**: source-verified.
- **Where**: `src/farmbench/tools/registry/market-channels.ts:1295-1308` (passes caller
  `completed`/`daysLate` straight through), `src/farmbench/engine/custom-job-market.ts:365-366`
  (reads them), `:47-59` and `:236-237` (`CustomJobOffer.deadlineDay` is persisted),
  `:416-427` (liability and standing computed from the caller labels).
- **Why it matters**: the neighbour offer carries a real `deadlineDay`, yet the settlement path
  never compares it with the clock. Omitting both arguments yields `daysLate = 0`,
  `completed = true`, so a job settled after its deadline pays full revenue, charges no liability,
  and even credits +1 standing (`custom-job-market.ts:117`, `:126`). Passing
  `completed: false` adds a synthetic 25% liability (`:422`) that is not derived from any state.
- **Fix**: derive `daysLate` from `clock` vs `offer.deadlineDay` and `completed` from the bound work
  order (or persisted job status), remove the caller-supplied options from the tool schema, and use
  `customWorkStandingHit` for the hit instead of `max(1, round(daysLate + ...))`.
- **Positive regression**: accept an offer, advance past `deadlineDay`, settle without arguments ->
  liability > 0 and buyer/neighbour standing fall.
- **Negative regression**: settle before the deadline -> liability 0 and the clean-completion
  standing credit is +1; two accepts of the same offer still return `ALREADY_ACCEPTED`.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F57-01 | Confirmed |
| F57-02 | Confirmed |
| F57-03 | Confirmed |
| F57-04 | Corrected (scope: wrong counterparty key; canonical helper already used on the accept path) |
| F57-05 | Confirmed (extra: season sum records net, not gross) |
| F57-06 | Confirmed |
| F57-07 | Confirmed |
| F57-08 | Confirmed (fix added) |
| F57-09 | Confirmed |
| F57-10 | Confirmed |
| F57-11 | Confirmed |
| NEW-01 | New |

Counts: 10 confirmed / 1 corrected / 0 invalidated / 1 new. No finding was superseded; F57-01 and
F57-02 interact but have distinct root causes (once-key vs price authority).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-CUSTOM-ONCE` - Custom-work settlement keyed on persisted completion evidence. Source: `tools/registry/finance.ts; engine/finance.ts`. Test: `tests/unit/tools/enh-finance-integrity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
