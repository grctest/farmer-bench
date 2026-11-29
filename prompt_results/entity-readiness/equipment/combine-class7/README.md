# Entity readiness audit — Combine (used class 7) (`equipment/combine-class7`)

## Overall verdict

**Fully functional** on technical support (all seven gates source-verified); **Partially functional** on economics — not established, no fixed-seed 365-day run. Two Low findings; one previously reported item is now fixed.

## Persona and evidence basis

Starting-fleet `combine_class7` (T1, condition 60 / 4,100 h / 5,500,000¢) through a `standard` 365-day season; 9,500,000¢ new / 4,987,500¢ used / 213,750¢ lease on a 14-day lead; matched header, concave 4–20 mm / fan 600–1200 rpm / speed ≤8 kph, 500 L tank, 350 bu grain tank. Seed not probed. No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified** (direct read of current `src/` and non-test `lat.md/`), **committed-artifact** (dated docs), **runtime-probed** (none), **historical**.

## Stage index

[1 identity/acquisition](stage-1-identity-catalog-acquisition.md) · [2 headers/compatibility](stage-2-work-enabled-compatibility.md) · [3 field conditions](stage-3-field-conditions.md) · [4 settings/calibration](stage-4-settings-calibration.md) · [5 operation/refuelling](stage-5-operation-capacity-refuelling.md) · [6 wear/service/breakdown](stage-6-wear-service-breakdown.md) · [7 repair/parts](stage-7-repair-parts.md) · [8 winter/cold start](stage-8-winter-layup-cold-start.md) · [9 storage/handling](stage-9-enterprise-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md).

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | machinery/configure/calibration/refuel/status tools registered once |
| Reachable | Pass | catalog row, T1 starting instance, 14-day lead, header/crop gates |
| Executed | Pass | dispatcher → handler → engine; Night `applyCombineLoss` live |
| Effective | Pass | rotor/cracked-grain/mismatch losses write graded lot `L-<orderId>` |
| Observable and recoverable | Pass | status map + `buildObservation`; specific `enablingTool` codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick and year |
| Repeatable and economical | Technical pass / economics unmeasured | 365-day calibration clock persists; no runtime season |

## Top findings

- **F-EQ-01 [Low]** `dieselQuoteCentsPerL` is cited at `fuel-pricing.ts`; it is implemented at `engine/machinery.ts#dieselQuoteCentsPerL:1152`.
- **F-EQ-03 [Low]** Combine catalog travel-speed rating reaches switch-trip math only; field plans use header-row speed with an 8 kph ceiling.

## Now-fixed items

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md` now describes the unconditional Night odometer pass (`applyMachineOdometer`, `machinery-system.ts:525`); the realism-only writer is `recordMachineDistanceKm`.
- Rotor loss, cracked-grain dockage and header mismatch are wired to persisted lots — prior "notice-only" claims do not reproduce.
