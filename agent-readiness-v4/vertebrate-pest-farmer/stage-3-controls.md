# Stage 3 — Controls

Control profiles must carry cost, coverage, efficacy and persistence.

## Intended behavior

`lat.md/precision-agronomy.md#Vertebrate pests` lists the control catalog.

## What works now (source-verified)

- `WILDLIFE_CONTROLS` profiles remain in `src/farmbench/engine/wildlife.ts`, with `controlEfficacy` decay (`:222-242`) and economic threshold decisions (`:244-288`).

## What is broken or missing now

- No structural break found in this stage; control catalog is reachable via `install_wildlife_control`.

## Exact fixes

1. None.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
