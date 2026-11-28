# Stage 2 — Colony reservation

**Verdict:** Partially functional. Acceptance reserves living own-farm colonies and briefs them onto the field; the matching release path (`cancel_contract`) cannot be reached through the public tool (F100-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Reserved colony ids | `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` | source-verified | pass |
| Reservation at signing | `registry-apiary-contracts.ts:398-414` filters living/healthy, unreserved `state.apiary` colonies, caps at `hiveCount` | source-verified | pass |
| Field briefing | `registry-apiary-contracts.ts:443-457` writes `fieldId` onto each `apiarySeam` | source-verified | pass |
| Cancellation release | `registry-apiary-contracts.ts#manageApiaryContracts:263` (removes contract, frees seams) — unreachable via `apiary.ts#invokeApiaryTool:20-24` | source-verified | **F100-02** |

## Complete trace

- **Exposed:** no public `cancel_contract` name/action is forwarded; schema admits the action string but the router drops it.
- **Reachable:** reservation requires living colonies (`population > 0`, `healthPct > 0`) and no prior same-year reservation.
- **Executed:** acceptance mutates `apiaryContracts` and `apiarySeams` synchronously.
- **Effective:** `activePollinationContractColonyIds` reads the persisted contract, so the reserved colonies are unavailable for other work and bloom credit is attributed to the contracted field.
- **Observable/recoverable:** `inspect_contracts` is routed and shows contracts; the only release path is dead (F100-02), so a wrong acceptance cannot be undone by the agent.
- **Settled/durable:** contract/seams persist; invariants bound them.
- **Repeatable/economical:** a second-year offer needs the prior year's colonies, which are not freed by a reachable cancel.
- **Finding link:** F100-02.
