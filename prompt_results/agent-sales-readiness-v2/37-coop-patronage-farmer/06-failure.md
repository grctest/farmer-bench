# Stage 6 — Co-op failure write-down

*Does `writeDownCoopFailure` wipe equity and reduce NAV, not just log a notice?*

## Design intent

- `lat.md/community-welfare.md:37`: failure costs 15 standing; unpaid failure
  loss is priced by `coopFailureLossCents`; the invariant hub requires
  `coop_equity` in the ledger to match persisted equity.
- `lat.md/finance.md:25`: `coopFailureLossCents` is only an advisory figure in
  the `COOP_FAILURE` notice, **not** an extra posting.
- `lat.md/finance.md:25`: a defaulted call can escalate to failure in the same
  Night sweep.

## Source-verified

- Writer: `src/farmbench/engine/coop-system.ts#writeDownCoopFailure` (line 666).
  It clears the ledger `coop_equity` asset (`losses` debit / `coop_equity`
  credit), sets `equityCents: 0`, `membershipShares: 0`,
  `failedYearIndex: clock.yearIndex`, drops scheduled capital calls, files a
  `COOP_FAILURE` notice and docks
  `COOP_FAILURE_STANDING_PENALTY` from the co-op neighbour and reputation.
- Live caller: `src/farmbench/engine/finance/lending-night.ts:166`
  (`settlementSweepsNight`), from the finance Night composer.
- Engine producer: `src/farmbench/engine/coop-system.ts#scheduleEngineCoopFailure`
  (line 159) queues failure on day 365 when a call actually defaulted.
- Member tool: `src/farmbench/tools/registry/finance.ts#record_coop_failure`
  (line 2628) records the year-keyed failure marker; the write-down still
  happens in Night.
- Membership guard exists: `src/farmbench/engine/coop-system.ts#coopMembershipActive`
  (line 517). **It is only called by `settleDueCoopCapitalCalls` and
  `join_coop`** — see findings.

## Runtime-probed (`--seed 1`)

`run/probe-coop-season.output.txt`:

- `record_coop_failure` returned `{ key: "coop_failure:1", yearIndex: 1 }`,
  which is marker-only until the Night pass.
- Next Night (`writeDownCoopFailure`):
  - Posting `Co-op failure write-down (1)`: **debit `losses` 122,500, credit
    `coop_equity` 122,500**.
  - State: `equityCents: 122500 → 0`, `membershipShares: 1 → 0`,
    `failedYearIndex: 1`.
  - NAV `coopEquity`: 104,125 → **0**.
  - Ledger `coop_equity`: 122,500 → **0**.
  - Notice: `Co-op failure: 122500c written down (exposure 122500c, unpaid
    checks 0c); advisory member loss 122500c; enablingTool join_coop`.

## What works

- The write-down changes real ledger/state/NAV, not just a notice.
- The unpaid-check exposure leg is derived from real receivables/deferred
  contracts rather than a dead funds key.
- Failure clears stale scheduled capital calls and marks the membership
  inactive for the year.

## What is broken or missing for an agent

1. **Membership-mutating tools ignore `coopMembershipActive` after a failure.**
   `run/probe-coop-gating.output.txt` shows that after a failure:
   - `deliver_to_coop` returned `OK` for a new 1,000 bu lot in the next crop
     year and recorded `deliveredBushels` 1,000 → 2,000;
   - the next day-365 Night then paid patronage to the failed member:
     `equityCents: 0 → 2500`, `cashPatronageCents: 5000`,
     `membershipShares: 0`, `failedYearIndex: 0`, with a new
     `NOTICE-COOP-PATRONAGE-1`.
   So a failed membership can keep selling grain through the co-op outlet and
   be re-credited equity. The same holds after `leave_coop` (delivery returned
   `OK` with `membershipShares: 0`).

   *Fix:* replace `coop === undefined` with `!coopMembershipActive(state)` in
   `deliver_to_coop`, `coop_capital_call`, `schedule_coop_capital_call`,
   `leave_coop`, `pay_coop_call` and `record_coop_failure`, returning
   `PRECONDITION_FAILED` with `enablingTool: join_coop`. Add the same guard in
   `patronageNight` before paying. Update the observation `coop` block's
   `preferredTool` to `join_coop` (or `get_coop_status`) when membership is
   inactive.

2. **Repeated `leave_coop` succeeds and re-applies the 5-point standing
   departure penalty.** Probe: neighbour standing 50 → 45 → 40 → 35 across
   three calls, each returning `OK`.
   *Fix:* refuse `leave_coop` when `!coopMembershipActive(state)` (or when
   `membershipShares === 0`).

3. **Observation `enablingTool` can advise `deliver_to_coop` to an inactive
   member.** In `observe.ts` the coop block picks `deliver_to_coop` when there
   is no cooldown, no default and no due call — even when
   `membershipShares === 0` and `failedYearIndex` is set.
   *Fix:* derive the preferred tool from `coopMembershipActive(state)` and use
   `join_coop` when inactive.

## Fix summary

| Severity | Location | Fix |
|---|---|---|
| P1 | `src/farmbench/tools/registry/community.ts#deliver_to_coop` | Guard on `coopMembershipActive(state)` |
| P1 | `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | Do not pay to an inactive membership |
| P2 | `src/farmbench/tools/registry/finance.ts#leave_coop` | Refuse departure of a non-active / already-departed member |
| P3 | `src/farmbench/engine/observe.ts` coop block | Preferred tool `join_coop` when inactive |
