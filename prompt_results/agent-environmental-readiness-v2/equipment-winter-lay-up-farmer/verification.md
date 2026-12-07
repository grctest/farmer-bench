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
