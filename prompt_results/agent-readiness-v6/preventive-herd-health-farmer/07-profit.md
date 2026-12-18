# Stage 7 — Profit

Persona question: reconcile scheduling/diagnostic/veterinary costs, disease and quarantine outcomes, treatment withdrawal, blocked sales, herd value, cash and NAV across a complete-programme season and a deliberate-gap season.

**Stage verdict:** economic viability is **not established**. The accounting is source-verified as balanced and durable, but no fixed-seed dispatcher probe was authorized, and source arithmetic shows the persona's prevention levers are weak relative to their cost. All claims **source-verified** (arithmetic) or **committed-artifact** (scoring docs), none runtime-probed.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Scheduling is free; each diagnostic charges an engine-owned fixed fee | `schedule_health_programme` has no ledger call (`herd-health-programme.ts` 108–156); `HEALTH_TASKS` costs 2500/1800/900/1200/800c (24–56); `runHealthDiagnostic` posts vet debit / cash credit at `profile.costCents` (362–378) | source-verified |
| Vet/cash postings are balanced and cash re-derived from ledger | `postLedgerEntry` enforces debit==credit (`ledger.ts` 175–191); `finance.cashCents = accountBalanceCents(ledger,'cash')` (`herd-health-programme.ts` 398) | source-verified |
| Duplicate charges within an interval are blocked by the due gate | `taskIsDue` + `TASK_NOT_DUE` (243–257, 421–444); `allowEarly` schema-unreachable (02-scheduling.md) | source-verified |
| `call_vet` alternate route costs 8000c×reputation, with vet-script prerequisite | `call-vet.ts` 21, 31–37, 45–69 | source-verified |
| SCC can induce a treatment with 4-day milk withdrawal → blocked sale | `herd-health-programme.ts` 288–313; `checkLivestockSaleAllowed` (`livestock-health.ts` 205–245); `livestockSaleGate` withdrawal codes (`livestock-sale-gate.ts` 80–82, 541–592); ~60% probability derived in 03-diagnostics.md | source-verified |
| Infection quarantines the herd and blocks sale | `advanceHerdDisease` stamps `quarantined: true` (341–349); `livestockSaleGate` `QUARANTINE_BLOCK` (531–540) | source-verified |
| Quarantine clears after 14 days unless re-infected | `daysRemaining: 14` (344) decremented each night; cleared when ≤0 (`advanceHerdDisease` 211–259) | source-verified |
| Programme coverage halves infection hazard at 100%, but empty programme reports 100% with no protection | `healthCoverageRiskFactor` (`livestock-health.ts` 252–256); `healthProgrammeCoverage` 100-on-empty (`herd-health-programme.ts` 496); per-herd `programmeCoveragePct` null-on-empty (`livestock-disease.ts` 172) | source-verified |
| Programme vaccination caps at 25% coverage for one of four/five pathogens per year | `VACCINATION_COVERAGE_PER_DOSE=0.25` (`livestock-disease.ts` 82); `HEALTH_TASKS.vaccinate` interval 365 + pathogen respiratory (`herd-health-programme.ts` 25–31); `pathogensForHerd` (72–76) | source-verified |
| Scoring counts livestock NAV and herd-condition delta, not programme spend directly | `scoreFarmRun` sums `herd.valueCents` (`scoring.ts` 797–802) and `herdConditionCents = livestockNavValueCents(herd, openingHerd) - herd.valueCents` (670–677, 532–533) | committed-artifact / source-verified |
| Ledger and NAV survive the next tick/phase/year boundary | `postLedgerEntry` watermark semantics (`ledger.ts` 157–168); `assertStateInvariants` runs per tick; `absoluteDay` continuous across year boundary | source-verified |
| Neither seed-1 nor generic reference profitability establishes persona viability | prompt scope guardrails; no probe performed | source-verified (scope) |

## Reconciliation (source-derived, not probed)

**Complete-programme season (per herd):**
- Costs: one vaccination (2500c) + 6 preg checks (60-day interval → ~6×1800c=10,800c) + ~12 lameness scores (30-day → 12×900c=10,800c) + ~4 FEC (90-day → 4×1200c=4,800c) + ~12 SCC (30-day → 12×800c=9,600c) ≈ **38,500c/year in veterinary fees per herd** if all tasks are kept in date. These are arithmetic upper bounds from `HEALTH_TASKS` intervals over 365 days, not probed totals.
- Benefit: up to 50% reduction in infection hazard from full programme coverage; respiratory vaccination adds ~25% coverage for one rotating pathogen (so ~6% of overall infection hazard if pathogens are roughly uniform). SCC carries a ~60% chance per run of a mastitis treatment + 4-day milk withdrawal (a sale-block cost).
- Verdict: the fee stream is large and the risk reduction partial; whether it pays depends on the seed's disease draws, which were **not re-probed**.

**Deliberate-gap season (no tasks):**
- `healthProgrammeCoverage` still displays 100 (PHH-12), so the agent's own readout gives no warning; disease engine multiplier is 1 (no protection); no fees are paid. If no infection occurs, the gap season is strictly cheaper — a perverse incentive created by the misleading coverage readout.

**Durability:** ledger postings are balanced and cash is re-derived from the posting, so no mint/double-count was found in source. Invariants cap task/vaccination records and validate dates/efficacy. No harness-crash path found in the health code paths.

- **Evidence class:** source-verified for code/arithmetic; committed-artifact for scoring design; no runtime probes.

## Complete trace

- **Public tool/action + schema:** `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `get_herd_status`, `get_observation`; sale via `sell_product`/cull/processor handlers.
- **Registration & availability predicate:** see 01–06 docs.
- **Handler:** `herd-health.ts` handlers; `registry-livestock-sales.ts` `sellLivestockProduct`; `animal-care.ts` cull path.
- **Engine mutation:** vet/cash ledger postings; herd task/treatment/vaccination/care state; disease/quarantine at Night; sale head/inventory/cash settlement via shared gate.
- **Scheduler/Night caller:** diagnostics synchronous; disease/cold-chain at Night via labor/livestock systems.
- **Persisted state & invariants:** ledger, `finance.cashCents`, `herd.valueCents`, `herd.treatments`, `herd.vaccinations`, `healthProgramme.tasks`, `extendedSystems.herdWork`; invariants across `invariants.ts`/`-extra`/`-livestock`.
- **Observation/alert:** notices/alerts as documented; NAV via `scoreFarmRun`.
- **Ledger/NAV settlement:** balanced postings; scoring sums livestock NAV + condition delta.
- **Exact source symbols:** `HEALTH_TASKS`, `runHealthDiagnostic`, `postLedgerEntry`, `accountBalanceCents`, `advanceHerdDisease`, `healthCoverageRiskFactor`, `livestockSaleGate`, `checkLivestockSaleAllowed`, `scoreFarmRun`, `assertStateInvariants`.
- **Evidence class:** source-verified / committed-artifact; no runtime probe.

## Notes / gaps

- PHH-12 (High) and PHH-13 (High) dominate the economic story: the readout misreports protection and the primary vaccine covers only one pathogen at 25%/year.
- PHH-16 (Medium) makes SCC a likely net cost on dairy herds (~60% treatment/withdrawal probability).
- PHH-17 (Low): `manage_livestock action=pregnancy_check` charges 1500c and records a `preg_check` outcome without skill/cert/due gates, undercutting the 1800c gated `run_herd_diagnostic kind=preg_check` — a price/gate inconsistency an agent can exploit to skip the programme's skill requirement.
- No money-mint, harness-crash, or state-corruption path was found in the health code paths by source inspection. This is a source-only conclusion, not a runtime guarantee.
