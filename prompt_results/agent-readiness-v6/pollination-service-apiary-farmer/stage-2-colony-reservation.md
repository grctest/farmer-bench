# Stage 2 — Colony reservation

Verdict: **Partially functional** (reservation is live; agent cancellation is unreachable).

## Public tool, schema and registration

- `manage_bees action:'accept_contract'` with `offerId`, `hiveCount` and optional `fieldId`/`cropId` — one registry entry (`apiary.ts:33`), handler `manageApiaryContracts` (`registry-apiary-contracts.ts:316`).
- `manage_bees action:'cancel_contract'` with `contractId` — handler branch exists at `registry-apiary-contracts.ts:263` but is **not** in the `invokeApiaryTool` routing set (`apiary.ts:20-25`); the call falls through to `manageBees`, which has no `cancel_contract` branch (no match anywhere under `tools/livestock/registry-livestock.ts`), yielding a refusal.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Partial | `accept_contract` routed; `cancel_contract` handler present but not routed (source-verified) |
| Reachable | Pass (accept) / Fail (cancel) | Accept needs a live offer, positive integer `hiveCount <= maxHives`, living healthy colonies (source-verified) |
| Executed | Pass (accept) | `accept_contract` writes `apiaryContracts` and `apiarySeams` synchronously (source-verified) |
| Effective | Pass | Each signed colony is seamed to the contracted field at signing (`registry-apiary-contracts.ts:445-466`), so settlement can observe placement |
| Observable/recoverable | Fail | `CONTRACT_CANCELLED` branch removes the contract and frees seams but is dead to callers (source-verified) |
| Settled/durable | Pass | `assertApiaryContracts` rejects invalid/overlapping reservations (stage 5) |
| Repeatable/economical | Pass | Reserved colonies are excluded from later offers via `reserved` set (source-verified) |

## Trace

Signing picks living colonies (`population > 0 && healthPct > 0`) not reserved by an accepted contract for that year, slices to `hiveCount`, and returns `NO_LIVING_COLONIES` rather than forging ids. `activePollinationContractColonyIds` (`engine/bees.ts:635`) filters `status==='accepted' && yearIndex && startDay<=day<=endDay` and flattens `colonyIds`; `isColonyReservedForPollination` (`bees.ts:650`) covers year-agnostic checks. Cancellation, if reachable, deletes the contract and filters `apiarySeams` by released colony ids (`registry-apiary-contracts.ts:295-311`) — a real colony move, not a record-only change — but the dispatcher never reaches it.

Finding **F100-02 (Medium)** is recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
