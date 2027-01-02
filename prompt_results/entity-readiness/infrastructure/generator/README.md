# Generator (infrastructure asset) — readiness audit

Audit of the single `generator` infrastructure asset for `prompts/plan-prompt/infra-08-generator.md`.
Re-derived from current source on 2026-12-29. This is a **source-only** audit: no fixed-seed
dispatcher probe or live model run was performed.

## Verdict

**Fully functional** (technical support: all thirteen findings implemented and verified; economic
result still not runtime-verified).

- **Technical support:** the full generator loop is enforced. Registration, inspection, seeded
  Night failure, failure notices, repair, construction recovery, the `generatorUsable` /
  `powerAvailable` seam, NAV write-down and observation are all live, and the original defects
  F-GEN-01..F-GEN-13 are now resolved (see "Implementation status" in
  [findings-and-fixes.md](findings-and-fixes.md) and the refreshed
  [verification.md](verification.md)).
- **Economic result:** not verified. No fixed-seed 365-day run was executed or committed, so no
  runtime profitability claim is made. Source-derived arithmetic is recorded in
  [11-profit-repeatability.md](11-profit-repeatability.md).

### Implementation status (2027-01-02)

All F-GEN-01..F-GEN-13 are **Implemented and verified** by the regression suite in
`tests/unit/generator-entity-readiness.test.ts` (plus the existing
`tests/unit/r45-agent3-due-date.test.ts` and `tests/unit/final-assets-infrastructure.test.ts`).
Resolved highlights: the year-aware overdue clock, post-mutation power-bucket refresh, 30-day
generator wear, dispose power-seam rebuild, failed-generator recovery hint, condition-proportional
generator capacity, bounded asset dates, transfer-switch prerequisite disclosure, refuel capacity
basis, flood-protection expiry, pasture gating scoped to fence/gate, and storm-damage asset ids in
the notice.

## Fixed persona

| Setting | Value |
|---|---|
| Seed | `gen-audit-2026-12-29` |
| Ruleset | `standard` |
| Opening scenario | default catalog opening farm (`buildStartingState(loadCatalogBundle())`), `yearIndex 0`, `day 1`, opening cash `10_000_000` cents |
| Horizon | two 365-day crop years (730 days), first year 365 days |
| Evidence class | `source-verified` only; **runtime-probed: not performed** |

## Evidence classes used

- `source-verified` — read and re-derived from current `src/` and `lat.md/`.
- `committed-artifact` — none relied on for current status.
- `runtime-probed` — none (no probe authorization given).
- `historical` — prior audit IDs (F-G1, F-01, F-02, F-03, F-05) cross-checked, not re-used as current status.

## Stage results

| # | Stage | Result |
|---|---|---|
| 1 | Identity, registration and discovery | Fully functional |
| 2 | Inspection and condition decay | Partially functional |
| 3 | Night failure and notices | Partially functional |
| 4 | Field blocking and work gating | Partially functional (generator gates power, not field work; pasture over-block) |
| 5 | Build, repair and condition restoration | Partially functional |
| 6 | Interaction with the enterprise it serves | Partially functional |
| 7 | Storm, flood and weather damage | Fully functional (low caveat) |
| 8 | Observation and alerts | Partially functional |
| 9 | NAV, write-down and scoring | Partially functional |
| 10 | Failure modes and recovery | Partially functional |
| 11 | Profit, invariants and repeatability | Partially functional (economic result not verified) |

## Findings

| ID | Severity | Summary |
|---|---|---|
| F-GEN-01 | High | Overdue inspection clock double-counts a full year; a timely annual inspection becomes 365 days overdue and carries 0.73 risk in year 2 |
| F-GEN-02 | High | Generator health mutations do not refresh `power.availabilityFactor`; opt-in parity invariant rejects repair/inspection during an outage |
| F-GEN-03 | Medium | Generator condition has no routine wear or use-based decay; condition stays 100 absent failure or weather |
| F-GEN-04 | Medium | `dispose_infrastructure_asset` removes the generator asset but leaves its 20 kW / 100 L in the power seam |
| F-GEN-05 | Medium | Failed-generator recovery surfaces the wrong enabling tool (`refuel_generator` / `settle_power_export`) instead of `repair_infrastructure_asset` |
| F-GEN-06 | Medium | `generatorInfrastructureFactor` is binary, so condition 21–100 has no capacity effect despite the "decaying" claim |
| F-GEN-07 | Low | `get_infrastructure_status` computes `daysUntilDue` with a year-blind, non-negative formula, disagreeing with `infrastructureDaysUntilDue` |
| F-GEN-08 | Low | `assertInfrastructureState` does not bound inspection/failure days or registered year |
| F-GEN-09 | Low | Registered generator installs kW/fuel only (`grantAutoTransfer: false`); status does not disclose the `buy_automation` prerequisite |
| F-GEN-10 | Low | `refuel_generator` tank cap is fixed at the auto-transfer profile's 200 L, ignoring a registered generator's 100 L / combined 300 L basis |
| F-GEN-11 | Low | Flood protection for infrastructure assets ignores `floodProtectionActive` (`throughDay`/year) that machines and structures use |
| F-GEN-12 | Medium | `validatePastureAssignment` blocks pasture on any failed asset, including a farm-wide failed generator |
| F-GEN-13 | Low | `STRUCTURE_STORM_DAMAGE` notice reports counts, not damaged asset ids |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-registration.md](01-identity-registration.md)
- [02-inspection-condition.md](02-inspection-condition.md)
- [03-night-failure-notices.md](03-night-failure-notices.md)
- [04-field-blocking.md](04-field-blocking.md)
- [05-build-repair.md](05-build-repair.md)
- [06-enterprise-interaction.md](06-enterprise-interaction.md)
- [07-storm-flood-weather.md](07-storm-flood-weather.md)
- [08-observation-alerts.md](08-observation-alerts.md)
- [09-nav-scoring.md](09-nav-scoring.md)
- [10-failure-recovery.md](10-failure-recovery.md)
- [11-profit-repeatability.md](11-profit-repeatability.md)

## Scope guardrails

The audit stays on the `generator` infrastructure asset and the service it provides. The
`generator_auto_transfer` automation purchase is treated as the companion switch/generation asset
that the prompt explicitly names, not as the subject of this audit. Machinery, buildings, storage,
crops and security are followed only where a generator action reaches them.
