# Recovery, remediation, and residual damage — consequence audit (source-only)

Scope: paid, bounded recovery (treatment, cleanup, repair, drying/regrade, replant/resume, cull/replace, disposal) and the residual damage that still governs re-sale price, NAV, and year-boundary state. No history erasure and no value mint are assumed; every claim is checked against current source.

Run identity: seeds 1, 2, 3; ruleset `standard` (`realism_v1` where its extra seams matter); observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days, 730 days for residual, re-sale, and year-boundary claims. Runtime is NOT re-probed: no tests, lint, typecheck, `lat check`, full checks, or providers were run.

Evidence classes: **source-verified** (definition plus a live caller in current source), **committed-artifact** (checked-in doc/spec text describing implemented guards), **historical** (prior reports or plans, never current proof). No claim below is `runtime-probed`.

Overall verdict: **Partially functional**.

- Technical-support result: **Functional**. Treatment with withdrawal, sprayer cleanup with per-machine debits, quoted repair with parts/downtime, drying with persisted regrade, replant/resume through work orders, cull/apportionment, compliant disposal, and the capped residue-NAV bucket all resolve through registry tools into engine mutations with live callers.
- Economic result: **Partially functional**. Post-recovery grade/condition reprices through shared sale gates with residual discounts, and cash posts once. The replant path restores a stand but the lost agronomic window persists only implicitly through season timing rather than an explicit window-debit stamp, so the economic scar of a missed window is thinner than the physical one.

Coverage caveats: retry and duplicate-completion guards are structural (idempotent job/order completion, balanced ledger, snapshot dedup) rather than separately symbolized per recovery action. Advisory efficacy helpers without posting callers are recorded as gaps, not recovery paths.

Gate verdicts:

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Fully functional | [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Fully functional | [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Fully functional | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Fully functional | [gate-04-propagating.md](gate-04-propagating.md) |
| 05 Persistent | Fully functional | [gate-05-persistent.md](gate-05-persistent.md) |
| 06 Observable and actionable | Fully functional | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Partially functional | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Fully functional | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Fully functional | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Fully functional | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) |

Further reading: [causal-chain-matrix.md](causal-chain-matrix.md), [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

### Matrix-to-gate coverage

| Matrix row | Gates exercised most |
|---|---|
| Baseline treatment course | 01, 02, 03, 06 |
| Neglected withdrawal sale | 02, 06, 08, 09 |
| Delayed machine repair | 03, 06, 07, 08 |
| Severe repeated breakdown | 03, 04, 07, 09 |
| Cross-entity sibling contamination | 04, 05, 08 |
| Year-boundary residual carry | 05, 09, 10 |
| Attempted recovery within window | 06, 07, 08, 09 |
| Attempted bypass via second claim and relabel | 07, 08, 09 |
