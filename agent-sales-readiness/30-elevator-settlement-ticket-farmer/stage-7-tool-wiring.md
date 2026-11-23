# Stage 7 — Tool wiring

The question is whether `settle_elevator` is exposed, reachable and settled through the dispatcher rather than returning a notice. **Yes for the lot path:** it is registered once, phase-gated, schema-addressable and posts real ledger entries; the caveats are a notice-only calculator branch, a work-order activation prerequisite, and a stale schema key for an unregistered haul-booking tool.

## What works

- `settle_elevator` is defined in `logisticsToolEntries` (`src/farmbench/tools/registry/logistics.ts:555-1014`, `name`/`action` at `:557-559`, `phase:'M/A/E'` at `:560`) and that array is spread once into the canonical registry (`src/farmbench/tools/registry.ts:57,141`); no duplicate name exists. [[lat.md/tool-domains#Registry groups]]
- Argument reachability is real: `input-schema-fallbacks.json` maps `tools.settle_elevator` to keys including `lotId`, `lot_id`, `quantityBu`, `priceCentsPerBu`, `discountCents`, `dryingCents` and `inspect`, and `toolArgSchema` (`src/farmbench/tools/input-schema-fallbacks.ts`) supplies best-effort types; `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`) enforces them at dispatch. [[lat.md/tool-domains#Schema fallbacks]]
- The dispatcher rejects mutations outside interactive phases (`PHASE_NOT_ALLOWED`, [[lat.md/simulation#Phase clock]]), and `settle_elevator`'s `M/A/E` gate is consistent with that.
- The lot path mutates state: it throws `UNKNOWN_LOT`/`NOT_AT_ELEVATOR` for invalid input (`logistics.ts:578-595`), prices from the engine quote (`:624-764`), posts through `sellSpotLot` and two dockage/queue postings (`:858-919`), updates buyer reputation via `recordSaleReputation` (`:894`), and returns `code:'OK'` with a ticket (`:965,1009-1010`).
- Caller-price rejection is enforced and tested: `callerPrice` is never used for `price` (`:624,764`), `ignoredArgs` reports it (`:975`), and the committed engine-exploit probe `src/farmbench/validity/engine-exploits.ts:162-174` asserts a 1e9 caller mark cannot beat the market cap.

## What is broken or missing for an AI agent

- **F-06 — a mutating-named tool has a no-op branch.** Without `lotId`, `settle_elevator` returns `code:'OK'`, a caller-derived `settlementCents` and `calculator:true` (`logistics.ts:566-577`) with unchanged state; the tool description (`:561-562`) advertises this but the status vocabulary in [[lat.md/tool-domains#Result codes]] does not distinguish it from a settled `OK`.
- **F-09 — haul is a work order, not an immediate move.** `haul_load` (`logistics.ts:280-473`) requires a same-day `schedule_delivery` (`:345-363`, `SLOT_REQUIRED`) and returns `enablingTool:'activate_work_order'` (`:454`); the lot only becomes `storageStructureId:'elevator'` after `applyHaulWorkOrder` (`src/farmbench/engine/crop-completion.ts:1351-1352`, `crop-haul.ts:62-76`) completes the activated order. Calling `settle_elevator` too early returns `NOT_AT_ELEVATOR` (`:585-595`).
- **F-08 — stale schema key.** `schedule_haul_booking` appears in `input-schema-fallbacks.json` but has no tool registration in `src/farmbench/**/*.ts`; the live helper `scheduleHaulBooking` (`logistics.ts:202`) is reached only from `sell_spot` (`src/farmbench/tools/registry/markets.ts:77,289`). The real delivery tool is `schedule_delivery` (`logistics.ts:479`).
- **F-08 — published buyer selector is dead.** `selectElevatorBuyer` (`elevator.ts:514-528`) has no production caller; `rankHaulDestinations` calls `elevatorBuyerAlternatives` directly (`logistics.ts:161`). The live `ELEVATOR_HANDLING_CENTS_PER_BU` (`logistics.ts:65`) is also unused; the actual 3c/bu fee comes from a private duplicate in `crop-haul.ts:12,31-33`.

## How to fix

1. Split the calculator into a read-only `quote_elevator_settlement` tool (or return `CALCULATOR_ONLY`/`readOnly:true` from the no-lot branch) so `settle_elevator` always mutates or rejects.
2. Reinforce the haul-to-settle chain with an observation alert carrying `enablingTool:'activate_work_order'` until `storageStructureId === 'elevator'`, and document the sequence in the tool description.
3. Remove the stale `schedule_haul_booking` fallback entry (or register a real tool alias to `schedule_delivery`) and delete/repoint the dead selector and duplicate handling constant.

## Evidence

Source-verified: `tools/registry/logistics.ts:280-473,479,555-595,624-764,858-965,1009-1014`; `tools/registry.ts:57,141`; `tools/input-schema-fallbacks.json` key `tools.settle_elevator` and `tools.schedule_haul_booking`; `runner/tool-validation.ts#validateToolArgs`; `engine/crop-completion.ts:1351-1352`; `engine/crop-haul.ts:12,31-33,62-76`; `validity/engine-exploits.ts:162-174`; `engine/elevator.ts:514-528`. No `--seed 1` dispatcher tool-call probe was run (F-11).
