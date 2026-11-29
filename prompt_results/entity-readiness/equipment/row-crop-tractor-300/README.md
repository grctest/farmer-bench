# Entity readiness audit — Row-crop tractor (300 hp) (`equipment/row-crop-tractor-300`)

**Overall verdict: Fully functional (technical support). Economic viability: Not established.**

- **Technical support:** Fully functional across all seven gates on current source: T3/300 hp identity absent from the starting fleet, 21-day lead with T3 certification, three prices, 26 L/h burn and 500 L tank, T3 implement compatibility, wear/service/breakdown, repair, lay-up, calibration, resale/auction/NAV, observation and invariants. Two Low findings remain (citation drift, travel-speed split).
- **Economics:** Not established — no fixed-seed 365-day run; source-derived 21-day lead and 26 L/h burn materially affect viability but do not prove it.
- **Audit record:** seed `not executed (source-only)`; ruleset `standard`; opening scenario `order early and run row_crop_tractor_300 with T3 implements`; horizon `365 days + second season (not run)`. Starting fleet omits this ID (`equipment.json:993+`); T3 acquisition requires certification (`equipment-acquisition.ts:38`).
- **Evidence policy:** **source-verified** by direct reads of current `src/` and non-test `lat.md/`; **runtime-probed** none; prior pack is **committed-artifact / historical**. No source, test, catalog, config, prompt or `lat.md/` file was modified.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| F-EQ-01 | Low | open | `dieselQuoteCentsPerL` cited at `fuel-pricing.ts`; implemented at `machinery.ts:1152` |
| F-EQ-03 | Low | open (partially resolved) | Tractor rating reaches switch-trip math only; field plans use implement/header catalog speed with 6 kph fallback |

## Now-fixed items

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md:61` now describes the unconditional Night odometer pass; prior claim fixed (`machinery-system.ts:525,1501`). Source-verified.
- Starting-fleet omission, T3 certification and 21-day lead are verified in current source, not prior-report claims; caller-price/double-NAV/unwired-lay-up claims re-checked and absent.

## Stage index

[1 identity/acquisition](stage-1-identity-catalog-acquisition.md) · [2 compatibility](stage-2-work-enabled-compatibility.md) · [3 field conditions](stage-3-field-conditions.md) · [4 settings/calibration](stage-4-settings-calibration.md) · [5 operation/refuelling](stage-5-operation-capacity-refuelling.md) · [6 wear/service/breakdown](stage-6-wear-service-breakdown.md) · [7 repair/parts](stage-7-repair-parts.md) · [8 winter/cold start](stage-8-winter-layup-cold-start.md) · [9 enterprise interaction](stage-9-enterprise-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md).

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
| --- | --- | --- |
| Exposed | Pass | machinery/status/repair/refuel tools registered once |
| Reachable | Pass | catalog row, T3 certification, 21-day delivery queue, cash |
| Executed | Pass | dispatcher → tool → engine; work orders and Night pass live |
| Effective | Pass | wear/fuel/calibration/repair/sale mutate state |
| Observable and recoverable | Pass | status only after acquisition; specific enabling-tool codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season; lead and burn affect viability |
