# Entity readiness audit — Combine (class 9) (`equipment/combine-class9`)

## Overall verdict

**Fully functional.** Technical support: **Fully functional** across all seven gates; two Low findings documented. Economic viability: **Not established** — no fixed-seed 365-day run; the 35-day lead and 45 L/h burn are source facts, not an economic result.

## Persona and evidence basis

Persona: acquire early `combine_class9` (T2 combine, 420 bu tank) for high-capacity harvest; absent from the starting fleet, 35-day lead, 24,000,000¢ new / 12,600,000¢ used / 540,000¢ lease, T2 certification, matched header, concave/fan/speed windows, 700 L tank. Seed not probed. No `bun test`, full check chain, dispatcher probe or live provider.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Stage index

[1 identity/acquisition](stage-1-identity-catalog-acquisition.md) · [2 headers/compatibility](stage-2-work-enabled-compatibility.md) · [3 field conditions](stage-3-field-conditions.md) · [4 settings/calibration](stage-4-settings-calibration.md) · [5 operation/refuelling](stage-5-operation-capacity-refuelling.md) · [6 wear/service/breakdown](stage-6-wear-service-breakdown.md) · [7 repair/parts](stage-7-repair-parts.md) · [8 winter/cold start](stage-8-winter-layup-cold-start.md) · [9 storage/handling](stage-9-enterprise-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md).

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | machinery/configure/calibration/storage tools registered once |
| Reachable | Pass | catalog row, T2 certification, 35-day delivery, header/crop gates |
| Executed | Pass | dispatcher → tool → engine; harvest settlement live |
| Effective | Pass | graded bushels, losses and grain inventory change from state |
| Observable and recoverable | Pass | status, loss notices, specific enabling-tool codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season |

## Top findings

- **F-EQ-01 [Low]** `dieselQuoteCentsPerL` cited at `fuel-pricing.ts`; implemented at `machinery.ts:1152`.
- **F-EQ-03 [Low, partially resolved]** Combine catalog rating reaches switch-trip math only; field plans use header/implement catalog speed with a fallback.

## Now-fixed items

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md:61` now describes the unconditional Night odometer pass; prior claim fixed (`engine/machinery-system.ts:520-529`).
- Starting-fleet omission, T2 certification and 35-day lead are source-verified, not prior-report claims.
