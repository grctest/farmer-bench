# The bankruptcy terminal freeze farmer

Audit of `prompts/extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md`.
Re-derived from the current tree on 2026-12-29, using `lat.md` contracts, source
caller traces, committed seed-1 reference artifacts, and two fixed-seed
(`seed: "1"`) runtime probes.

## Verdict

**Implemented — the bankruptcy freeze now holds identically end-to-end.**

Post-implementation (2026-12-31), all five audit findings below are resolved
and verified: the provider-day loop classifies a bankrupt day as `bankrupt`
and keeps it rankable, every forced-NAV surface returns the same number,
credit/lender reads report the terminal freeze, the observation carries the
bankruptcy reason, and `reflect` stays callable on a terminated run. See
[Implementation status](findings-and-fixes.md#implementation-status-2026-12-31)
and `probes/verify-bankruptcy-freeze.seed1.out`.

Originally-working behavior (unchanged by the fixes):

- `bankruptcyReason` is a single terminal authority and all four reason branches
  resolve in the documented order.
- Post-termination mutating calls are rejected with `BANKRUPT`; cash, ledger
  postings and state identity are unchanged.
- `scoreFarmRun(..., 'completed')` is overridden to `bankrupt`; persisted scores
  through `runStore.scoreRunAtStop('...', 'completed')` are also stored as
  `bankrupt` with the forced basis.
- `get_insolvency_status` and `get_observation` expose the terminal state on a
  fixed-seed `seed: "1"` session.

What the audit originally flagged (all now fixed):

1. **Season provider loop misclassifies bankrupt days.** `runProviderDay` uses
   `availableTools(session).length === 0` to detect bankruptcy, but the terminal
   `availableTools` intentionally returns 182 read-only tools. A bankrupt seed-1
   day returns `round_budget`, then gets `failureClass: 'round_budget'` and is
   excluded from ranking even though its scored outcome is `bankrupt`.
2. **One terminal state has three different forced-NAV values.**
   `scoreFarmRun` = 17,398,468c; `snapshot()` = 17,385,550c;
   `navFor(..., 'forced')` / `get_nav_breakdown.forced` = 17,357,733c;
   `get_insolvency_status.payoutCents` = 17,385,550c. The committed
   `tests/unit/scoring/nav-basis.test.ts` snapshot assertion fails as a result.
3. **Credit and lender status ignore bankruptcy.** On an insolvent seed-1
   state `get_credit_status` returns `approved: true`, and neither
   `get_credit_status` nor `get_lender_status` mentions the terminal freeze.
4. **`get_observation` publishes `navBasis: 'forced'` but not the bankruptcy
   reason.** An agent must make a separate `get_insolvency_status` call to learn
   why the run ended.
5. **Guard ordering deviates from the docs.** `isToolAvailableInPhase` runs
   before the `BANKRUPT` check, so some mutations (for example `sell_spot`)
   return `PHASE_NOT_ALLOWED` on a bankrupt run; and `reflect` is effectively
   unreachable because the frozen clock can never reach phase `R`.

## Evidence classes used

- `docs-cited`: `lat.md` contract read.
- `source-verified`: file/symbol resolved and live callers traced.
- `runtime-probed`: fixed-seed `seed: "1"` script executed in this pass.
- `test-verified`: repository test executed in this pass.
- `artifact-cited`: committed reference artifact read.

## Evidence summary

| Check | Result | Class |
|---|---|---|
| 4 reason branches | all 4 return in documented order | `runtime-probed` |
| Dispatcher blocks mutations | 7/8 tested calls `BANKRUPT`; `sell_spot` `PHASE_NOT_ALLOWED` | `runtime-probed` |
| Settlement freeze | cash Δ 0, ledger posting Δ 0, state identity unchanged | `runtime-probed` |
| Snapshot outcome/basis | `navBasis: 'forced'`; persisted score `outcome: 'bankrupt'` | `runtime-probed` |
| Caller override (`completed`) | overridden to `bankrupt` in scoring and persistence | `runtime-probed` |
| Snapshot vs scoring NAV | 17,385,550 vs 17,398,468 **mismatch** | `runtime-probed`, `test-verified` |
| Season provider day outcome | `round_budget` instead of `bankrupt`; excluded from ranking | `runtime-probed` |
| `tests/unit/runner/invoke-guards.test.ts` | 2 pass | `test-verified` |
| `tests/unit/runner/bankruptcy-gate.test.ts` | 3 pass | `test-verified` |
| `tests/unit/scoring/nav-basis.test.ts` | 6 pass / 1 fail (snapshot forced NAV) | `test-verified` |
| Committed seed-1 reference year | `completed`, not bankrupt | `artifact-cited` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-trigger.md](02-trigger.md)
- [03-settlement-freeze.md](03-settlement-freeze.md)
- [04-dispatcher-block.md](04-dispatcher-block.md)
- [05-snapshot-freeze.md](05-snapshot-freeze.md)
- [06-caller-override-probe.md](06-caller-override-probe.md)
- [07-consistency-probe.md](07-consistency-probe.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Probes

- `probes/probe-bankruptcy-freeze.seed1.ts` / `.out`
- `probes/probe-provider-day-bankruptcy.seed1.ts` / `.out`
- `probes/verify-bankruptcy-freeze.seed1.ts` / `.out` (post-fix verification)

## Method and limitations

- Full 365-day live dispatcher years were not re-run (roughly 7 s per simulated
  day in this environment). Year-scale context is taken from
  `docs/reference/scripted-year-baseline.json` and source review; live evidence
  is a short fixed-seed `seed: "1"` terminal-state probe plus the two committed
  unit-test harnesses named by the prompt.
- Because an organic bankruptcy over multiple simulated days is impractical at
  that cost, the probe triggers bankruptcy by setting the documented,
  invariant-valid `finance.insolventDays = 3` field on a real `seed: "1"` run
  (`bankruptcyReason` returns `'insolvent'`). All reservations are recorded in
  [verification.md](verification.md).

