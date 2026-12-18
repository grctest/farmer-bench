# Stage 3 - Bin mixing

Question: *does mixing lots with different qualities change the ticket grade or price, or is it cosmetic?*

Verdict: **Partially functional.** Mixing really changes the settlement grade and price (probe: `US No. 1 -> sample`, `460c -> 391c/bu`), and Night storage shrink also prices the moisture spread. But the dedicated bin-mixing dockage line is never charged: `binMixingDockageCents` has no caller, and the observation previews a dockage percentage the ticket does not levy.

Design-doc basis: `lat.md/crop-operations.md` (Hauling and storage), `lat.md/marketing-channels.md` (Elevator and freight), `lat.md/events-markets.md` (Markets and prices).

## Evidence matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | Yes | `settle_elevator`, `get_observation` (`binMixingDockagePct` when the slice survives) |
| Reachable | Yes | dispatched settlement |
| Executed | Yes | probe `bin-mixing` (control vs co-origin mate at 24% moisture) |
| Effective | Yes for grade, **No** for the named dockage | grade ladder + 15% price cut; no `bin_mixing_dockage` ticket line |
| Observable | Partial | preview field exists but is pruned by the sales budget (F-01) and does not match settlement |
| Settled/durable | Partial | the downgrade is persisted at Night (`settlementGradeAfterStorage`) and priced at sale; the dockage helper is dead |
| Repeatable/economical | Yes | deterministic from lot provenance + moisture |

## Trace

- Tool/schema: `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1403-2166`), `get_observation`.
- Handler: moisture spread is resolved at `logistics.ts:1682-1713` from lots sharing `originStructureId ?? storageStructureId`; `effectiveGrade = binGradeAfterMixing(effectiveGrade, moistureSpreadPts)` at `logistics.ts:1742`.
- Engine mutation: `src/farmbench/engine/elevator.ts#binGradeAfterMixing` (`elevator.ts:845-862`; `<=2pts` unchanged, `>5pts` sample, otherwise one rung down `BIN_GRADE_LADDER`); `src/farmbench/engine/elevator.ts#binMixingDockageCents` (`elevator.ts:364-381`) is a parallel calculator with **zero** callers outside its own module.
- Night caller: `src/farmbench/engine/market-system.ts:712-716` applies `settlementGradeAfterStorage(agedGrade, spreadPct)` (`src/farmbench/engine/elevator.ts#settlementGradeAfterStorage`, `elevator.ts:1167-1173`) and persists the regraded lot; `src/farmbench/engine/drying.ts#grainNightShrinkLoss` (`drying.ts:726`) adds `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts:1217-1223`) through `binMixingSpoilageLoss`.
- Persisted state/invariants: grade is written on the lot at Night; no mixing-dockage record exists.
- Observation/alert: `src/farmbench/engine/observe-views-slices.ts#elevatorDockagePreview` (`observe-views-slices.ts:334-389`) computes `binMixingDockagePct` with the same 0.04/pt, 0.25 cap formula as `binMixingDockageCents`, and its comment claims it "mirrors the elevator settlement dockage math".
- Ledger/NAV: the grade change moves the quote through `settledLotPriceCents`; no separate mixing posting.

## Probe evidence (`seed 1`, `bun /tmp/opencode/elevator-probe.ts bin-mixing`)

```
control {code OK, grade "US No. 1", price 460, cashDelta 460000, spread 0}
mixed   {code OK, grade "sample",  price 391, cashDelta 391000, spread 10,
         ticketLines: [{gross 460000}, {grade_discount -69000}]}
```

The mixing downgrade is real and expensive (69,000c here), but the ticket contains no `bin_mixing_dockage` line - the entire effect is booked through the grade ladder.

## What works

- A moisture spread above 2 pts takes the bin down the grade ladder at both sale and Night storage; the grade is persisted, so the downgrade survives to the next sale.
- Night shrink prices the same spread through `binMixingSpoilageShare`, and a segregated bin pays nothing.
- The settled lot grade is engine-derived from provenance, not a caller label.

## What is broken or missing

1. **F-08 (Medium)** - `binMixingDockageCents` is published but has no live caller; the observation previews a mixing dockage the ticket never charges, so an agent recomputing the ticket cannot reconcile the preview to cash.
2. The preview and settlement use different formulas for the same phenomenon (a dockage share vs a grade ladder + haircut), so they can disagree in direction as well as size.
3. `binGradeAfterMixing` maps any grade outside `BIN_GRADE_LADDER` (e.g. `malting`, `feed`, `heat_damaged`, `dry`) straight to `sample` once the spread exceeds 2 pts; that is a very sharp cliff for specialty lots and is not disclosed in the preview.

## How to fix

- Pick one authority. Either feed `binMixingDockageCents` into the settlement ticket as a real reconciled line (and keep the grade ladder for Night storage), or delete the preview field and replace it with the actual grade-ladder outcome (current -> next grade, estimated haircut) from `binGradeAfterMixing`.
- Publish the grade ladder and the >5 pts sample rule in the observation so the agent can anticipate it.
- Add a regression that the preview's predicted cents equal the ticket line for a mixed lot.

## Regression scenarios

- Positive: for a mixed lot, preview mixing dockage equals the ticket's mixing line (or the preview shows the exact grade transition) and the cash delta equals the ticket net.
- Negative: a segregated bin (spread 0) shows zero mixing everywhere and settles at the un-downgraded grade.
