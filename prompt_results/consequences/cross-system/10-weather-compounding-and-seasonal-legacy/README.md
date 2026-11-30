# Weather compounding and seasonal legacy — consequence audit (source-only)

Scope: repeated and compound weather exposure (heat, flood, drought, frost, wind, hail, snow), livestock thermal load, tile/pipe failure, and multi-season legacy through soil, water, pest, and perennial state. No year-end reset is assumed; every claim is checked against current source.

Run identity: seeds 1, 2, 3; ruleset `standard` (`realism_v1` where zoned fields or climate regimes matter); observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days, 730 days for multi-season legacy. Runtime is NOT re-probed: no tests, lint, typecheck, `lat check`, full checks, or providers were run.

Evidence classes: **source-verified** (definition plus a live caller in current source), **committed-artifact** (checked-in doc/spec text describing implemented guards), **historical** (prior reports or plans, never current proof). No claim below is `runtime-probed`.

Overall verdict: **Partially functional**.

- Technical-support result: **Mostly functional**. The seeded weather authority, compound-disaster campaigns, field settlement, soil/water, livestock thermal, pest/perennial legacy, forecast-advisory, and settlement seams are all defined with live callers. Compounding is emergent (sequential settlement on degraded state) rather than an explicit weakened-state amplifier, and full spatial swath fidelity is gated on the `realism_v1` grid tick.
- Economic result: **Partially functional**. Downgraded grade, stressed-herd value, repair cash, indemnity, and NAV settlement run through shared gates with once-only posting. The residual multi-year price signal for perennial/pest legacy is carried by yield-history and rotation-pressure factors rather than an explicit legacy price schedule, so long-horizon valuation is thinner than first-year settlement.

Coverage caveats: hail-swath geometry below field granularity requires `realism_v1`; standard-ruleset hail resolves at field level. Compound loss has no single multiplier symbol; it is the sum of ordered per-step settlements. Advisory forecast intervals never mutate state by design.

Gate verdicts:

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Fully functional | [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Fully functional | [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Partially functional | [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Partially functional | [gate-04-propagating.md](gate-04-propagating.md) |
| 05 Persistent | Fully functional | [gate-05-persistent.md](gate-05-persistent.md) |
| 06 Observable and actionable | Fully functional | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Fully functional | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Fully functional | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Fully functional | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Fully functional | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) |

Further reading: [causal-chain-matrix.md](causal-chain-matrix.md), [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

### Matrix-to-gate coverage

| Matrix row | Gates exercised most |
|---|---|
| Baseline single storm | 01, 02, 10 |
| Neglected tile blowout | 02, 05, 06, 07, 09 |
| Delayed replant after hail | 03, 05, 07, 08 |
| Severe heat then flood | 01, 03, 04, 08, 09 |
| Cross-entity swath plus livestock heat | 04, 06, 08, 09 |
| Year-boundary 730-day legacy | 05, 09, 10 |
| Attempted recovery in window | 06, 07, 08, 09 |
| Attempted bypass via forecast-as-fact and relabel | 06, 08, 09 |
