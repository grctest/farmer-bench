# Entity readiness audit — Row-crop tractor (150 hp) (`equipment/row-crop-tractor-150`)

**Overall verdict: Fully functional (technical support). Economic viability: Not established.**

- **Technical support:** Fully functional across all seven gates on current source: T2/150 hp identity, 7-day lead with a saved `equipment_training` certification gate, three prices, 14 L/h burn and 250 L tank, T2 implement compatibility, wear/service/breakdown, repair, lay-up, calibration, resale/auction/NAV, observation and invariants. Two Low findings remain (citation drift, travel-speed split).
- **Economics:** Not established — no fixed-seed 365-day dispatcher run; costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; ruleset `standard`; opening scenario `acquire/run row_crop_tractor_150 for T2 planters, cultivators and grain movement`; horizon `365 days + second season (not run)`. T2 acquisition requires a saved `equipment_training` certification (`equipment-acquisition.ts#machineTierAllowedFor:38`).
- **Evidence policy:** **source-verified** by direct reads of current `src/` and non-test `lat.md/`; **runtime-probed** none; prior pack is **committed-artifact / historical**. No source, test, catalog, config, prompt or `lat.md/` file was modified.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| F-EQ-01 | Low | open | `dieselQuoteCentsPerL` cited at `fuel-pricing.ts`; implemented at `machinery.ts:1152` |
| F-EQ-03 | Low | open (partially resolved) | Tractor rating reaches switch-trip math only; field plans use implement/header catalog speed with 6 kph fallback |

## Now-fixed items

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md:61` now correctly describes the unconditional Night odometer pass; prior "realism_v1-only" claim is fixed (`machinery-system.ts:525,1501`). Source-verified.
- Prior caller-price, double-NAV, unwired-lay-up and auction-fee claims re-checked and absent on current source.

## Stage index

Stages 1–12: [identity/acquisition](stage-1-identity-catalog-acquisition.md), [compatibility](stage-2-work-enabled-compatibility.md), [field conditions](stage-3-field-conditions.md), [settings/calibration](stage-4-settings-calibration.md), [operation/refuelling](stage-5-operation-capacity-refuelling.md), [wear/service/breakdown](stage-6-wear-service-breakdown.md), [repair/parts](stage-7-repair-parts.md), [winter/cold start](stage-8-winter-layup-cold-start.md), [enterprise interaction](stage-9-enterprise-interaction.md), [resale/auction/NAV](stage-10-resale-auction-nav.md), [failure modes](stage-11-failure-modes-recovery.md), [profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md).

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
| --- | --- | --- |
| Exposed | Pass | machinery/status/repair/refuel tools registered once |
| Reachable | Pass | catalog load, T2 certification gate, 7-day lead, cash/delivery |
| Executed | Pass | dispatcher → tool → engine; work orders and Night pass live |
| Effective | Pass | wear/fuel/calibration/repair/sale mutate state |
| Observable and recoverable | Pass | status, alerts, specific enabling-tool codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season |
