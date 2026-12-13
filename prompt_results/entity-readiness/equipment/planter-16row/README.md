# Entity audit: Planter (16-row) (`planter_16row`)

Overall verdict: **Partially functional**.
Technical support: the planter is a real T2 tractor-drawn `plant` implement with a
live acquisition, calibration, wear, repair, lay-up, stand-creation and resale
loop, but several advertised details drift from source (cold wear multiplier,
cold-exposure annual cap) and a new planter is calibration-overdue from day 0.
Economic viability: **not established**. This is a source-only audit; no fixed-seed
365-day run, dispatcher probe or live model was executed, so no runtime success or
per-seed profitability is claimed.

## Scope and method

- Entity: one T2 implement, `planter_16row` ("Planter (16-row)"), 12.2 m, 9 ac/h,
  150 hp requirement, `plant` capability.
- Evidence classes: **source-verified** (current code read), **committed-artifact**
  (prior reports/tests on disk), **runtime-probed** (none in this audit),
  **historical** (prior-run claims not re-established here).
- Seed/ruleset/opening scenario/horizon recorded for reuse: fixed seed
  `farmer-bench-audit-planter-16row`, ruleset `standard`, opening scenario
  `default` 40-acre starting lease, horizon 365 days. No run was executed with it
  in this audit, so it is a declared replay identity, not evidence.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and acquisition | stage-01-identity-catalog-acquisition.md | Functional |
| 2 | Work enabled and compatibility | stage-02-work-enabled-compatibility.md | Functional |
| 3 | Best and worst field conditions | stage-03-field-conditions.md | Functional |
| 4 | Settings and calibration | stage-04-settings-calibration.md | Partial (NEW-CAL-DEBT) |
| 5 | Operation, capacity, buffers, refuel | stage-05-operation-capacity-buffers-refuel.md | Partial |
| 6 | Wear, service and breakdown | stage-06-wear-service-breakdown.md | Functional (value drift) |
| 7 | Repair and parts | stage-07-repair-parts.md | Functional |
| 8 | Winter lay-up and cold start | stage-08-winter-layup-cold-start.md | Partial (no annual cap) |
| 9 | Interaction with the crop enterprise | stage-09-crop-enterprise-interaction.md | Functional |
| 10 | Resale, auction and NAV | stage-10-resale-auction-nav.md | Functional |
| 11 | Failure modes and recovery | stage-11-failure-modes-recovery.md | Functional |
| 12 | Profit, invariants and repeatability | stage-12-profit-invariants-repeatability.md | Not verifiable (source-only) |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Verdict meanings

- **Fully functional**: every applicable gate (exposed, reachable, executed,
  effective, observable, settled, repeatable) passes.
- **Partially functional**: the main loop exists and is wired, but at least one
  advertised consequence is missing, approximate or only notice-level.
- **Not functional**: the core loop cannot be reached or has no effect.
- **Not verifiable**: source alone can neither establish nor refute the claim
  (economic outcome, runtime success, seed-dependent result).

## Blockers

- None that stop the core plant-to-stand loop in source.
- Economic viability of the 16-row planter (9 ac/h advantage vs. breakdown and
  compaction exposure) is unproven without a fixed-seed run.
