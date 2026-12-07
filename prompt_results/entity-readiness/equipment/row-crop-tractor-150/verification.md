# Verification — Row-crop tractor (150 hp)

## Method

Source-first audit of the current tree. Catalog row, machinery engine/Night system, acquisition, calibration, fuel pricing, repair, configure, auction, scheduler gates, scoring and invariants were read directly. `lat.md` was design intent only. Nothing outside the output directory was modified.

## Sources read

- `src/farmbench/catalog/data/equipment.json` (150 hp tractor, implementing rows, starting fleet)
- `src/farmbench/catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `fuel-pricing.ts`, `calibration.ts`, `scenario.ts`, `crop-completion.ts`, `storage-logistics.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`, `scheduler/capacity.ts`, `scheduler/index.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery/hire-contractor.ts`
- `src/farmbench/engine/scoring.ts`, `state/invariants.ts`, `ledger.ts`, `effects.ts`
- `lat.md/machinery-labor.md` (intent only)

## Evidence classes used

- source-verified: all material claims.
- committed-artifact, runtime-probed, historical: none.

## Claims not verified

- 365-day profitability/repeatability.
- RNG breakdown/auction outcomes for a seed.
- Whether automatic lay-up actually drives cash negative.
- The economic ranking of used vs new vs lease.

## Runtime probes not performed

No `bun test`, check chain, model provider or dispatcher probe. No runtime success is claimed.

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 | Resolved per prompt; not re-reported |
| COMMON-08 | Resolved: explicit lay-up codes + one 8,500¢ line (`machinery-logistics.ts:1441-1574`) |
| Invariants at boundaries | Resolved: `applyEffects` asserts (`effects.ts:115`) |
| F-EQ-02 | Resolved: odometer in unconditional Night pass (`machinery-system.ts:672-674`) |
| Caller price / double NAV / unwired lay-up / auction fee | Resolved for cited paths; RC150-03 is distinct and current |
| F-EQ-03 | Remains open (`travelSpeedKphFor`, `machinery.ts:790-801`) |

## Uncertainties

- The 6-exposure cap could not be found under any name; recorded as an absence.
- The "5 L reserve" is a machine-tank pickup floor, not a yard-tank floor.
