# Stage 4 — Injury state

The prompt cites `isOwnerUnavailable`; this stage verifies which predicate actually reaches the ancillary-income path.

## Intent (docs)

`lat.md/community-welfare.md#Owner wellbeing` says injury and illness change owner availability.

## Source-verified: two predicates, one authority each

- `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable:418-424` returns true when `seam?.unavailable === true` **or** `lifecycle?.status === 'ill'`, with no check on remaining days. Its live callers are the scheduler (`scheduler/index.ts:279,800,1887`), work-order activation (`tools/registry-work-order-activation.ts:266`), labor registry (`tools/registry/labor.ts:562,830`) and scripted driver (`runner/scripted.ts:708`) — **not** `record_ancillary_income`.
- The ancillary tool uses `ownerAvailableFromState(state)` (`finance.ts:89, 1954`) → `engine/owner-health.ts#ownerAvailableFromState:41-46` → `isOwnerAvailableForWork:21-38`. This predicate treats `ill` as unavailable only while `illnessDaysRemaining > 0` (`:28-32`) and an injury seam as unavailable only while `recoveryDaysRemaining > 0` (`:34-36`), and additionally blocks `retired`/`deceased` (`:25-26`).

## Consequence

For a cleared illness (`ill` with `illnessDaysRemaining = 0`) or a convalescent injury (`unavailable: true`, `recoveryDaysRemaining = 0`), the scheduler/labor treat the owner as unavailable while finance treat them as available. The two domains disagree on the same state (F1).

## Verdict

**Partially functional.** Injury/illness does reach the ancillary gate, but through a different symbol than the prompt names, and with different semantics from the rest of the engine.
