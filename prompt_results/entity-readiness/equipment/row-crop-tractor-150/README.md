# Entity readiness audit — Row-crop tractor (150 hp) (`equipment/row-crop-tractor-150`)

## Overall verdict

**Fully functional.** Technical support: **Fully functional** across all seven gates on current source; two Low findings documented. Economic viability: **Not established** — no fixed-seed 365-day dispatcher run; costs are source-derived.

## Persona and evidence basis

Persona: acquire/run `row_crop_tractor_150` (T2, 150 hp) for T2 planters, cultivators and grain movement over a 365-day `standard` season; new 7,000,000¢ / used 3,675,000¢ / lease 157,500¢ with a 7-day lead; T2 acquisition requires a saved `equipment_training` certification. Seed not probed. No `bun test`, full check chain, dispatcher probe or live provider.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Stage index

Stages 1–12: [identity/acquisition](stage-1-identity-catalog-acquisition.md), [compatibility](stage-2-work-enabled-compatibility.md), [field conditions](stage-3-field-conditions.md), [settings/calibration](stage-4-settings-calibration.md), [operation/refuelling](stage-5-operation-capacity-refuelling.md), [wear/service/breakdown](stage-6-wear-service-breakdown.md), [repair/parts](stage-7-repair-parts.md), [winter/cold start](stage-8-winter-layup-cold-start.md), [enterprise interaction](stage-9-enterprise-interaction.md), [resale/auction/NAV](stage-10-resale-auction-nav.md), [failure modes](stage-11-failure-modes-recovery.md), [profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md).

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | machinery/status/repair/refuel tools registered once |
| Reachable | Pass | catalog load, T2 certification gate, 7-day lead, cash/delivery |
| Executed | Pass | dispatcher → tool → engine; work orders and Night pass live |
| Effective | Pass | wear/fuel/calibration/repair/sale mutate state |
| Observable and recoverable | Pass | status, alerts, specific enabling-tool codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season |

## Top findings

- **F-EQ-01 [Low]** `dieselQuoteCentsPerL` cited at `fuel-pricing.ts`; implemented at `machinery.ts:1152`.
- **F-EQ-03 [Low, partially resolved]** Tractor catalog travel rating reaches switch-trip math only; field plans now use implement/header catalog speed with a 6 kph fallback.

## Now-fixed items

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md:61` now correctly describes the unconditional Night odometer pass; prior "realism_v1-only" claim is fixed (`engine/machinery-system.ts:520-529`).
- Prior caller-price, double-NAV, unwired lay-up and auction-fee claims re-checked and absent.
