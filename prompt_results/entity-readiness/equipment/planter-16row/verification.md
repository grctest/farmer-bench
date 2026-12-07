# Verification - Planter (16-row)

## Method

Source-first audit: prompt + brief -> lat.md intent -> direct source reads tracing each stage tool -> schema -> handler -> engine mutation -> Night/tick -> observation -> ledger/NAV -> invariants. No `lat` CLI, no runtime probe.

## Sources read (direct)

- `src/farmbench/catalog/data/equipment.json`, `catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `calibration.ts`, `crop-completion.ts`, `crop-operations.ts`, `scenario.ts`, `physics.ts`, `work-windows.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-order-activation.ts`, `registry-work-orders.ts`, `scheduler.ts`

## Evidence classes used

- **source-verified** for every cited line/symbol. No runtime-probed or historical claims.

## Claims not verified

- Fixed-seed profitability and the 9 ac/h window advantage versus breakdown exposure.
- Second-year persistence of calibration/compaction (reasoned, not run).
- Primary-observation coverage of width/capacity (low confidence; flagged Low).

## Runtime probes not performed

No `bun test`, no check chain, no live provider, no dispatcher probe.

## Prior-audit / prompt-note items checked

| Item | Status |
|---|---|
| COMMON-06 / COMMON-08 / invariants / F-EQ-02 | Resolved (see bulk-tank verification for the same evidence). |
| planter stand/options and planter-opt | Resolved: completion reads the bound planter calibration stamp. |
| NEW-CAL-DEBT | Does not apply to `planter_16row`: not in the starting fleet and purchase stamps `planter`. |
| CAP-OBS / USED-BASIS | CAP-OBS remains Low; used basis consistent. |

## Uncertainties

- Line numbers are from this checkout.
- Whether `clean_implement` was intentionally retired is undocumented; I report it as an unconsumed seam.
