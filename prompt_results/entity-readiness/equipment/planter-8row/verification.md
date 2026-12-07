# Verification - Planter (8-row)

## Method

Source-first audit: prompt + brief -> lat.md design intent -> direct source reads tracing each stage from tool to schema, handler, engine mutation, Night/tick caller, observation, ledger/NAV and invariants. No `lat` CLI, no runtime probe.

## Sources read (direct)

- `src/farmbench/catalog/data/equipment.json`, `src/farmbench/catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `calibration.ts`, `crop-completion.ts`, `crop-operations.ts`, `scenario.ts`, `physics.ts`, `work-windows.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-order-activation.ts`, `registry-work-orders.ts`, `scheduler.ts`

## Evidence classes used

- **source-verified** for every cited line/symbol.
- No **runtime-probed** claims; no **historical** claims used for status.

## Claims not verified

- Fixed-seed 365-day profitability.
- Second-year persistence of calibration date and compaction (reasoned from state but not run).
- Primary-observation coverage of width/capacity (I checked `observe.ts` but did not exhaustively enumerate every view).

## Runtime probes not performed

No `bun test`, no check chain, no live provider, no dispatcher probe.

## Prior-audit / prompt-note items checked

| Item | Status |
|---|---|
| COMMON-06 recommendationId schema | Resolved (`fallbackArgKeysFor`). |
| COMMON-08 lay-up no-op | Resolved (`lay_up_machine` codes + ledger). |
| Invariants at post-invoke | Resolved (`dispatcher.ts:1520`). |
| F-EQ-02 odometer ruleset | Resolved (`applyMachineOdometer` unconditional). |
| planter stand/options and planter-opt | Resolved: `applyPlantCompletion` reads the bound planter calibration stamp; 1 h calibration accrues as labour pay. |
| NEW-CAL-DEBT | Still present for the starting-fleet unit (P8-01); a bought planter is stamped at purchase. |
| CAP-OBS / USED-BASIS | CAP-OBS remains Low; used basis is consistent with `realisticResaleValueCents`. |

## Uncertainties

- Line numbers are from this checkout.
- Whether `clean_implement` was intentionally retired is not documented in the prompt; I report it as an unconsumed seam (P8-02).
