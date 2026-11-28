# Chicken farmer (layers / broilers) — agent-readiness v6

**Overall verdict: Partially functional.** Technical support is largely live (one provider-visible `manage_poultry`, hatchery/layer Night passes with a live owner-only caller, calibrated timing constants that fit the 365-day horizon, state-derived egg quality, shared sale gate). The loop is partially functional because the incubator cap forces multi-batch flow, care actions are split across tool names, registered-vs-unregistered egg accrual is hidden, and there is no dedicated poultry withdrawal status. **Economic viability is not verifiable** from a source-only audit.

**Audit date:** 2026-11-28 (re-run against current source; prior folder dated 2026-11-27 was stale). **Recorded run settings for evidence:** seed 1, `standard` ruleset, opening scenario = default livestock-enabled farm, horizon = 365 days. **No dispatcher or model run was executed** (no operator authorization), so no finding is labelled runtime-probed.

**Evidence classes:** source-verified (direct current-source read), committed-artifact (dated reference), runtime-probed (none), historical (prior audit only).

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Orientation](stage-1-orientation.md) | Partially functional | CHK-03, CHK-04 |
| 2 | [Acquisition](stage-2-acquisition.md) | Fully functional | — |
| 3 | [Setup](stage-3-setup.md) | Partially functional | CHK-02, CHK-04 |
| 4 | [Daily care](stage-4-daily-care.md) | Partially functional | CHK-03 |
| 5 | [Health and breeding](stage-5-health-and-breeding.md) | Partially functional | CHK-05 |
| 6 | [Production](stage-6-production.md) | Fully functional | — |
| 7 | [Harvest and sale](stage-7-harvest-and-sale.md) | Fully functional | — |
| 8 | [Profit](stage-8-profit.md) | Not verifiable (runtime) | CHK-01 |

## Findings summary (5 active)

| ID | Severity | Finding |
|---|---|---|
| CHK-01 | High | No fixed-seed layer/broiler-only margin; reference unprofitable (committed-artifact) |
| CHK-02 | Medium | 500-egg incubator cap forces five-batch broiler flow |
| CHK-03 | Medium | Care actions split across tool names; enum wider than one handler table |
| CHK-04 | Medium | Registered vs unregistered egg accrual is hidden state |
| CHK-05 | Low | No dedicated poultry withdrawal/standstill status tool |

Full detail with exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Verification method: [verification.md](verification.md).

## Now-fixed / resolved since prior audit
No prior CHK finding was resolved; all five were re-verified as still present in current source. Recently fixed generic gaps that this persona depends on were re-confirmed live: caller-forged husbandry `skill` is now ignored via `engine/routine-husbandry.ts#routineOperatorSkill` (remediation-state, v4 wave 1), and the single `engine/livestock-sale-gate.ts#livestockSaleGate` plus `engine/livestock-value.ts#removeHeadAndValue` now govern every livestock outlet (v4 remediation sweep).
