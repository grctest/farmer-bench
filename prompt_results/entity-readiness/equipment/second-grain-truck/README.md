# Entity-readiness re-audit index — Second grain truck (`grain_truck_second`)

Overall verdict: **Partially functional**.

Technical support: **Partially functional (distinct catalog ID, per-machine gates and serviceable-truck-derived slot count at `engine/scheduler/capacity.ts:215-236` support two concurrent units; shared elevator/dryer bottlenecks are real; bought-truck tank stamp and distance-fuel metering remain gaps)**.

Economic result: **Not verifiable from source alone; the parallelisation claim is economic and was not probed**.

## Evidence basis and run parameters

No fixed seed / ruleset / opening scenario / horizon was bound: the prompts allow a public-dispatcher probe only with explicit operator authorization, which was not given. All claims below are source-derived (or dated-doc / prior-audit evidence); runtime success is explicitly NOT re-probed. Source arithmetic is used only to establish that a mechanism is wired or that a defect exists, never to assert a dispatch succeeds.

This is a **full rewrite** of the previous deliverable set in this folder against current source (reads dated 2026-11-28). Prior claims were re-verified; resolved items are recorded below and in `findings-and-fixes.md`.

Entity note: No `starting_fleet` row; the second unit is acquisition-only. Parallel capacity is slot-based, not a second queue.

## Findings summary

Counts: Critical 0 · High 0 · Medium 3 · Low 2 (5 active). Exact fixes and positive/negative regressions in `findings-and-fixes.md`.

## Now-fixed / resolved since the prior audit

- **odom-drift** — [NOW FIXED] Doc said the 500 km odometer was realism-only (committed-artifact). Removed from active findings.

## Stage index

| Stage | Document | Verdict | Findings |
|---|---|---|---|
| 1 Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Partially functional | truck-tank, config-obs |
| 2 Work enabled and compatibility | `stage-02-work-enabled-compatibility.md` | Partially functional | payload-weight |
| 3 Best and worst field conditions | `stage-03-field-conditions.md` | Partially functional | dist-fuel |
| 4 Settings and calibration | `stage-04-settings-calibration.md` | Partially functional | config-obs |
| 5 Operation, capacity, buffers and refuelling | `stage-05-operation-capacity-refuelling.md` | Partially functional | dist-fuel, truck-tank |
| 6 Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Fully functional | — |
| 7 Repair and parts | `stage-07-repair-parts.md` | Fully functional | — |
| 8 Winter lay-up and cold start | `stage-08-winter-layup-cold-start.md` | Fully functional | — |
| 9 Interaction with the enterprise it serves | `stage-09-storage-handling-interaction.md` | Fully functional | — |
| 10 Resale, auction and NAV value | `stage-10-resale-auction-nav.md` | Fully functional | auction-fee |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional | dist-fuel, truck-tank, config-obs |
| 12 Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Not verifiable (economic) / Partially functional (technical) | dist-fuel, truck-tank, config-obs, payload-weight, auction-fee |

| Supporting document | Purpose |
|---|---|
| `findings-and-fixes.md` | Severity-ranked active findings, exact fixes, positive/negative regressions, resolved items |
| `verification.md` | Evidence classes, scope guardrails, what was and was not probed, doc/source reconciliation |

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
