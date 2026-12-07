# Stage 2 - Work enabled and compatibility (headers, crop scope, tank)

## Stage question

Does the class-9 combine carry `harvest`/`unload_grain`/`transport_machine`, bind only a combine-mount header whose crop scope covers the target, price a mismatched header at 18% loss, charge 1 h + 8 kph switch travel, mint persisted grain through `harvestToInventory`, and buffer 420 bu before an unload is required?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `harvest_field`, `unload_grain`, `configure_machine` registered once. |
| Reachable | Pass | source-verified | Opening headers are combine-mount; the combine must be acquired first. |
| Executed | Pass | source-verified | Configure gate + activation scope check. |
| Effective | Pass | source-verified | Mismatch priced; lot minted; 420 bu tank gates later. |
| Observable & recoverable | Pass | source-verified | Refusals name enabling tools. |
| Settled & durable | Pass | source-verified | Lot persists with `combineLossApplied`. |
| Repeatable & economical | Pass (technical) | source-verified | Idempotent lot id and stamp. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 420 bu tank | `equipment.json:235`; stamped `registry/machinery.ts:1208-1212` | committed-artifact | Confirmed |
| Header mount hard rule | `src/farmbench/engine/machinery.ts:926-937` | source-verified | Wired |
| Crop scope | `machinery.ts:967-972` (`headerCoversCrop`) | source-verified | Wired |
| Switch 1 h @ 8 kph | `machinery.ts:763,766,942-957` | source-verified | Confirmed |
| 18% + 5% mismatch | `src/farmbench/engine/harvest.ts:437,454` | source-verified | Wired |
| Lot minted | `harvest.ts:811` | source-verified | Wired |
| Full tank gate | `src/farmbench/engine/scheduler/machine-capability.ts:316-329` | source-verified | Wired |

## Full trace

- Public tool: `harvest_field`, `configure_machine`.
- Handler: `createHarvestWorkOrder` validates maturity, trafficability, header scope and configuration.
- Engine mutation: `applyHarvestCompletion` -> `combineLossFromSettings`, `headerMismatchOutcome`, `harvestToInventory`, grain-tank increment (`crop-completion-harvest.ts:1586`).
- Scheduler/Night: capability verdict refuses harvest at a full tank.
- Observation: harvest report; field status.
- Ledger/NAV: lot enters inventory/NAV.
- Invariants: lot id unique; integer quantity.

## Source-verified specifics

- The larger 420 bu tank buffers longer than the class-7 350 bu tank; the same `GRAIN_TANK_FULL` gate applies.

## Gaps

- None material at this stage; tank observability is stage 5.
