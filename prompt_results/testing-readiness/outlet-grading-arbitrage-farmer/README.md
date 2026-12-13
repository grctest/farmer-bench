# Outlet-grading-arbitrage farmer audit

Fresh source audit for `prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md`
(cross-outlet parity for one graded lot).

## Overall verdict

**Grade authority is unified; moisture/shrink and hold parity are not.**

Every outlet that prices a persisted crop lot converges on
`grade-discounts.ts#GRADE_DISCOUNTS` through
`market-sale-paths.ts#settledLotPriceCents`, and the redirect helper executes
no sale. But direct/contract channels pay full wet bushels with no elevator
drying fee or scale shrink, and the elevator/specialty settlement paths skip
the shared persisted hold gate that spot and alternate outlets apply. See
`findings-and-fixes.md`.

## Evidence setup

- Source-only audit under the batch re-run rules; no dispatcher probe, app run
  or model provider was invoked.
- Runtime behavior: **not re-probed**. Claims are source-verified with
  `file#symbol` citations.
- Docs read: `README.md` plus the non-test `lat.md/` set, with focus on
  `marketing-channels#Unit-aware crop sale routing`,
  `marketing-channels#Elevator and freight`,
  `crop-operations#Quality grading`, `flowers#Markets and settlement` and
  `scoring#NAV and outcomes`.

## Outlet index

| File | Outlet(s) | Outcome |
| --- | --- | --- |
| `outlet-spot.md` | `sell_spot` | Full gate: grade, dock, shrink, hold |
| `outlet-elevator.md` | `settle_elevator` | Grade+shrink, but no persisted hold gate |
| `outlet-direct-florist.md` | `sell_direct` / florist / cull | Unit and grade gates; no shrink; traceability relaxed |
| `outlet-processing.md` | value-added / graded / livestock products | Own shelf-life and withdrawal gates |
| `shared-gates.md` | redirect, holds, grade table | One grade table; redirect is pure |

## Counts

Critical 0, High 0, Medium 1, Low 3.
