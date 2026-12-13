# Entity audit: Beet defoliator + lifter set (`beet_defoliator_lifter`)

Overall verdict: **Partially functional**.

Technical support: the set is a real T3 tractor-drawn specialist `harvest`
machine with a single catalog identity, a 42-day lead, cash/lease/used
acquisition, a T3 certification gate, an exact `[sugar_beet]` crop scope
enforced at activation, a lifting-window refusal at buy and lease, a
sugar/tare quality settlement, a persisted 10-30 day clamp hold with frost
protection, and the shared wear/service/repair/lay-up/resale machinery. Gaps:
unsigned beet still sells at a 0.8× fallback rather than being contract-gated,
the full-clamp preflight is bushel-only, the six-night cold-exposure cap is
absent and used NAV is far below the price. Economic viability: **not
established** (source-only audit).

## Scope and method

- Entity: `beet_defoliator_lifter` ("Beet defoliator + lifter set"), T3,
  specialist, tractor mount, 200 hp required, 3 m, 2.5 ac/h, capability
  `harvest`, crop scope `[sugar_beet]`, purchase 8,500,000¢, used 4,462,500¢,
  lease 191,250¢/month, 42-day lead.
- Evidence classes: **source-verified**, **committed-artifact**,
  **historical**. **runtime-probed**: none.
- Declared replay identity (recorded, not executed): seed
  `farmer-bench-audit-beet-lifter`, ruleset `standard`, opening scenario
  `default`, horizon 365 days.

## Stage index

| # | Stage | Document | Verdict |
|---|-------|----------|---------|
| 1 | Identity, catalog and discovery | stage-01-identity-catalog-discovery.md | Functional |
| 2 | Acquisition: cash, lease, 42-day lead and used | stage-02-acquisition-cash-lease-lead-used.md | Functional (USED-BASIS) |
| 3 | Work enabled, crop scope and compatibility | stage-03-work-enabled-crop-scope-compatibility.md | Functional |
| 4 | Best and worst field conditions | stage-04-field-conditions.md | Functional |
| 5 | Settings and calibration | stage-05-settings-calibration.md | Functional |
| 6 | Operation, capacity, clamp buffer and refuel | stage-06-operation-capacity-clamp-buffer-refuel.md | Partial (BEET-02) |
| 7 | Wear, service and breakdown | stage-07-wear-service-breakdown.md | Functional (COLD-WEAR-VALUE) |
| 8 | Repair and parts | stage-08-repair-parts.md | Functional |
| 9 | Winter lay-up and cold start | stage-09-winter-layup-cold-start.md | Partial (COLD-EXPOSURE-CAP) |
| 10 | Interaction with the crop enterprise | stage-10-crop-enterprise-interaction.md | Partial (BEET-01) |
| 11 | Resale, auction and NAV | stage-11-resale-auction-nav.md | Functional (USED-BASIS) |
| 12 | Failure modes and recovery | stage-12-failure-modes-recovery.md | Functional |
| 13 | Profit, invariants and repeatability | stage-13-profit-invariants-repeatability.md | Not verifiable |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Blockers

- None that stop the lift/clamp loop in source.
- The co-op contract is not a hard marketing gate, so the "contract-only"
  persona path is softer than described.
- Economic viability is unproven without a fixed-seed 365-day run.
