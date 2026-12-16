# Stage 5 - Capped settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)`
  (finance.ts:3008-3012): a call whose gross exceeds the cap still records the
  remaining headroom, and that amount is posted as a real ledger credit
  (`custom_work`, finance.ts:3120-3127) with cash re-derived from the journal
  (finance.ts:3146-3152).
- The result reports `grossCents`, `recordedCents`, `cappedCents` and headroom
  (finance.ts:3204-3220), so truncation is visible to the caller.
- Costs and late liability still post when income is capped: `marginCents` uses
  `recordedCents` and `liabilityCents = min(recordedCents, ...)`
  (finance.ts:3031-3043), and the entries include fuel/labor/repairs/travel
  (finance.ts:3084-3119).

## What is broken or missing

- At zero headroom (`recordedCents === 0`, no cost, no liability) the handler
  returns `OK` with `recordedCents: 0` and **no posting at all**
  (finance.ts:3044-3065). The guarantee "capped calls still post real cash" is
  true for partial caps, not for a fully capped call.
- A call that is fully capped but carries caller cost cents still posts the
  costs (no income), which can be pure loss with no warning beyond data.

## Fix

- Return a distinct informational code (for example `CAP_REACHED`) for the
  zero-headroom branch, and refuse cost-only settlement (or require an explicit
  acknowledgment) when no income can be recorded.
