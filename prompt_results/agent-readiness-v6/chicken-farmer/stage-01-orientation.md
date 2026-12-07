# Stage 1: Orientation

Discovery of the poultry seam, care-due reasons, housing limits and the next enabling tool before buying birds.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_poultry` in `poultryToolEntries` (`src/farmbench/tools/registry/poultry.ts:23-49`), phase `M/A/E`, domain `livestock`. |
| Reachable | Partial | Read-only `status` requires no cash or inventory; availability predicates not fully re-traced. |
| Executed | Verified | `status` handler reads persisted `poultryCycle` (`registry/poultry.ts:228-256`). |
| Effective | Partial | Next actions are merged into observation (`obs-alerts`/`observe-views`); lay multiplier in status is misleading (CHK-C). |
| Observable | Partial | `poultryNextActions` names enabling tools (`engine/poultry.ts:878-954`); status shows `layMultiplier` computed without the clock. |
| Settled | N/A | Read-only. |
| Repeatable | Verified | Pure, idempotent read. |

## Trace

- Public tool/action: `manage_poultry action=status`, plus `get_herd_status`, `get_observation`, `get_profit_levers`.
- Registration/availability: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` (one entry, order 94.93).
- Handler: `registry/poultry.ts:228-256` maps registered herds and batches.
- Engine mutation: none.
- Scheduler/Night caller: none (read only).
- Persisted state/invariants: reads `HerdState.poultryCycle` (`engine/state/herd-state.ts:355`), validated by `assertPoultryState` (`engine/state/invariants-livestock.ts:252`).
- Observation/alert: `poultryAlerts` (`engine/poultry.ts:723-819`) and `poultryNextActions` (`engine/poultry.ts:878-954`).
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`, `src/farmbench/engine/poultry.ts#poultryNextActions`.
- Evidence class: source-verified.

## Verdict

Partially functional. An agent can discover the seam and due work, but `status` reports a `layMultiplier` that omits the clock-based age factor, so it disagrees with the tick for young/seeded batches (CHK-C).
