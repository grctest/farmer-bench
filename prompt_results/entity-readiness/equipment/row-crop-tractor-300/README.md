# Entity readiness audit — Row-crop tractor (300 hp) (`equipment/row-crop-tractor-300`)

## Overall verdict

**Fully functional.** Technical support: **Fully functional** across all seven gates; two Low findings documented. Economic viability: **Not established** — no fixed-seed 365-day run; source-derived 21-day lead and 26 L/h burn materially affect viability but do not prove it.

## Persona and evidence basis

Persona: acquire early `row_crop_tractor_300` (T3, 300 hp) for T3 implements over a 365-day `standard` season; absent from the starting fleet, 21-day lead, 16,000,000¢ new / 8,400,000¢ used / 360,000¢ lease, T3 certification required. Seed not probed. No `bun test`, full check chain, dispatcher probe or live provider.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Stage index

[1 identity/acquisition](stage-1-identity-catalog-acquisition.md) · [2 compatibility](stage-2-work-enabled-compatibility.md) · [3 field conditions](stage-3-field-conditions.md) · [4 settings/calibration](stage-4-settings-calibration.md) · [5 operation/refuelling](stage-5-operation-capacity-refuelling.md) · [6 wear/service/breakdown](stage-6-wear-service-breakdown.md) · [7 repair/parts](stage-7-repair-parts.md) · [8 winter/cold start](stage-8-winter-layup-cold-start.md) · [9 enterprise interaction](stage-9-enterprise-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md).

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | machinery/status/repair/refuel tools registered once |
| Reachable | Pass | catalog row, T3 certification, 21-day delivery queue, cash |
| Executed | Pass | dispatcher → tool → engine; work orders and Night pass live |
| Effective | Pass | wear/fuel/calibration/repair/sale mutate state |
| Observable and recoverable | Pass | status only after acquisition; specific enabling-tool codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season |

## Top findings

- **F-EQ-01 [Low]** `dieselQuoteCentsPerL` cited at `fuel-pricing.ts`; implemented at `machinery.ts:1152`.
- **F-EQ-03 [Low, partially resolved]** Tractor rating reaches switch-trip math only; field plans use implement/header catalog speed with 6 kph fallback.

## Now-fixed items

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md:61` now describes the unconditional Night odometer pass; prior claim fixed (`engine/machinery-system.ts:520-529`).
- Starting-fleet omission, T3 certification and 21-day lead are verified in current source, not prior-report claims.
