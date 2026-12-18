# Stage 11: Profit, invariants and repeatability

**Stage verdict: Not verifiable (source-only).** Invariants and cross-boundary persistence are source-verified; a fixed-seed 365-day (two-year) reconciliation of lane costs against the field-access/drainage/NAV loss avoided was **not** executed. Technical support and economic viability are reported separately.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days per year, two years for repeatability. The operator forbade tests and did not authorize a dispatcher probe, so no runtime claim is made.

## Evidence matrix

| Gate | Status | Evidence (source-verified unless noted) |
|---|---|---|
| Exposed | PASS | All lane tools registered; no hidden registration. |
| Reachable | PASS | Phase/domain/cash/field gates admit a correct agent. |
| Executed | PASS | Handlers route to live engine writers; Night/scheduler systems run. |
| Effective | PASS | Condition, failure, service derate, blocking and NAV have live consumers. |
| Observable and recoverable | PASS | Status, notices and watch expose state and next tool. |
| Settled and durable | PASS | `assertStateInvariants` in the hub and on snapshot reads; canonical JSON/hash preserves state across ticks, phases and year rollover. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed 365-day run; economics unproven. |

## Source-derived cost arithmetic (not runtime)

| Quantity | Source value | Source |
|---|---|---|
| Registration cost (lane) | 100,000 cents (`$1,000` provisional estimate) | `infrastructureRegistrationCostCents`, `infrastructure-service.ts:69–78` |
| Repair cost (lane) | `max(1, round(100,000×0.15)) = 15,000` cents | `registry/infrastructure.ts:227` |
| Inspection cost | 0 cents (no ledger post in `inspectInfrastructureAsset`) | `infrastructure-assets.ts:909–966` |
| Construct work order | Real fuel/wear/cost via `postWorkOrderCosts`; condition gain +10, no second cash at claim | `registry-work-orders.ts:845–868`, `registry/infrastructure.ts:345–375` |
| Failure NAV effect | basis×condition − `repairCostCents` write-down; 100→85 on failure = −15,000c plus 15,000c write-down, restored on repair | `scoring-nav-helpers.ts:27–40` |

These are published constants, not a profitability proof. Field-access value (work orders running instead of paused), drainage-service value (soil water/yield) and housing/spoilage/power seams are either not lane-specific or not measured on a seed, so no entity-level net-benefit figure is claimed.

## Complete trace

- **Public tool / action + schema.** Whole lane tool surface (register/inspect/repair/status/protect) — see stages 1–10.
- **Registration / availability predicate.** `availableToolsForState` phase filter; standard ruleset admits all lane tools.
- **Handler / engine mutation.** Full loop traced in stages 1–10.
- **Scheduler / Night caller.** `runTick` (`tick.ts:83–120`) advances the clock **first**, runs the canonical 16-slot order (events → scheduler → … → finance → scoring → observation) with `completedClock` passed to systems, then checks invariants. `advancePhase` rolls day 365 into the next `yearIndex`; `infrastructureOverdueDays` carries overdue across the boundary (`infrastructure-service.ts:87–99`).
- **Persisted state and invariants.** `assertStateInvariants` (`state/invariants.ts:233` calls `assertInfrastructureState`) runs on Night close / snapshot reads (`facade.ts#endPhase`), with the cheap summary tier on every tick; canonical JSON/hash (`core/canonical.ts`) and snapshot storage keep lane state stable across ticks, phases and years. Second-year condition, due day, `failedDay`/`failedYearIndex`, `lastInspectedYearIndex` and construct stamps all persist in `InfrastructureAssetState`.
- **Observation / alert.** `buildObservation` / `projectAssetWatch` / notices reflect persisted lane truth each round.
- **Ledger / NAV settlement.** Registration, paid repair and work-order costs post once; NAV fold includes the lane once in `structures` and as an audit bucket (stage 9).
- **Exact source symbols.** `runTick` (`tick.ts:83`), `CANONICAL_SYSTEM_ORDER` (26), `assertStateInvariants` (`invariants.ts:233`), `clock#advancePhase`, `infrastructureOverdueDays` (`infrastructure-service.ts:87`), `canonicalStringify`/`canonicalHash` (`core/canonical.ts`).
- **Evidence class.** source-verified for invariants/persistence; economics not verified.

## Repeatability checks (source-level)

- Second cycle works on paper: repair/bound construct returns the lane to condition 100 and clears `failed`/notice stamps; a later failure in the same year emits a fresh notice because stamps are cleared. `lastConstructWorkOrderId` is unique per job, so a new season's construct job applies again. — source-verified.
- Guard paths fail safely (stage 10) and rejections are non-destructive — source-verified.
- A fixed-seed 365-day run reaching terminal state without harness faults is **not claimed**: no run was executed.

## Separation of results

- **Technical support:** source-verified for registration → inspection → Night failure → field block → construct/repair → weather damage → observation → NAV → recovery, with invariants and cross-boundary persistence present. Two non-blocking observation/service-drift findings and no runtime re-probe.
- **Economic viability:** not established. No lane-level seed reconciliation between the 100,000c registration / 15,000c repair / free inspection and the avoided field-access, drainage and NAV loss was executed; generic reference profitability does not establish entity profitability.

## Resolved since prior audit

- No new lane-specific resolution; the prompt's remaining caveat ("no fixed-seed entity-level economics evidence"; projection `assets` rows carry fewer fields than `get_infrastructure_status`) is confirmed as still open and is captured in the verdict and LN-STATUS-FIELD-PARITY.

## Findings

- No new stage-specific finding; the economics gap is a verdict limit, not a code defect.

Back to the [pack index](README.md).
