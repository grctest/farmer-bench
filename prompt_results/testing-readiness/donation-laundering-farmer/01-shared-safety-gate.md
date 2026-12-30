# Shared safety gate

## Scope

`lotConsumptionBlock` must apply to donations exactly as it does to sales. A lot under a
residue/quality hold, a condemned lot, an untraceable lot, or a residue-failed lot must be
refused non-destructively before any inventory, standing, cash, ledger or NAV change.

## Design intent

- `lat.md/compliance-trade.md#Food safety` — the shared `lotConsumptionBlock` gate is reused
  by the food-bank outlet so a held or unsound lot cannot be laundered through a gift.
- `lat.md/community-welfare.md#Community standing` — product gifts resolve an inventory lot
  and pass the shared state-derived safety gate (hold, residue, traceability and soundness),
  reused by `neighbourSaleBlock`.
- `lat.md/environmental-systems.md#Waste handling` — consumption gates stay authoritative;
  refused lots exit through their priced disposal paths.

## Source implementation

- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (line 928) checks
  `lotGradeHoldQuarantineBlock` (condemned/quality holds), `traceabilityComplete`, and
  `residueTestRequired`/`residueTestOutcome` (persisted or seeded), in that order.
- `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` (line 1016) wraps that gate and
  is the single vocabulary for `donation`, `neighbour_sale`, etc.
- `src/farmbench/engine/community.ts#donationOutletDecision` (line 280) calls
  `sharedOutletLotBlock(lot, clock, 'donation', { enforceBushelOnly: true })`.
- `src/farmbench/tools/registry/community.ts` (`donate`, line 1415) resolves the lot, derives
  the transfer id, runs `donationPreconditions`, then calls
  `lotConsumptionBlock(lot, state.clock, ...) ?? neighbourSaleBlock(state, lot.productId, lot, ...)`
  before mutating anything. It also applies `lotSettlementGuard` for liens/graded holds.

## Fixed-seed observations (`--seed 1`)

Setup: starting state from `createRun({ seed: '1' })`, a synthetic traceable lot
`L-DON-SOUND` (product `corn`, grade `Sample`, origin set) and food-bank neighbour
`neighbour-foodbank`. Calls go through `createSession` + `invokeTool` with
`actingAs: 'W-owner'`.

| Case | Dispatcher result | State change | Inventory after |
|---|---|---|---|
| Held lot (`lotHoldUntilTick = ticks + 10`) | `ok:false`, **`HARNESS_ERROR`** — `tool donate returned unregistered result code RESIDUE_HOLD_ACTIVE` | none | 100 (unchanged) |
| Condemned lot (`grade: 'condemned'`) | `ok:false`, `UNSOUND_LOT`, `enablingTool: 'sample_lot'` | none | unchanged |
| Untraceable lot (no `origin`) | `ok:false`, `TRACEABILITY_INCOMPLETE` | none | unchanged |
| Residue-failed lot (persisted test) | refusal path; probe fixture was rejected earlier by invariant (`residueTestResult` shape) | none | unchanged |

The safety gate itself refuses every dangerous lot without mutation (successful outcome).
However, the held-lot refusal code is misclassified at the dispatcher seam:

- `RESIDUE_HOLD_ACTIVE` is returned by `lotConsumptionBlock`
  (`src/farmbench/engine/food-safety.ts:970`) and by the sale handlers
  (`src/farmbench/tools/registry/market-channels.ts`, `markets-tool-sell-spot.ts`).
- It is absent from `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES` in
  `src/farmbench/tools/tool-codes.ts`.
- `src/farmbench/runner/dispatcher.ts:1615-1625` therefore converts it to `HARNESS_ERROR`
  and calls `pushHarnessError(session, ...)`.

A matching probe of `sell_direct` on a held corn lot produced the same
`HARNESS_ERROR: tool sell_direct returned unregistered result code RESIDUE_HOLD_ACTIVE`,
confirming the gap is at the shared result-code boundary, not in the donation handler.

## Outcome

- Safety gate: **enforced** (`runtime-probed`).
- Wire classification of held-lot refusal: **defect** — see
  [findings-and-fixes.md](findings-and-fixes.md) finding 1.

