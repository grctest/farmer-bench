# Entity audit: Mulcher (`mulcher`)

Overall verdict: **Partially functional**.
Technical support: the mulcher is a real T1 tractor-drawn implement with two
operations. `terminate_cover` removes the cover stand, banks biomass nitrogen,
returns residue, records field history and pays a bounded ecological credit; the
`mulch` pass incorporates residue and adds a planting establishment bonus when
timed before tillage. Gaps: the mulcher calibration kind exists but its residue
debit has no settlement consumer, the six-night cold-exposure cap is absent, and
the cold-wear constant differs from the brief. Economic viability: **not
established** (source-only audit).

## Scope and method

- Entity: `mulcher`, 4.6 m, 8 ac/h, 75 hp requirement, `mulch` +
  `terminate_cover`, T1, zero-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **runtime-probed** (none), **historical**.
- Declared replay identity (not executed): seed `farmer-bench-audit-mulcher`,
  ruleset `standard`, opening scenario `default` (40-acre starting lease),
  horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease, used condition | stage-02-acquisition-cash-lease-used.md | Functional |
| 3 | Work enabled and compatibility | stage-03-work-enabled-compatibility.md | Functional |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings, calibration | stage-05-settings-calibration.md | Partial (MULCHER-M-01) |
| 6 | Operation, capacity, buffers, refuel | stage-06-operation-capacity-buffers-refuel.md | Functional |
| 7 | Wear, service and breakdown | stage-07-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 8 | Repair and parts | stage-08-repair-parts.md | Functional |
| 9 | Winter lay-up and cold start | stage-09-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 10 | Interaction with the crop enterprise | stage-10-crop-enterprise-interaction.md | Functional |
| 11 | Resale, auction and NAV | stage-11-resale-auction-nav.md | Functional (USED-BASIS) |
| 12 | Failure modes and recovery | stage-12-failure-modes-recovery.md | Functional |
| 13 | Profit, invariants and repeatability | stage-13-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the mulch/terminate loop in source.
- Economic viability (N credit and residue return vs. fuel, wear and used basis)
  is unproven without a fixed-seed run.
