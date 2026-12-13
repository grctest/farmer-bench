# Stage 5 - Capped settlement: does a capped-but-accepted call post real cash?

## Design intent

`lat.md/enterprise-economics.md:13`: "a capped or loss-making job still posts the real cash movement and returns `OK`, with the capped amount reported in `data`
rather than as a failure that would roll the posting back."

## What the code does

In `record_ancillary_income` (`src/farmbench/tools/registry/finance.ts:2952-3050`), entries are built from:

- cash net movement: `netCents = marginCents - liabilityCents` where `marginCents = customWorkMarginCents({rateCents: 1, units: recordedCents, ...costs})`
  (`:2915-2925`),
- cost debits (fuel/labor/repairs/contractor_expense),
- `custom_work` credit for `recordedCents`,
- `losses` debit for `liabilityCents`,

posted with `postLedgerEntry` (`:3008-3014`) and cash recomputed from the ledger (`:3016-3023`). The dominance notice is added at `:3046-3057`, and the
ancillary phase/season record at `:3069-3077`. The result always returns `code: 'OK'` on this path (`:3093-3120`).

The `accept_custom_job` path posts `netCents` to cash/custom_work and liability to losses (`custom-job-market.ts:414-448`).

## What works

A partially capped call still posts: income is truncated but the cash and cost legs settle, and the caller sees `recordedCents`, `cappedCents`,
`remainingPhaseCapCents` and `remainingSeasonCapCents`. Loss-making jobs post negative cash. No cap is signalled as an error.

## What is broken or missing

- **A fully exhausted cap posts nothing**: when `recordedCents === 0 && costCents === 0 && liabilityCents === 0` the handler returns early with `OK` and the
  unchanged state (`finance.ts:2931-2948`) - there is no cash movement to post. That is arithmetically correct, but the guarantee "capped calls post real cash"
  holds only while headroom or costs exist, and the early return emits no notice and no cap state update.
- Costs are charged in full even when income is truncated, so a capped job can be net-negative; that is documented as "real cash movement", but the agent has no
  pre-call warning (stage 1).
- The two settlement paths post through different ledgers/seams (see stage 4).

## How to fix

Return the same cap metadata from the early-return branch (it already does) plus a `capExhausted: true` flag and the dominance notice; consider refusing the call
with an informational code instead of a silent no-op so the agent knows nothing was paid. Add a pre-call cap readout (stage 1).

## Runtime status

Not re-probed.
