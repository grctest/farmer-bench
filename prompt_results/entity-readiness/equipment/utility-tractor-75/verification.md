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

## Enhancement pass

Re-read the current `src/farmbench` machinery engine/system, acquisition, configure, repair, auction, logistics and contractor registries, plus `lat.md/machinery-labor.md`, and re-derived every UT finding. Fixed setup for any runtime claim: seed 42, current ruleset, "standard diversified farm", 365 days; **runtime not re-probed** (no bun test, harness, provider or lat CLI was run).

What was re-verified (source-verified):
- `applyMachineColdExposure` (`machinery-system.ts:2534-2611`) still has no annual exposure cap; `machineColdExposureLossPct` is still capped at 8%/night (`machinery.ts:1525-1542`).
- `applyMachineLayUp` still hard-codes `automatic = true` (`machinery-system.ts:2405`) and posts 8,500¢ with no cash check (`:2457-2474`), while the tool path checks cash (`machinery-logistics.ts:1485-1491`).
- New machine `resaleValueCents: costCents` (`tools/registry/machinery.ts:1163-1181`) versus the 25% appraisal haircut (`machinery.ts:565-580`, `:1765`); scoring sums `resaleValueCents` (`scoring.ts:574-577`).
- `checkMachineConfigure` still only refuses under-power (`machinery.ts:896-910`).
- Four helper functions remain module-private (`machinery-system.ts:1166,2323,2404,2614`).
- `dieselQuoteCentsPerL` at `machinery.ts:1329`; `COLD_WEAR_MULTIPLIER = 4` at `machinery.ts:181`.
- Contractor hauling/trucking remain recorded-only (`hire-contractor.ts:60-64`, `:1162-1165`).

What could not be settled from source: the actual seasonal condition loss and cash outcome of an unstored tractor or an automatic lay-up (weather- and shed-dependent), and any 365-day profitability result. The prompt's six-exposure cap is not stated in `lat.md`; only its absence from source is verified.

Queries used: `grep` for `applyMachineColdExposure|machineColdExposureLossPct|applyMachineLayUp|COLD_WEAR_MULTIPLIER|MACHINE_LAY_UP_COST_CENTS|resaleValueCents|RECORDED_ONLY_CONTRACTOR_SERVICES|lienSaleGuard` (tractor scope), plus direct reads of the cited line ranges.

Evidence-class summary: source-verified for all dispositions; committed-artifact 0; runtime-probed 0; historical 0.
