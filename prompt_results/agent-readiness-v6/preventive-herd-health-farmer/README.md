# Preventive herd-health farmer — audit index (48)

**Overall verdict: Partially functional.**
**Technical support: Partially functional (source-verified).**
**Economic viability: Not demonstrated** — programme costs are small but
disease risk is low (2% annualised base), so expected loss avoided is
smaller than programme cost for most herds; SCC/mastitis handling is the
one leg with direct treatment value.

Runtime **not re-probed**. Claims labelled source-verified / historical.
Horizon 365 days, single ruleset; no seed run claimed.

## Files

- [1-orientation.md](1-orientation.md) — herd-health status, herd status, observation
- [2-scheduling.md](2-scheduling.md) — schedule_health_programme, due gating, reschedule semantics
- [3-diagnostics.md](3-diagnostics.md) — run_herd_diagnostic kinds, skill/cert authority, downstream consumers
- [4-vaccination-routing.md](4-vaccination-routing.md) — programme vs husbandry_task vs call_vet parity
- [5-cold-chain.md](5-cold-chain.md) — fridge Night pass, efficacy, excursions
- [6-coverage.md](6-coverage.md) — farm-wide vs per-herd coverage, disease/sale consumers
- [7-profit.md](7-profit.md) — programme costs vs disease/quarantine outcomes, NAV
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked fixes + regressions
- [verification.md](verification.md) — trace and caller checks

## Headline findings

1. **High** — Due gate is caller-bypassable: `allowEarly:true` and free
   rescheduling (due resets to today) both defeat TASK_NOT_DUE;
   diagnostics can be re-bought daily.
2. **High** — Vaccination routes diverge: programme stores cold-chain
   efficacy; `husbandry_task vaccinate` accepts any caller pathogen string
   and stores efficacy=1 records; `call_vet` clears disease+quarantine
   instantly with no care stamp (PHH-11 confirmed in source).
3. **Medium** — Cold chain (PHH-8 confirmed): synthetic zero-excursion
   fridge when seam absent; excursions accumulate forever, never decay.
4. **Medium** — `get_herd_health_status` returns OK for unknown herds and
   publishes farm-wide coverage as if per-herd.
5. **Medium** — preg_check/lameness diagnostic results have no downstream
   consumer (FEC and SCC do — see stage 3).

Prior IDs PHH-4/6/8/11 are **historical only**; re-derived below
(PHH-4 skill authority and PHH-6 due gate exist but are bypassable —
current defects are new findings, not the historical ones).
