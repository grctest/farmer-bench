# Spray-hand individual-entity audit — `spray_hand` (minSkill 0.6, "Crop-protection application")

Audit of the current `/workspace/farmer-bench` source under the single working role **spray hand** (crop-protection application capacity). Source-only re-run; all prior reports in this folder are treated as historical leads only.

## Persona / evidence frame

- Seed: `farmbench-audit-sprayhand-01` · ruleset: `standard` · opening scenario: one sprayer, one hired hand, a crop-protection product in stock and an applicator respirator line available · horizon: 365 days (4 phases/day, 1,460 ticks).
- Persona path inspected: hire a market candidate → assign `spray_hand` specialty → pass `sprayer_applicator` and `wps_handler` exams → set a spray standing duty → book label-compliant spray work orders → reconcile wages, chemistry, drift and compliance through the ledger.
- **Runtime behavior was not re-probed** (no fixed-seed public-dispatcher probe; no operator authorization). No `bun test`, no check chain, no live model provider. All conclusions are static file/symbol evidence.
- Evidence classes used: **source-verified** (current `src/` file + symbol), **committed-artifact** (dated prior report in this folder), **historical** (prior `SPRAY-01..07` in `core_plans/` digests), **runtime-probed** (none).

## Overall verdict

- **Technical support: Partially functional.** The identity, hiring, dual-certification, scheduling, PPE, label/PHI/REI/plant-back, drift/neighbour, hygiene/changeover, wage and invariant loops are present and source-verified. Three material gaps remain: a caller-supplied buffer value can disable the buffer hard block, hand skill is decoupled from spray efficacy and drift risk, and spray standing-duty hours are never booked/paid.
- **Economic: not inferred.** Wages, exam fees, chemistry, over-application waste and compliance penalties all post through `postLedgerEntry` and are read by `scoreFarmRun`; profitability is not claimed from the scripted reference or from one seed, and no runtime season was run.

## Functional-gate documents (section 3 classification)

| Stage | Document | Result | Primary finding |
|---|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass | — |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass | PPE respirator is a named, observable prerequisite |
| 3 Executed | [03-executed.md](03-executed.md) | Pass | — |
| 4 Effective | [04-effective.md](04-effective.md) | **Partial** | SPRAY-01, SPRAY-02, SPRAY-07b |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass | — |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | **Partial** | SPRAY-07b (spray duty hours not paid) |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable | no runtime probe; profitability not inferred |

## Spray-hand-specific stage documents (section 3 numbered stages)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, role and reachability | [stage-01-identity.md](stage-01-identity.md) | Pass |
| 2 | Best/worst conditions and assignment | [stage-02-conditions.md](stage-02-conditions.md) | Partial (SPRAY-01) |
| 3 | Skill, certification and training | [stage-03-certification.md](stage-03-certification.md) | Pass |
| 4 | Scheduling, capacity and fatigue | [stage-04-scheduling.md](stage-04-scheduling.md) | Partial (SPRAY-07b) |
| 5 | Task assignment, review and delegation | [stage-05-delegation.md](stage-05-delegation.md) | Pass |
| 6 | Payroll, morale and retention | [stage-06-payroll.md](stage-06-payroll.md) | Pass |
| 7 | Safety, PPE and health | [stage-07-safety.md](stage-07-safety.md) | Pass |
| 8 | Performance, coaching and autonomy | [stage-08-performance.md](stage-08-performance.md) | Partial (SPRAY-02) |
| 9 | Label, PHI, REI, plant-back, buffer | [stage-09-label-gates.md](stage-09-label-gates.md) | Partial (SPRAY-01) |
| 10 | Drift, neighbours and pollinators | [stage-10-drift.md](stage-10-drift.md) | Pass |
| 11 | Rinsate, changeover, calibration | [stage-11-hygiene.md](stage-11-hygiene.md) | Pass |
| 12 | Failure modes | [stage-12-failures.md](stage-12-failures.md) | Pass |
| 13 | Economics, invariants, repeatability | [stage-13-economics.md](stage-13-economics.md) | Not verifiable |

## Findings and method

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — citation resolution, what was/was not run, evidence classification.

## Resolved since prior audit (not re-reported as open)

- Prior **SPRAY-03** (sprayer setup quality advisory-only): now consumed at settlement by `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` via `sprayerCoverageFactor` + `sprayCoverageEfficacy` — source-verified resolved.
- Prior **SPRAY-06** (certificate pair substitutes for specialty): both certifications are still mandatory at booking and dispatch; `effectiveSpecialty` treating the pair as `spray_hand` is documented intent in `lat.md/scheduler.md` — resolved by design, but the *provider-facing description* still overstates it (see SPRAY-05).
- Prompt-listed resolved items: `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate spray binding; strict policy hard-blocks wind/rain/drift; `sprayDriftDecision` is a typed decision delegating to `application-constraints.ts#sprayDriftDecision` with `DRIFT_MIN_WIND_MS`/`MPH_PER_MS`; `windTowardSensitiveFromBearing` and `applicationConditionsFromGeometry` derive geometry — all source-verified present and with live callers.
- Prior **SPRAY-A1** (no rinsate/changeover found) and **SPRAY-A2** (specialty on seam not `WorkerState`): both resolved — changeover/rinsate live via `manage_sprayer` + `changeoverReason`; seam placement is the documented design (prompt stage 1).
- Documentation drift retained: `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; the single live hiring authority is `src/farmbench/engine/labour-management.ts` — see SPRAY-08.
