# Entity readiness audit — Combine (used class 7) (`equipment/combine-class7`)

## Overall verdict

**Fully functional.** Technical support: **Fully functional** across all seven gates; two Low findings documented. Economic viability: **Not established** — no fixed-seed 365-day run; rotor/cracked-grain losses and rock damage are source-derived only.

## Persona and evidence basis

Persona: run the starting-fleet `combine_class7` (T1 combine, condition 60 / 4,100 h / 5,500,000¢ resale) through a 365-day `standard` season; 9,500,000¢ new / 4,987,500¢ used / 213,750¢ lease on a 14-day lead, matched header, concave 4–20 mm / fan 600–1200 rpm / speed ≤8 kph, 500 L tank, 350 bu grain tank. Seed not probed. No `bun test`, full check chain, dispatcher probe or live provider.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Stage index

[1 identity/acquisition](stage-1-identity-catalog-acquisition.md) · [2 headers/compatibility](stage-2-work-enabled-compatibility.md) · [3 field conditions](stage-3-field-conditions.md) · [4 settings/calibration](stage-4-settings-calibration.md) · [5 operation/refuelling](stage-5-operation-capacity-refuelling.md) · [6 wear/service/breakdown](stage-6-wear-service-breakdown.md) · [7 repair/parts](stage-7-repair-parts.md) · [8 winter/cold start](stage-8-winter-layup-cold-start.md) · [9 storage/handling](stage-9-enterprise-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md).

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | machinery/configure/calibration/storage tools registered once |
| Reachable | Pass | catalog row, T1 fleet instance, 14-day lead, header/crop gates |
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
- Rotor-loss, cracked-grain and header-mismatch mechanics are wired at settlement — source-verified.
