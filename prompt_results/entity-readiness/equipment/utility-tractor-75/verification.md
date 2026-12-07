# Verification — Utility tractor (75 hp)

## Method

Source-first audit of the current tree at `/workspace/farmer-bench`. I read the entity's catalog row, the machinery engine and Night system, acquisition, calibration, fuel pricing, repair, configure and auction registries, scheduler capability gates, scoring and invariants. `lat.md` was used only as design intent; the source was treated as truth. No source, test, catalog, config or `lat.md` file was modified.

## Sources read

- `src/farmbench/catalog/data/equipment.json` (utility tractor row and starting fleet)
- `src/farmbench/catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/equipment-acquisition.ts`
- `src/farmbench/engine/fuel-pricing.ts`
- `src/farmbench/engine/calibration.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/storage-logistics.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`, `scheduler/capacity.ts`, `scheduler/index.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery/hire-contractor.ts`
- `src/farmbench/engine/scoring.ts`, `state/invariants.ts`, `ledger.ts`, `effects.ts`
- `lat.md/machinery-labor.md` (design intent only)

## Evidence classes used

- **source-verified:** all material claims.
- **committed-artifact:** none used.
- **runtime-probed:** none.
- **historical:** none.

## Claims not verified

- Actual 365-day profitability or repeatability of a full season.
- RNG-dependent breakdown and auction outcomes for a specific seed.
- That the automatic Night lay-up ever drives cash negative in a real scenario (the absence of a guard is verified; the outcome is scenario-dependent).
- Exact economic ranking of used vs new vs lease.

## Runtime probes not performed

`bun test`, the full check chain, a live model provider and a public-dispatcher probe were all intentionally not run (no authorisation in the brief). No runtime success is claimed anywhere in this audit.

## Prior-audit items checked

| Item | Status in current source |
|------|--------------------------|
| COMMON-06 (recommendationId schema) | Resolved per prompt; `fallbackArgKeysFor` cited, not re-reported |
| COMMON-08 (silent lay-up no-op) | Resolved: `lay_up_machine` returns explicit codes and posts 8,500¢ (`machinery-logistics.ts:1441-1574`) |
| Invariants only at effect/tick boundaries | Resolved: `applyEffects` asserts invariants (`effects.ts:115`) and the dispatcher runs them on post-invoke state |
| F-EQ-02 (odometer realism-only) | Resolved: `applyMachineOdometer` runs in the unconditional Night pass (`machinery-system.ts:672-674`) |
| Caller price / double NAV / unwired lay-up / missing auction fee | Resolved for the cited paths; the NAV-at-mint mismatch (UT-03) is a distinct, current issue |
| F-EQ-03 (30 kph switch-only) | Remains open; re-confirmed by `travelSpeedKphFor` (`machinery.ts:790-801`) |

## Uncertainties

- The prompt's "5 L reserve" is on the machine tank, not the yard tank; recorded as an interpretation, not a defect.
- The "6 exposures" cap could not be found under any name; recorded as an absence (`UT-01`) rather than a definitive design violation.
