# Verification - Pull-type sprayer (60 ft)

## Method

Source-first audit: prompt + brief -> lat.md intent -> direct source reads tracing each stage tool -> schema -> handler -> engine mutation -> Night/tick -> observation -> ledger/NAV -> invariants. No `lat` CLI, no runtime probe.

## Sources read (direct)

- `src/farmbench/catalog/data/equipment.json`, `catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `calibration.ts`, `crop-operations.ts`, `application-constraints.ts`, `work-windows.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`, `agronomy-spray-efficacy.ts`, `bees.ts`, `scenario.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `field-work.ts`, `work-order-label-checks.ts`, `registry-work-order-activation.ts`, `registry-work-order-planting.ts`, `scheduler.ts`

## Evidence classes used

- **source-verified** for every cited line/symbol. No runtime-probed or historical claims.

## Claims not verified

- Fixed-seed profitability including over-application/overlap cost.
- Second-year persistence of calibration and residue (reasoned, not run).
- The exact meaning of the RTK-OVERLAP caveat: I could not reproduce "charged unconditionally"; current source charges it inside the overdue branch and only without the RTK kit. Recorded as S60-03 with that uncertainty.

## Runtime probes not performed

No `bun test`, no check chain, no live provider, no dispatcher probe.

## Prior-audit / prompt-note items checked

| Item | Status |
|---|---|
| COMMON-06 / COMMON-08 / invariants / F-EQ-02 | Resolved (see bulk-tank verification). |
| Spray calibration/inventory/label seam | Resolved: over-application consumes persisted chemical, efficacy is haircut, label/PHI/REI/plant-back/pollinator gates are live. |
| RTK-OVERLAP | Remains open; see S60-03. |
| DRAIN-ID | Remains open: drain keyed to an id substring (S60-02). |

## Uncertainties

- Line numbers are from this checkout.
- I did not exhaustively read every sprayer-hygiene path; the drain and label seams were the priority.
