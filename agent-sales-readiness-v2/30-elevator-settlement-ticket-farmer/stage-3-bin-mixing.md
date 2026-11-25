# Stage 3 — Bin mixing

The suspected dead seam is fixed: `binGradeAfterMixing` is called on the live settlement path, mixing dockage posts to cash, and the origin bin id survives haul so a wet/dry mix can be detected rather than silently segregated.

## What works

- `binGradeAfterMixing` (`engine/elevator.ts:700`, with `BIN_GRADE_LADDER`) is called at `tools/registry/logistics.ts:1049` with `moistureSpreadPts` computed from co-stored lots sharing `originStructureId ?? storageStructureId` (`:990-1018`). [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- `binMixingDockageCents` is called at `:1108-1112` and its result is folded into `extraDockageCents` (`:1159-1160`) and posted to cash (`:1181-1204`).
- `applyHaulWorkOrder` (`engine/crop-haul.ts:62-91`) now preserves `harvestReport`, `moisturePct` and `originStructureId`, so the spread scan uses the true source bin rather than the destination `elevator` structure.
- `settlementTicket` carries `mixingDockageCents` (`:1234-1244`) and the result reports `moistureSpreadPts` and `binMixingDockageCents` (`:1323-1324`).

## What is broken or missing for an AI agent

- The grade downgrade uses only the moisture spread; other quality differences between mixed lots (grade, test weight, cracked pct) are not inputs, so a clean/dirty mix of equal moisture never downgrades. (F-03)
- `moistureSpreadPts` is rounded to 0.1 (`logistics.ts:1018`) before being passed to the ladder; small but real mixing risk can round away.
- No observation field surfaces `binMixingRisk` before the agent books a haul, so mixing prevention is not discoverable. (F-04)

## How to fix

1. Extend the mixing input to a bounded quality spread (grade ladder distance, test weight, cracked pct) and pass unrounded spread where practical.
2. Add `binMixingRisk` and source-bin id to `saleableLots` so the agent can avoid mixing before hauling.
3. Add a seeded wet/dry mix test asserting a lower grade and lower cash than the segregated control.

## Evidence

`elevator.ts:700`; `logistics.ts:990-1018,1049,1108-1112,1159-1160,1181-1204,1234-1244,1323-1324`; `crop-haul.ts:62-91`. Probe unavailable (EIO).
