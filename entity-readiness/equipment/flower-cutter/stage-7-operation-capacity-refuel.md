# Stage 7 — Operation, capacity, buffers and refuel

Verdict: **Not functional** for the cutter. Fuel, tank reserve and machine-hours gates are live for catalog machines; there is no cut-stem/cooler capacity gate and no cutter instance whose tank can be emptied mid-cut.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower capacity or bunch-buffer argument or tool |
| Reachable | Fail | No cutter machine to refuel or configure |
| Executed | Fail | Generic fuel burn has no flower cut caller |
| Effective | Fail | No bunch capacity gates intake; a full cooler cannot block a cut |
| Observable and recoverable | Fail | No `COOLER_FULL`/`TANK_EMPTY` enabling-tool notice for a cut |
| Settled and durable | Fail | No cut buffer state to persist |
| Repeatable and economical | Fail | No partial-field boundary or refuel retry path for flowers |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Fuel burn is live | `src/farmbench/engine/machinery.ts#machineFuelBurnL:1280` | Per-operation burn for catalog machines; no flower rate | source-verified |
| Tank reserve is live | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` | Safety floor enforced generically | source-verified |
| Dry-tank pause is live | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | Pauses active order when tank runs dry (generic) | source-verified |
| Rate scaling is live | `src/farmbench/engine/machinery.ts#machineWorkRateFactor:286`, `#GROUNDED_CONDITION:509` | Returns 0 below grounded condition | source-verified |
| Storage capacity is live but bushel-oriented | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable:371`, `#storedQuantityInStructure` | Capacity minus used quantity; units come from lots/structures, no bunch unit | source-verified |
| Entry gate is a human-safety procedure | `src/farmbench/engine/drying.ts#binEntryAllowed:991` | Confined-space procedure, not lot intake | source-verified |
| Design docs split produce and personnel gates | `lat.md/machinery-labor.md:17` | Documents the split; no bunch capacity | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `refuel`, `configure_machine` and storage tools exist generically; no flower cut/bunch argument.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower prerequisite.
3. **Handler.** No flower cut handler calls `machineFuelBurnL:1280` or `storageCapacityAvailable:371`.
4. **Engine mutation.** Generic machinery Night pass burns fuel and pauses dry tanks for existing machines only.
5. **Scheduler / Night caller.** No flower work order to pause or resume.
6. **Persisted state + invariants.** No bunch buffer or cut-boundary state is stored.
7. **Observation / alert.** No cooler-full/refuel enabling tool for a flower cut.
8. **Ledger / NAV settlement.** No fuel expense tied to a stem cut posts.
9. **Exact symbols / evidence class.** All source rows **source-verified**; doc row **committed-artifact**.

## Findings

FCUT-09 (High). Fix: gate cut completion on `storageCapacityAvailable:371` with an explicit bunch unit and a `COOLER_FULL` notice naming the next tool; route `machineFuelBurnL:1280` through the cut work order so an empty tank queues refuel instead of completing. See `findings-and-fixes.md`.
