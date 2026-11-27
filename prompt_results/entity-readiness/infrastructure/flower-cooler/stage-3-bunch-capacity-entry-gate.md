# Stage 3 — Capacity in bunches and the entry gate

Verdict: **Not functional**. Generic capacity arithmetic exists, but it operates on grain/produce lot units; there is no bunch capacity field, no over-capacity refusal and no protection against a forged bunch quantity.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No bunch-capacity argument or unit |
| Reachable | Fail | No cooler structure to enter |
| Executed | Fail | No bunch entry gate caller |
| Effective | Fail | No accepted/discarded bunch state |
| Observable and recoverable | Fail | No `COOLER_FULL` enabling-tool notice |
| Settled and durable | Fail | No persisted load |
| Repeatable and economical | Fail | No partial-capacity retry |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Capacity arithmetic is live | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable:371` | `max(0, capacity - used)` in lot units | source-verified |
| Stored quantity is live | `src/farmbench/engine/storage-logistics.ts#storedQuantityInStructure` | Sums `lot.quantity` by structure id | source-verified |
| Structure capacity is generic | `src/farmbench/engine/state/storage-state.ts#StructureState:9` | `capacity`/`capacityUnit` are strings/numbers; shipped rows use bu/sq_ft | source-verified |
| Entry procedure is human-safety only | `src/farmbench/engine/drying.ts#binEntryAllowed:991` | Oxygen/crusted grain/harness/standby observer | source-verified |
| Capacity callers are grain/forage | `storage-logistics.ts`, `crop-completion.ts`, `forage.ts`, `storage.ts` | No bunch caller | source-verified |
| Design docs split produce and personnel gates | `lat.md/machinery-labor.md:17` | Documents the split; no bunch unit | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Storage tools accept lot quantities but no bunch unit.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no cooler predicate.
3. **Handler.** No `cool_bunches` entry handler.
4. **Engine mutation.** `storageCapacityAvailable:371` is never called for bunches.
5. **Scheduler / Night caller.** No cooling work order.
6. **Persisted state + invariants.** No bunch load state.
7. **Observation / alert.** No partial-fill or full-cooler disclosure.
8. **Ledger / NAV settlement.** No handling cost for entry.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FCOOL-02, FCOOL-03 and FCOOL-08 (Critical/High). Fix: add `capacityBunches` to `StructureState:9`, enforce it through `storageCapacityAvailable:371` with engine-derived quantities, and return `COOLER_FULL` with the next enabling tool. See `findings-and-fixes.md`.
