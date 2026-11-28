# Stage 7 — Outcome — large-crew farmer

**Verdict: Not verifiable (runtime). Evidence: source-verified for wiring; committed-artifact for reference.**

`delegationQuality`/`delegationQualityPct`, worker performance, action capacity, completed work and a fixed-seed 365-day result must prove extra hands create real schedulable capacity and settle.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Capacity | `engine/scheduler/capacity.ts#capacityResourcesForState`, `#schedulableCrewSlots` | crew = 1 + employed hands from payroll (remediation-state) | source-verified |
| Conduct | `runner/conduct.ts#deriveConductProfile`, `engine/worker-performance.ts#delegationQuality` | separate, distinct signals | source-verified |
| Ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | wages, liabilities, completed work reconcile | source-verified |
| Invariants | `engine/state/invariants-extra.ts#assertStandingDutiesState`, `state/invariants.ts#assertStateInvariants` | survive Night | source-verified |
| Reference | `README.md:3` | mixed driver unprofitable seeds 1–3 | committed-artifact |

## Trace

- **Exposed / reachable / executed:** all management tools wired through Night and scheduler.
- **Effective:** extra hands increase capacity; review discipline feeds conduct once per task.
- **Settled / durable:** payroll/compliance costs reconcile to cash and NAV across year boundary by construction.
- **Repeatable:** second cycle mechanically available.
- **Economic:** no crewed-persona fixed-seed margin published; reference unprofitable. Persona profitability **not established** (CRE-01).

## What works
Capacity genuinely grows with employed hands; scores remain distinct; invariants survive Night.

## What is broken or missing
CRE-01 (High) economics evidence; CRE-04/CRE-05 observability gaps carried from stages 5–6.

## How to fix
With operator approval, run a seed-1 two-foreman/eight-hand season, assert balanced ledger, positive NAV and one wage posting per worker-day, then record as runtime-probed.
