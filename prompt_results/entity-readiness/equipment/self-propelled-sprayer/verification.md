# Verification — Self-propelled sprayer

## Method

Source-first audit of the current tree. I read the sprayer catalog row and starting fleet, machinery engine and Night system, acquisition, calibration, application constraints, fuel pricing, repair, configure, auction, field-work spray registry, scheduler certification gates, scoring and invariants. `lat.md` was design intent only. Nothing outside the output directory was modified.

## Sources read

- `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `fuel-pricing.ts`, `calibration.ts`, `application-constraints.ts`, `scenario.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`, `scheduler/index.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery/hire-contractor.ts`, `field-work.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/engine/observe-alerts.ts`, `scoring.ts`, `state/invariants.ts`, `ledger.ts`, `effects.ts`
- `lat.md/machinery-labor.md`, `lat.md/crop-operations.md` (intent only)

## Evidence classes used

- source-verified: all material claims.
- committed-artifact, runtime-probed, historical: none.

## Claims not verified

- 365-day profitability/repeatability.
- RNG breakdown/auction outcomes.
- Whether automatic lay-up drives cash negative in a real run.
- Exact handler lines for every PHI/REI/plant-back/buffer and bee-hazard gate; the registered spray description states they are hard gates and `application-constraints.ts` owns the constraint math, but not every call site was traced.
- A mid-pass chemical-empty path (booking-time inventory check was verified).

## Runtime probes not performed

No `bun test`, check chain, model provider or dispatcher probe. No runtime success is claimed.

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 | Resolved per prompt; not re-reported |
| COMMON-08 | Resolved (`machinery-logistics.ts:1441-1574`) |
| Invariants at boundaries | Resolved (`effects.ts:115`) |
| F-EQ-02 | Resolved (`machinery-system.ts:672-674`) |
| Over-application/overlap notice-only | Resolved: `applyCalibrationConsequences` posts `crop_protection` waste and `SPRAYER_UNCALIBRATED` (`machinery-system.ts:1232-1262`) |
| RTK-OVERLAP | Remains open per prompt caveat; source shows the RTK kit removes the overlap share (`machinery-system.ts:1214-1217`) |
| F-EQ-03 | Remains open (`machinery.ts:790-801`) |

## Uncertainties

- The 6-exposure cap could not be found under any name; recorded as an absence.
- "5 L reserve" is a machine-tank pickup floor.
