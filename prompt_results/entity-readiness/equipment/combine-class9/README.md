# Entity readiness audit — Combine (class 9) (`equipment/combine-class9`)

## Overall verdict

**Fully functional** on technical support (all seven gates source-verified); **Partially functional** on economics — not established, no fixed-seed 365-day run. Two Low findings; one prior item fixed.

## Persona and evidence basis

Acquire the absent-from-fleet `combine_class9` (T2, 24M new / 12.6M used / 540k lease, 35-day lead) early, run high-capacity harvest with 45 L/h from a 700 L tank and 420 bu loads; concave 4–20 mm / fan 600–1200 rpm / speed ≤8 kph, 365-day calibration, service/repair/lay-up/sale. Seed not probed. No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified** (current `src/` and non-test `lat.md/`), **committed-artifact**, **runtime-probed: none**, **historical**.

## Stage index

[1 identity/acquisition](stage-1-identity-catalog-acquisition.md) · [2 headers/compatibility](stage-2-work-enabled-compatibility.md) · [3 field conditions](stage-3-field-conditions.md) · [4 settings/calibration](stage-4-settings-calibration.md) · [5 operation/refuelling](stage-5-operation-capacity-refuelling.md) · [6 wear/service/breakdown](stage-6-wear-service-breakdown.md) · [7 repair/parts](stage-7-repair-parts.md) · [8 winter/cold start](stage-8-winter-layup-cold-start.md) · [9 storage/handling](stage-9-enterprise-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md).

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | machinery/configure/calibration/refuel/status tools registered once |
| Reachable | Pass | T2 catalog row absent from fleet; 35-day lead enforced by buy handler |
| Executed | Pass | dispatcher → handler → engine; Night `applyCombineLoss` live |
| Effective | Pass | rotor/dockage/mismatch losses write graded lot |
| Observable and recoverable | Pass | status + observations; specific enabling-tool codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | lead + 45 L/h burn affect viability; no runtime season |

## Top findings

- **F-EQ-01 [Low]** `dieselQuoteCentsPerL` cited at `fuel-pricing.ts`; implemented at `engine/machinery.ts#dieselQuoteCentsPerL:1152`.
- **F-EQ-03 [Low]** Combine catalog rating reaches switch-trip math only; field plans use header-row speed with 8 kph ceiling.

## Now-fixed items

- **F-EQ-02 RESOLVED:** unconditional Night odometer pass documented and sourced (`machinery-system.ts:525`).
- Prior "acquisition tank not stamped" claim does not reproduce: `catalogFuelStamp` stamps the 700 L tank.
