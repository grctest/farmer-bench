# Stage 3 — Last-zone remainder

Does the final zone take the leftover rows so no cell is dropped or duplicated?

**Verdict: Functional, with a wording correction.** No cell is dropped or duplicated, but the
rounding remainder is *not* given to the last zone: it is distributed by largest fractional
remainder across all zones (ties by index), matching `spatial-realism#Field zones`
("largest-remainder rounding"). The prompt's "final zone takes the remainder" is a different
rule than the implementation.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `zoneStripsForField` (`grid-tick.ts:379-394`). |
| Reachable | as stage 2. |
| Executed | as stage 2. |
| Effective | `allocation = floor(exact)`, then +1 to zones sorted by fractional part (ties by index) until `remainder` is exhausted. |
| Observable | sum of strip rows equals `usableRows`. |
| Settled | yes. |
| Repeatable | deterministic sort. |

## Stage trace

- **Handler:** `zoneStripsForField`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** `closeNightChunks`.
- **Persisted state/invariants:** row cursor advances by each zone's allocation (`:395-405`), so strips are contiguous and non-overlapping; the final row cursor is `usableRows`.
- **Observation/alert:** `get_grid_status`.
- **Ledger/NAV:** none directly.
- **Source symbols:** `grid-tick.ts#zoneStripsForField`.
- **Evidence class:** source-verified.

This is a documentation/expectation mismatch, not a defect (F12-01, informational).
