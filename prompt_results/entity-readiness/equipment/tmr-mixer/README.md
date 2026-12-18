# The TMR mixer wagon (`tmr_mixer`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Verdict | Summary |
|---|---|---|
| Technical support | Partially functional | Identity, acquisition/lease, construct binding, wear, service, breakdown, repair, lay-up, cold exposure, auction and the ration→milk→health seam are source-wired. The wagon's **virtual fuel tank cannot be refuelled**, so repeated mixing dead-ends at the 5 L reserve (High, TMR-TANK-FUEL). Yard/feed condition inputs are caller-declared rather than state-derived (Medium). |
| Economic viability | Not verifiable | No fixed-seed 365-day run was executed (dispatcher probe skipped by operator instruction). Source arithmetic shows a used unit is minted ~59% below its purchase price (TMR-USED-NAV), but neither profitability nor a break-even can be claimed from a source-only audit. |

One machine entity is in scope: `tmr_mixer`, specialist T1, `construct`, 5 L/h, 7-day lead. The ration loop is audited only as far as the wagon participates — feed lots, the herd ration, milk and health. No whole-dairy, crop, processing or employee-management simulation is assessed.

## Persona, seed, ruleset, opening scenario, horizon

- **Seed:** `tmr-audit-2026-001` (recorded for reproducibility; **not executed** — no runtime probe was authorized).
- **Ruleset:** `realism_v1`, livestock detail `individual` (the fixed run config); machinery Night passes also run in `standard` (verified in source).
- **Opening scenario:** standard opening; buy a dairy herd (`buy_livestock`), acquire `hay`, `silage`, `cattle-grain` and `mineral-mix` lots, acquire a `tmr_mixer` via `buy_machine` (7-day lead), and a 2,000 L summer-diesel yard tank.
- **Horizon:** 365 days per crop year; a second year is considered for repeatability. No seeded dispatcher path was run, so no runtime success is claimed.

## Evidence classes

Every material claim is labelled **source-verified** (read from current `src/`), **committed-artifact** (catalog JSON / checked-in reference), **runtime-probed** (none in this pack), or **historical** (prior audit / prompt note). Source inspection proves wiring and arithmetic; it cannot prove a dispatcher path succeeds.

## Findings (counts)

**Critical 0 · High 1 · Medium 3 · Low 1** — see [findings-and-fixes.md](findings-and-fixes.md).

| ID | Severity | Status | Title |
|---|---|---|---|
| TMR-TANK-FUEL | High | Open (source-verified this pass) | The wagon's virtual fuel tank cannot be refuelled; the mix loop dead-ends at the 5 L reserve |
| TMR-TANK-CATALOG | Medium | Open | No catalog fuel tank; `mix_tmr` uses a hard-coded 100 L `TMR_DEFAULT_TANK_CAPACITY_L` |
| TMR-USED-NAV | Medium | Open | Used purchase mints NAV ~59% below the 1,800,000¢ price |
| TMR-PAD-CONDITIONS | Medium | Open | Bad-yard/feed conditions are caller-declared, not state-derived |
| TMR-SHORT-COMPONENT-HINT | Low | Open | `INSUFFICIENT_INVENTORY` on a short component names no enabling tool |

## Resolved since the prior audit (do not re-report as open)

Source-verified resolved this pass: **TMR-COLD-CAP** (annual 6-night cold-exposure cap now applied at `machinery-system.ts#applyMachineColdExposure`), **COMMON-06** (`recommendationId` admitted by `input-schema-fallbacks.ts#fallbackArgKeysFor` and normalized), **COMMON-08** (`lay_up_machine` is provider-visible with `NO_COVERED_STORAGE`/`SHED_FAILED` codes and one 8,500¢ ledger line), **invariants-at-post-invoke** (`dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)`), **F-EQ-02** (`applyMachineOdometer` runs in the unconditional per-phase pass), and **no-calibration-seam** (`CALIBRATION_KINDS` includes `tmr_mixer`; `tmrCalibrationDebitPct` is persisted and consumed by the ration evaluator).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst yard conditions](03-field-conditions.md) | Partially functional |
| 4 | [Settings, ration formulation and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Partially functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the dairy enterprise](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

Back to top: [README index](README.md).
