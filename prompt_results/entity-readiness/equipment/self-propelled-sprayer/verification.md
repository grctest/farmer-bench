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

## Enhancement pass

Re-verified every material finding against the current tree (read/grep only; no bash, no test run, no dispatcher probe; runtime not re-probed).

- **Re-verified (source-verified):** SPS-01 (`machinery-system.ts:2534-2611`, `machinery.ts:1525-1542`), SPS-02 (`machinery-system.ts:2404-2474`), SPS-03 (`tools/registry/machinery.ts:1163-1181`, `machinery.ts:565-580`, `:1765`), SPS-04 (`equipment-acquisition.ts:38-50`, `tools/registry/machinery.ts:959-974`, `equipment.json:192`), SPS-05 (`machinery-system.ts:1166,2404,2534,2614`), SPS-06 (`machinery.ts:1329`), SPS-07 (`machinery.ts:181`, `machinery-system.ts:449-451`).
- **Corrected:** none. **Invalidated:** none. **New:** none.
- **Could not be re-verified:** runtime economics, RNG auction outcomes, and whether the unguarded Night lay-up actually drives cash negative in a live run; these remain source-derived only.
- **Queries used:** grep `ColdExposure|MAX_COLD`, `applyMachineLayUp|layUpRequested`, `dieselQuoteCentsPerL`, `winterDiesel`, `laidUp`, `COLD_WEAR_MULTIPLIER`, `sprayerOverapplyPct|overlapWastePct`; direct reads of the cited ranges in `machinery-system.ts`, `machinery.ts`, `calibration.ts`, `equipment-acquisition.ts`, `tools/registry/machinery.ts` and `catalog/data/equipment.json`.
- **Evidence-class summary:** all enhancement-pass claims are source-verified; committed-artifact, runtime-probed and historical: none.
- **Line drift noted:** cited ranges moved (e.g. `applyMachineColdExposure` now ends at `:2611`; the old `:2323` in SPS-05 is now `MACHINE_LAY_UP_COST_CENTS` at `:2318`); stage documents were left unchanged because no stage verdict or material claim is wrong.
