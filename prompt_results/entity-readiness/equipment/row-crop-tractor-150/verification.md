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

## Enhancement pass (2026-12-08)

Re-verified every finding and every material stage claim against current source. No runtime probe; no `bun test`, harness, provider or lat CLI was run. Fixed setup if runtime is ever used: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

What was re-verified (source-verified):

- RC150-01: `applyMachineColdExposure` (`machinery-system.ts:2534-2611`) still has no annual exposure cap; only the `1/(1+n×0.25)` decay (`:2579-2582`) and a per-year counter reset (`:2574-2577`). `machineColdExposureLossPct` still caps one night at 8% (`machinery.ts:1525-1542`).
- RC150-02: `automatic = true` (`machinery-system.ts:2405`) and the 8,500¢ post with no cash check (`:2457-2474`); `MACHINE_LAY_UP_COST_CENTS = 8_500` (`:2318`). No non-negative-cash invariant; `lending-night.ts:108` covers negative cash from the operating line.
- RC150-03: mint stamp `costCents` for new units (`tools/registry/machinery.ts:1163-1181`), NAV from `resaleValueCents` (`scoring.ts:574-577`), quote via `realisticResaleValueCents` (`machinery.ts:565-580,1765,1773-1778`). Corrected scope: the opening fleet stamps the catalog anchor (`scenario.ts:590-635`) and the opening 150 hp unit quotes at ~427,500¢ against 3,800,000¢ NAV.
- RC150-04: `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`), refusal (`machinery.ts:842-854`), no seeded worker or `operatorQualifiedTiers` (`scenario.ts:762-811`), certificate via `manage_workforce(action:'certify')` (`workforce.ts:1117-1124`).
- RC150-05: `:1166`, `:2323`, `:2404`, `:2614` are still private functions inside `machinery-system.ts`; `createMachinerySystem` (`:259`) and `MACHINE_LAY_UP_COST_CENTS` (`:2318`) are the exported ones.
- RC150-06: `dieselQuoteCentsPerL` (`machinery.ts:1329-1360`); fuel-pricing owns the constants and delivery math (`fuel-pricing.ts:21-55`).
- RC150-07: `checkMachineConfigure` (`machinery.ts:832-961`), minimum-power gate only (`:896-910`).
- RC150-08: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`), consumed at `machinery-system.ts:449-451` (also `inputs.ts:1005`, `registry-livestock.ts:1804`).
- RC150-09: recorded-only set (`hire-contractor.ts:60-64`), lot/bushel validation (`:786-829`), echoed haul fields (`:1166-1174`), expense-only post (`:1085-1097`).
- Stage 12 arithmetic: the used-unit paper loss was understated; `realisticResaleValueCents` applies the 0.75 haircut after hours/age, so the used 150 hp unit at 3,675,000¢ mints at ~1,522,500¢ (a ~59% paper loss), not ~2.0M¢ / ~45%. Stage 12 was corrected in place.

What could not be re-verified: the same runtime items as above (profitability, RNG outcomes, whether automatic lay-up drives cash negative in a real run, economic ranking). These are marked "runtime not re-probed" and keep their original evidence class.

Queries used: `read` on `machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `scenario.ts`, `scoring.ts`, `state/invariants.ts`, `transaction-friction.ts`, `fuel-pricing.ts`, `hire-contractor.ts`, `tools/registry/machinery.ts`, `catalog/data/equipment.json`; `grep` for `applyMachineColdExposure|machineColdExposureLossPct|applyMachineLayUp|MACHINE_MAX_COLD|exposureCount`, `dieselQuoteCentsPerL|YARD_TANK_CAPACITY_L|FUEL_TANK_RESERVE_L`, `COLD_WEAR_MULTIPLIER`, `USED_MACHINE_SALE_HAIRCUT_PCT|appraisalResaleCents`, `operatorQualifiedTiers`, `equipment_training`, `row_crop_tractor_150`, `machineSaleQuoteCents|machineBookValueCents`, `export function (repairDowntimeDays|...|machineHoursUntilService)`.

Evidence-class summary of the enhancement pass: source-verified for every re-checked claim; committed-artifact for catalog literals; runtime-probed none; historical none. Counts: 8 confirmed, 1 corrected, 0 invalidated, 0 new.
