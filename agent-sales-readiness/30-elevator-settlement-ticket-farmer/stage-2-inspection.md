# Stage 2 — Inspection

The question is whether `inspectionDefectReveal` fires on a defective lot and changes what the elevator sees. **Partly:** the helper has a real production caller and its dockage is posted to cash, but it is opt-in behind `inspect=true`, it only downgrades by a fixed 2% dockage share, and it never changes the grade used for pricing — so an agent that sends `inspect` away, or that expects the grade to move, will mis-price the ticket.

## What works

- `inspectionDefectReveal` (`src/farmbench/engine/elevator.ts:590-648`) is imported and called in the live `settle_elevator` handler (`src/farmbench/tools/registry/logistics.ts:22,833-845`) when `input['inspect'] === true`, using the seeded `events` stream, the real lot id, paid bushels and the state day. [[lat.md/marketing-channels#Elevator and freight]]
- The rate is state-derived and can only rise: `0.03 + max(0, moisture−15)*0.01 + (held>48?0.02:0) + min(0.5, cracked)*0.2`, capped at 0.5 (`elevator.ts:622-631`), and the dockage is `quantityBu * price * INSPECTION_DEFECT_DOCKAGE_SHARE` with share 0.02 (`elevator.ts:574,640-646`).
- The revealed dockage is real cash: `inspectionDockage` (`logistics.ts:846`) enters `extraDockageCents` (`:855-856`) and the `adjustment` (`:870`) posted as `cash` credit / `marketing` debit (`:874-893`); it also appears as a line on the ticket (`:932`) and in `data.inspectionDefect` (`:995-1003`).
- A revealed defect emits a named `INSPECTION_DEFECT` notice (`logistics.ts:949-963`), so the downgrade is not silent. [[lat.md/compliance-trade#Records and logbooks]]

## What is broken or missing for an AI agent

- **F-04 — inspection is opt-in and does not change the grade.** `effectiveGrade` is fixed at `logistics.ts:724` from `suspect ? 'sample' : lot.grade`, before the reveal at `:833`; it is reused by `settledPricing` (`:757-759`), `gradeDiscountFromPriceCents` (`:850`) and `data.grade` (`:981`). The reveal returns only `dockageCents` (`elevator.ts:577-582`), which never feeds back into `effectiveGrade`; the persona's "defect changes the grade the elevator sees" expectation is false.
- **F-05 — the defect rate is starved on the live path.** The elevator lot produced by `applyHaulWorkOrder` (`crop-haul.ts:62-76`) has `wetHoldingHours` undefined and no `harvestReport`, so `logistics.ts:840-841` passes `0` for both held hours and cracked pct; the rate collapses to `0.03 + max(0,moisture−15)*0.01` (3–8% for typical harvested moisture), and the `held`/`cracked` amplifiers can never fire.
- No read tool exposes a pre-settlement inspection preview or the computed `defectRate`; the agent cannot know whether `inspect=true` will pay before committing, and `data.inspectionDefect` only reports after settlement.
- Setting `inspect=false` (the default) is indistinguishable in observability from a clean lot: no notice, no dockage and no `inspectionDefect` field (`logistics.ts:995-996`).

## How to fix

1. Compute the reveal before `effectiveGrade`, and on `revealed === true` downgrade `effectiveGrade` one step on `GRADE_DISCOUNTS`/`BIN_GRADE_LADDER` so the new grade flows into `settledLotPriceCents` and the ticket price, not just a flat 2% dockage.
2. Preserve `wetHoldingHours` and `harvestReport.crackedGrainPct` through `applyHaulWorkOrder` (`crop-haul.ts:62-76`) so the documented wet/long-held/cracked rate amplifiers are reachable.
3. Add a read-only `get_inspection_quote lotId` tool that calls `inspectionDefectReveal` with state-derived inputs and returns the rate and potential dockage, plus an `inspectionRequired` observation alert for suspect lots.

## Evidence

Source-verified: `engine/elevator.ts:574,577-582,590-648`; `tools/registry/logistics.ts:724,757-759,833-846,850,874-893,932,949-963,981,995-1003`; `engine/crop-haul.ts:62-76`; `engine/market-sale-paths.ts:22-37`. Unit coverage exists for the helper alone (`tests/unit/engine/storage-transaction-depth.test.ts:140-167`), not for a grade-changing live settlement; no `--seed 1` elevator probe was run.
