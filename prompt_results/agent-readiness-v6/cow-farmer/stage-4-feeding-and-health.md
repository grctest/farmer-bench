# Stage 4 — Feeding and health — cow farmer

**Verdict: Fully functional. Evidence: source-verified.**

Ration phase changes, reserve cover, BCS, vaccine cold chain, withdrawal, resistance, biosecurity, movement certificates and standstill recovery must consume persisted truth.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `mix_tmr`, `manage_livestock feed/water/minerals/treat/call_vet/dehorn/castrate/tag_id/hoof_trim/dental`, `schedule_health_programme`, `run_herd_diagnostic`, `manage_herd_work schedule/weigh/drench/trim` | registered across livestock/herd-work/health groups | source-verified |
| Ration | `engine/livestock-ration.ts#evaluateRation`, `#rationSwitchPenalty` | phase and bunk effects from persisted ration/bunk state (`:194`) | source-verified |
| Growth / reserves | `engine/livestock-growth.ts#weightAtAgeKg`, `engine/livestock-reserves.ts#reserveCoverageDays`, `#dailyMortality` | consume persisted inventory/herd truth (`:194,272`) | source-verified |
| Forage | `engine/forage.ts#applyForageWorkOrderCompletion` | work-order completion updates forage standing | source-verified |
| Health programme | `engine/herd-health-programme.ts#runHealthDiagnostic` | paid Night pass, bounded records, actionable failures | source-verified |
| Biosecurity | `engine/livestock-sale-gate.ts#livestockSaleGate` | single authority for standstill/quarantine/withdrawal/certificate across outlets | source-verified |

## Trace

- **Exposed / reachable:** all actions registered; `realism_v1` herd detail multiplies depth without changing standard comparability.
- **Executed / effective:** ration, growth, mortality and health derive from state; caller labels ignored (`ignoredArgs`).
- **Observable / recoverable:** health diagnostics name enabling tools; resistances published once from `engine/agronomy.ts` (v4 sweep).
- **Settled / durable:** veterinary and feed postings reconcile at commit; invariants hold.
- **Repeatable:** guard paths fail safely.

## What works
Unified sale gate, state-derived ration/reserve/mortality, caller-forged skill closed, live health Night pass.

## What is broken or missing
No feeding/health-stage finding.

## How to fix
None required.
