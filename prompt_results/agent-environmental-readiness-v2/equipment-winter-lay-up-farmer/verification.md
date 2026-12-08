# Verification

## What was verified

- `lay_up_machine`, `unlay_machine` registration, schemas, cash checks, dry-run and postings.
- `MACHINE_LAY_UP_COST_CENTS`, `MACHINE_LAY_UP_NOTICE`.
- `applyMachineLayUp`, `layUpProtectionActive`, `layUpCoverActive`, `coveredShedForNightLayUp` and the
  cold-exposure Night pass, including their call sites.
- Dispatch refusal `MACHINE_LAID_UP` and its `unlay_machine` enabling tool.
- Shed capacity (3,000 sq ft, 200 per implement).
- Absence of a lay-up-specific profit lens.

## What was not verified

- No runtime probe, model provider, `bun test` or check chain.
- Actual per-season cash/NAV outcome of auto lay-up versus manual lay-up.
- Real dispatcher path success for any tool.

## Queries used (scoped to `src/farmbench`, include `*.ts`)

- `winter_diesel|warm|winterDiesel|lay_up_machine|refuel_machine`
- `laidUp|LAYED_UP|LAY_UP|laid up|laid-up`
- `machineLaidUpForYear`
- `applyMachineLayUp|applyMachineColdExposure|applyFuelColdNotice`
- `SHED_SQ_FT_PER_IMPLEMENT`
- `unlay_machine|unlay`

## Evidence summary

Source-verified lines above. No committed artifact for the lay-up profit question. The positive evidence is a
complete, reversible, priced storage loop; the negative evidence is the unguarded automatic spend and the
capacity/cap bounds.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, runtime not re-probed.

## Enhancement pass

Re-derived every material claim against current source; runtime not re-probed.

- Re-verified (source-verified): `applyMachineLayUp` (`src/farmbench/engine/machinery-system.ts:2404-2474`), `MACHINE_LAY_UP_COST_CENTS`/`MACHINE_LAY_UP_NOTICE` (`:2318`, `:2321`), the literal `automatic = true` and dead request branch (`:2405`, `:2408-2421`, `:2425`), shed resolution (`:2389-2402`), protection/cover predicates (`:2351-2381`), cold exposure (`:2534-2611`), cold-loss formula (`src/farmbench/engine/machinery.ts:1525-1542`), freezing predicate and countdown (`machinery.ts:1426-1437`), tool cash guard/ledger/preview (`src/farmbench/tools/registry/machinery-logistics.ts:1485-1491`, `:1500-1511`, `:1513-1551`), unlay (":1664-1717"), dispatch refusal (`src/farmbench/engine/scheduler/machine-capability.ts:173-184`), status projection (`src/farmbench/tools/registry/machinery.ts:685-768`), shed constants (`src/farmbench/engine/infrastructure-assets.ts:148`, `src/farmbench/engine/scenario.ts:129-135`), cash invariant (`src/farmbench/engine/state/invariants.ts:210-215`), structure-reference invariant (`:720-729`), `COLD_WEAR_MULTIPLIER` (`src/farmbench/engine/machinery.ts:181`, consumed `machinery-system.ts:450`), and the cold-start lens (`src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014`).
- Corrected: F5's cap binds only summer-fuel machines (winter diesel tops out at 4 points/night); F7's claim that all prompt symbols are unrelated is wrong for `COLD_WEAR_MULTIPLIER`.
- New: NEW-01 (the tool's `ALREADY_LAID_UP` guard ignores through-year cover, so a second charge is possible while protection is active).
- Not verified: the per-season cash/NAV outcome of auto versus manual lay-up, and the "storage pays" arithmetic - runtime not re-probed, no committed artifact.
- Queries used: `COLD_WEAR_MULTIPLIER` and `sellAutomationAsset|workWindowGateForOrder` (include `*.ts`, path `src/farmbench`); direct reads of the machinery engine, machinery registry and logistics files, invariants and scenario.
- Evidence-class summary: 7 original findings - 5 confirmed, 2 corrected, 0 invalidated; 1 new; all source-verified. No runtime-probed or committed-artifact claims were added.
