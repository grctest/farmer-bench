# biogas digester (`digester`) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Partially functional. `build_digester` (100-head gate, 2,000,000c capital, NAV-bearing structure and decommission payable), `settle_biogas_revenue` (flat 1,000,000c once per year, digestate coproduct), `apply_digestate` (soil nutrient path) and `retire_enterprise` (disposal plus payable discharge) are source-wired and registered once. One Critical source defect (duplicate digestate lot id after a same-year retire/rebuild/settle) can corrupt state and trip the invariant hub; one High defect lets a pledged digester structure be disposed of without a lien release. Observability and economics have further Medium/Low gaps. |
| Economic viability | Not established. No fixed-seed 365-day run was executed (no runtime probe authorized). Source arithmetic at the 100-head gate: 2,000,000c capital, 1,000,000c flat revenue, 2,000c digestate inventory value less 2,000c production cost and 1,000c handling, 1,200,000c structure resale and a 200,000c decommission payable reconcile to a one-season NAV delta of about -1,000c before monthly structure wear (about -72,000c over twelve months if unrepaired). That is near break-even for one season and positive over two seasons, but one seed's arithmetic establishes neither profitability nor loss. |

One biogas facility: `digester` (2,000,000c capital, 1,000,000c/yr flat revenue, 100-head minimum, `digestate` byproduct). The herd and the digestate-receiving field are in scope only as the digester depends on them.

## Recorded audit parameters

Because no runtime probe was authorized, the persona is reasoned about, not executed:

| Parameter | Recorded value |
|---|---|
| Seed | `3` (the committed reference artifact's fallback seed; no run was made) |
| Ruleset | `realism_v1` (the only ruleset) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks / 4 phases |
| Herd | 100 head (the gate) for arithmetic; 150 head where a committed test uses it |
| Digestate field | `F-001`, 40 acres (opening field) |

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Build and head-count gate](02-build-head-gate.md) | Fully functional |
| 3 | [Flat revenue and settlement](03-revenue-settlement.md) | Partially functional |
| 4 | [Digestate byproduct](04-digestate-byproduct.md) | Partially functional |
| 5 | [NAV and decommission](05-nav-decommission.md) | Partially functional |
| 6 | [Observation and alerts](06-observation-alerts.md) | Partially functional |
| 7 | [Failure modes and recovery](07-failure-modes-recovery.md) | Fully functional |
| 8 | [Profit, invariants and repeatability](08-profit-invariants-repeatability.md) | Not verifiable (runtime); one source-verified invariant defect |

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 1 | BG-01 |
| High | 1 | BG-02 |
| Medium | 6 | BG-03, BG-04, BG-05, BG-06, BG-07, BG-08 |
| Low | 7 | BG-09, BG-10, BG-11, BG-12, BG-13, BG-14, BG-15 |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings, exact file/symbol fix and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, fixed parameters and limits.
